/* Deadbolt server: serves the game from ../www and a small JSON API for accounts, cloud saves and leaderboards.
 * Config (env): PORT (8080), TABLE_NAME (DynamoDB table; unset = local file store), DATA_DIR, AWS_REGION,
 * CORS_ORIGINS (comma list, for the Android app), TRUST_PROXY=1 when behind a load balancer. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { createStore } = require("./store"), { loadScenes } = require("./scenes"), rules = require("./rules"), { createSchedule, isDate, withinOneDay } = require("./schedule");

const WWW = path.resolve(__dirname, "..", "www");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain" };
const BOARDS_CACHE_MS = 10000, MIN_RUN_GAP_MS = 15000;

function createApp(env, store) {
  env = env || process.env; store = store || createStore(env);
  const scenes = loadScenes(WWW), schedule = createSchedule(WWW, Object.keys(scenes));
  const origins = (env.CORS_ORIGINS || "https://localhost,http://localhost,capacitor://localhost").split(",").map((s) => s.trim());
  const hits = new Map(), lastRun = new Map(), boardCache = new Map();

  const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
  const ipOf = (req) => env.TRUST_PROXY ? String(req.headers["x-forwarded-for"] || "").split(",").pop().trim() || req.socket.remoteAddress : req.socket.remoteAddress;
  function limited(key, max, windowMs) {
    const now = Date.now(); let h = hits.get(key);
    if (!h || h.reset < now) { h = { n: 0, reset: now + windowMs }; hits.set(key, h); }
    if (hits.size > 50000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return ++h.n > max;
  }
  function send(res, code, body, headers) {
    const data = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
    res.writeHead(code, Object.assign({ "Content-Type": typeof body === "object" && !Buffer.isBuffer(body) ? "application/json" : "text/plain; charset=utf-8", "Content-Length": Buffer.byteLength(data) }, headers));
    res.end(data);
  }
  function readJson(req) {
    return new Promise((resolve, reject) => {
      let n = 0; const chunks = [];
      req.on("data", (c) => { n += c.length; if (n > 65536) { if (n - c.length <= 65536) reject(Object.assign(new Error("too large"), { code: 413 })); } else chunks.push(c); });
      req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { reject(Object.assign(new Error("bad json"), { code: 400 })); } });
      req.on("error", reject);
    });
  }
  async function auth(req) {
    const m = /^Bearer ([\w-]{6,40})\.([\w-]{16,64})$/.exec(req.headers.authorization || "");
    if (!m) return null;
    const p = await store.getPlayer(m[1]); if (!p) return null;
    const a = Buffer.from(sha(m[2])), b = Buffer.from(p.secretHash);
    return a.length === b.length && crypto.timingSafeEqual(a, b) ? p : null;
  }
  let healthCache = null;
  async function health() {
    if (healthCache && healthCache.t > Date.now()) return healthCache.h;
    const h = await store.health().catch((e) => ({ ok: false, error: e && e.name || "Error" }));
    healthCache = { t: Date.now() + (h.ok ? 30000 : 5000), h }; return h;
  }
  async function board(ep) {
    const c = boardCache.get(ep); if (c && c.t > Date.now()) return c.rows;
    const rows = await store.topScores(ep, 100); boardCache.set(ep, { t: Date.now() + BOARDS_CACHE_MS, rows }); return rows;
  }

  const routes = {
    /* durable is only true when the storage was actually reachable a moment ago, not merely configured */
    "GET /api/status": async () => {
      const h = await health();
      return [200, { ok: h.ok, store: store.kind, durable: store.durable && h.ok, storageError: h.ok ? undefined : h.error, episodes: Object.keys(scenes) }];
    },

    "POST /api/register": async (req, res, ip) => {
      if (limited("reg:" + ip, parseInt(env.REG_LIMIT, 10) || 10, 3600000)) return [429, { error: "too many new players from this network, try later" }];
      const b = await readJson(req), id = "p" + crypto.randomBytes(9).toString("base64url"), secret = crypto.randomBytes(24).toString("base64url");
      const p = { id, secretHash: sha(secret), name: rules.cleanName(b.name), save: null, rev: 0, createdAt: Date.now(), updatedAt: Date.now() };
      await store.createPlayer(p);
      return [201, { id, secret, name: p.name }];
    },

    "GET /api/save": async (req) => {
      const p = await auth(req); if (!p) return [401, { error: "unknown player" }];
      return [200, { rev: p.rev, save: p.save, name: p.name }];
    },

    "PUT /api/save": async (req) => {
      const p = await auth(req); if (!p) return [401, { error: "unknown player" }];
      const b = await readJson(req), why = rules.checkSave(b.save, scenes);
      if (why) return [400, { error: why }];
      if (!Number.isInteger(b.rev) || b.rev < 0) return [400, { error: "rev required" }];
      const r = await store.saveProgress(p.id, b.rev, { save: b.save, name: rules.cleanName(b.name || b.save.name), updatedAt: Date.now() });
      if (r.conflict) return [409, { error: "newer save on server", rev: r.conflict.rev, save: r.conflict.save, name: r.conflict.name }];
      if (r.error) return [404, { error: r.error }];
      return [200, { rev: r.player.rev }];
    },

    "POST /api/runs": async (req) => {
      const p = await auth(req); if (!p) return [401, { error: "unknown player" }];
      const now = Date.now();
      if (now - (lastRun.get(p.id) || 0) < MIN_RUN_GAP_MS) return [429, { error: "slow down" }];
      const b = await readJson(req), why = rules.checkRun(scenes, b);
      if (why) return [422, { error: why }];
      lastRun.set(p.id, now); if (lastRun.size > 50000) lastRun.clear();
      const entry = { playerId: p.id, name: p.name, value: b.prize, medal: b.medal, used: b.used, at: now };
      if (b.date !== undefined) {                                   // a daily-puzzle score: must be for that day's puzzle
        if (!isDate(b.date) || !withinOneDay(b.date)) return [422, { error: "bad date" }];
        if (schedule.pick(b.date).ep !== b.ep) return [422, { error: "not that day's puzzle" }];
        await store.upsertScore(b.ep + "@" + b.date, entry); boardCache.delete(b.ep + "@" + b.date);
      }
      await store.upsertScore(b.ep, entry);
      boardCache.delete(b.ep);
      const key = b.date !== undefined ? b.ep + "@" + b.date : b.ep, rows = await board(key), i = rows.findIndex((r) => r.playerId === p.id);
      return [200, { ok: true, rank: i < 0 ? null : i + 1 }];
    },

    "GET /api/leaderboard": async (req, res, ip, url) => {
      const ep = url.searchParams.get("ep"); if (!scenes[ep]) return [400, { error: "unknown episode" }];
      const date = url.searchParams.get("date"); if (date !== null && !isDate(date)) return [400, { error: "bad date" }];
      const key = date ? ep + "@" + date : ep;
      const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get("limit"), 10) || 20));
      const me = await auth(req), rows = await board(key);
      return [200, { ep, date: date || undefined, rows: rows.slice(0, limit).map((r, i) => ({ rank: i + 1, name: r.name, value: r.value, medal: r.medal, used: r.used, me: !!me && me.id === r.playerId })),
        you: me ? (() => { const i = rows.findIndex((r) => r.playerId === me.id); return i < 0 ? null : { rank: i + 1, value: rows[i].value }; })() : null }];
    }
  };

  function serveStatic(req, res, url) {
    let rel = decodeURIComponent(url.pathname); if (rel.endsWith("/")) rel += "index.html";
    const file = path.normalize(path.join(WWW, rel));
    if (file !== WWW && !file.startsWith(WWW + path.sep)) return send(res, 403, "forbidden");
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) return send(res, 404, "not found");
      const ext = path.extname(file), long = /\.(woff2|png|ico|svg)$/.test(ext);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Content-Length": st.size, "Cache-Control": long ? "public, max-age=604800" : "no-cache" });
      if (req.method === "HEAD") return res.end();
      fs.createReadStream(file).pipe(res);
    });
  }

  const SEC = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" };

  return async function handler(req, res) {
    for (const k in SEC) res.setHeader(k, SEC[k]);
    try {
      const url = new URL(req.url, "http://x"), ip = ipOf(req);
      if (url.pathname === "/healthz") return send(res, 200, "ok\n");
      if (url.pathname.startsWith("/api/")) {
        const o = req.headers.origin;
        if (o && origins.includes(o)) { res.setHeader("Access-Control-Allow-Origin", o); res.setHeader("Vary", "Origin"); res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type"); res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS"); }
        if (req.method === "OPTIONS") return send(res, 204, "");
        if (limited("ip:" + ip, 240, 60000)) return send(res, 429, { error: "rate limited" });
        const fn = routes[req.method + " " + url.pathname];
        if (!fn) return send(res, 404, { error: "no such endpoint" });
        res.setHeader("Cache-Control", "no-store");
        const [code, body] = await fn(req, res, ip, url);
        return send(res, code, body);
      }
      if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "method not allowed");
      return serveStatic(req, res, url);
    } catch (e) {
      if (e.code === 400 || e.code === 413) return send(res, e.code, { error: e.message }, e.code === 413 ? { Connection: "close" } : undefined);
      console.error("request failed:", e && e.stack || e);
      return send(res, 500, { error: "server error" });
    }
  };
}

if (require.main === module) {
  const store = createStore(process.env);
  const port = parseInt(process.env.PORT, 10) || 8080;
  http.createServer(createApp(process.env, store)).listen(port, () => {
    console.log("Deadbolt listening on :" + port + " (store: " + store.kind + (store.durable ? "" : ", NOT durable: set TABLE_NAME for DynamoDB") + ")");
    store.health().then((h) => console.log(h.ok ? "storage check: ok" : "storage check FAILED: " + h.error + " (see README, AWS setup)"));
  });
}
module.exports = { createApp };
