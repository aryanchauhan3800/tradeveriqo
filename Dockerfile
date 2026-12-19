FROM node:22.22.0-bookworm-slim AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM python:3.12-slim-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl libgomp1 libstdc++6 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -u 10001 trade && install -d -m 700 -o trade -g trade /data
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
COPY server/ai/requirements.txt server/ai/download.py ./server/ai/
ENV VIRTUAL_ENV=/app/server/ai/.venv
RUN python -m venv "$VIRTUAL_ENV" \
    && "$VIRTUAL_ENV/bin/pip" install --no-cache-dir --no-deps --index-url https://download.pytorch.org/whl/cpu 'torch==2.16.0+cpu' \
    && "$VIRTUAL_ENV/bin/pip" install --no-cache-dir -r server/ai/requirements.txt \
    && "$VIRTUAL_ENV/bin/pip" check \
    && python server/ai/download.py
COPY --from=frontend /app/node_modules ./node_modules
COPY --from=frontend /app/dist ./dist
COPY package.json ./
COPY server ./server
ENV HOST=0.0.0.0 PORT=3000 TRADEVERIQO_DATA=/data NODE_ENV=production
USER trade
RUN node --version && server/ai/.venv/bin/python -c "import chromadb, fastapi, langgraph, sentence_transformers"
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=3 CMD curl -fsS http://127.0.0.1:3000/healthz || exit 1
CMD ["node","server/index.js"]
