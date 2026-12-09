/* Storage adapters. Both expose the same async API:
 *   getPlayer(id) / createPlayer(p) / saveProgress(id, expectedRev, patch) / upsertScore(board, entry) / topScores(board, n)
 * FileStore keeps JSON on local disk (fine for one container, but ECS disks are wiped on every deploy).
 * DynamoStore keeps everything in one DynamoDB table (PK/SK strings) and survives redeploys and scaling. */
"use strict";
const fs = require("fs"), path = require("path");

class FileStore {
  constructor(dir) {
    this.kind = "file"; this.durable = false; this.dir = dir;
    fs.mkdirSync(path.join(dir, "players"), { recursive: true });
    this.boardsFile = path.join(dir, "boards.json");
    try { this.boards = JSON.parse(fs.readFileSync(this.boardsFile, "utf8")); } catch (e) { this.boards = {}; }
    this.locks = new Map();
  }
  _atomic(file, obj) { const t = file + "." + process.pid + ".tmp"; fs.writeFileSync(t, JSON.stringify(obj)); fs.renameSync(t, file); }
  _pf(id) { return path.join(this.dir, "players", id + ".json"); }
  async health() { try { fs.accessSync(this.dir, fs.constants.W_OK); return { ok: true }; } catch (e) { return { ok: false, error: "DataDirNotWritable" }; } }
  async getPlayer(id) { try { return JSON.parse(fs.readFileSync(this._pf(id), "utf8")); } catch (e) { return null; } }
  async createPlayer(p) { this._atomic(this._pf(p.id), p); }
  async saveProgress(id, expectedRev, patch) {                    // single-threaded Node: read-modify-write is atomic here
    const p = await this.getPlayer(id); if (!p) return { error: "missing" };
    if (p.rev !== expectedRev) return { conflict: p };
    Object.assign(p, patch, { rev: p.rev + 1 }); this._atomic(this._pf(id), p); return { player: p };
  }
  async touchPlayer(id, patch) { const p = await this.getPlayer(id); if (p) { Object.assign(p, patch); this._atomic(this._pf(id), p); } }
  async upsertScore(board, e) {
    const b = this.boards[board] || (this.boards[board] = {}), cur = b[e.playerId];
    if (!cur || e.value > cur.value) b[e.playerId] = e; else if (cur.name !== e.name) cur.name = e.name;
    this._atomic(this.boardsFile, this.boards);
  }
  async topScores(board, n) { return Object.values(this.boards[board] || {}).sort((a, b) => b.value - a.value || (a.used || 0) - (b.used || 0) || a.at - b.at).slice(0, n); }
}

class DynamoStore {
  constructor(table, region) {
    this.kind = "dynamodb"; this.durable = true; this.table = table;
    const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
    const lib = require("@aws-sdk/lib-dynamodb");
    this.lib = lib;
    this.db = lib.DynamoDBDocumentClient.from(new DynamoDBClient({ region }), { marshallOptions: { removeUndefinedValues: true } });
  }
  /* a read of a key that never exists: proves the table is there and the role may call GetItem, without writing anything */
  async health() { try { await this._send("GetCommand", { Key: { PK: "HEALTH", SK: "PROBE" } }); return { ok: true }; } catch (e) { return { ok: false, error: e && e.name || "Error" }; } }
  async _send(cls, input) { return this.db.send(new this.lib[cls](Object.assign({ TableName: this.table }, input))); }
  async getPlayer(id) { const r = await this._send("GetCommand", { Key: { PK: "P#" + id, SK: "META" } }); return r.Item ? strip(r.Item) : null; }
  async createPlayer(p) { await this._send("PutCommand", { Item: Object.assign({ PK: "P#" + p.id, SK: "META" }, p), ConditionExpression: "attribute_not_exists(PK)" }); }
  async saveProgress(id, expectedRev, patch) {
    try {
      const r = await this._send("UpdateCommand", {
        Key: { PK: "P#" + id, SK: "META" }, ConditionExpression: "#rev = :e",
        UpdateExpression: "SET #rev = :n, save = :s, #name = :nm, updatedAt = :t",
        ExpressionAttributeNames: { "#rev": "rev", "#name": "name" },
        ExpressionAttributeValues: { ":e": expectedRev, ":n": expectedRev + 1, ":s": patch.save, ":nm": patch.name, ":t": patch.updatedAt },
        ReturnValues: "ALL_NEW"
      });
      return { player: strip(r.Attributes) };
    } catch (e) {
      if (e.name === "ConditionalCheckFailedException") { const p = await this.getPlayer(id); return p ? { conflict: p } : { error: "missing" }; }
      throw e;
    }
  }
  async touchPlayer(id, patch) { const p = await this.getPlayer(id); if (p) await this._send("PutCommand", { Item: Object.assign({ PK: "P#" + id, SK: "META" }, p, patch) }); }
  async upsertScore(board, e) {
    try {
      await this._send("PutCommand", { Item: Object.assign({ PK: "B#" + board, SK: "P#" + e.playerId }, e), ConditionExpression: "attribute_not_exists(PK) OR #v < :v", ExpressionAttributeNames: { "#v": "value" }, ExpressionAttributeValues: { ":v": e.value } });
    } catch (err) { if (err.name !== "ConditionalCheckFailedException") throw err; }
  }
  async topScores(board, n) {
    const items = []; let key;
    do {                                                            // fine for tens of thousands of players; add a GSI before going bigger
      const r = await this._send("QueryCommand", { KeyConditionExpression: "PK = :p", ExpressionAttributeValues: { ":p": "B#" + board }, ExclusiveStartKey: key });
      items.push(...r.Items.map(strip)); key = r.LastEvaluatedKey;
    } while (key && items.length < 20000);
    return items.sort((a, b) => b.value - a.value || (a.used || 0) - (b.used || 0) || a.at - b.at).slice(0, n);
  }
}
function strip(i) { const o = Object.assign({}, i); delete o.PK; delete o.SK; return o; }

function createStore(env) {
  if (env.TABLE_NAME) return new DynamoStore(env.TABLE_NAME, env.AWS_REGION || env.AWS_DEFAULT_REGION || "us-east-1");
  return new FileStore(env.DATA_DIR || path.join(require("os").tmpdir(), "deadbolt-data"));
}
module.exports = { createStore, FileStore, DynamoStore };
