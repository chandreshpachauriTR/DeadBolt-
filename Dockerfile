# Deadbolt: Node server that serves www/ and the player API (accounts, cloud saves, leaderboards) on port 8080.
FROM node:20-alpine
ENV NODE_ENV=production PORT=8080 TRUST_PROXY=1
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY www ./www
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server/index.js"]
