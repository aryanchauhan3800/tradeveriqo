import { startAgent } from "./agent.js";
import express from "express";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApi } from "./api.js";

const dev = process.argv.includes("--dev");
const directory = process.env.TRADEVERIQO_DATA || join(homedir(), ".tradeveriqo");
mkdirSync(directory, { recursive: true, mode: 0o700 });
const agent = startAgent();
const { api } = createApi(join(directory, "workspace.sqlite"), agent);
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
  });
  next();
});
app.get("/healthz", async (req, res) => {
  try {
    const health = await agent("/health");
    res.sendStatus(health.ready ? 200 : 503);
  } catch {
    res.sendStatus(503);
  }
});
app.use("/api", api);
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || (dev ? 5173 : 3000));
const server = app.listen(port, host, () => console.log("TradeVeriqo on http://" + host + ":" + port));
if (dev) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: {
      middlewareMode: true,
      hmr: { server },
      fs: { deny: ["**/server/**", "**/.git/**", "**/.env*", "**/*.sqlite*", "**/*.{crt,pem}"] },
    },
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
}
