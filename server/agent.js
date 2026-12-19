import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, readFileSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { check, reconcile, starter } from "./matching.js";

const unavailable = "Agent unavailable. Check the Python environment and model installation.";

export function startAgent() {
  const dir = fileURLToPath(new URL("./ai/", import.meta.url));
  const python = join(dir, ".venv/bin/python");
  const runtime = mkdtempSync("/tmp/tv-agent-");
  const socketPath = join(runtime, "/api.sock");
  let child;
  function launch() {
    if (!existsSync(python) || !existsSync(join(dir, "model/model.safetensors"))) {
      console.warn(unavailable);
      return;
    }
    const env = { HF_HUB_OFFLINE: "1", ANONYMIZED_TELEMETRY: "False", TOKENIZERS_PARALLELISM: "false" };
    for (const k of ["PATH", "HOME", "LANG", "TRADEVERIQO_OLLAMA", "TRADEVERIQO_MODEL"])
      if (process.env[k]) env[k] = process.env[k];
    child = spawn(python, [join(dir, "service.py"), socketPath], {
      stdio: ["pipe", "inherit", "inherit"],
      env,
    });
    child.on("error", (err) => console.error("Agent startup failed", err.message));
    child.stdin.on("error", (err) => console.error("Agent index failed", err.message));
    child.stdin.end(JSON.stringify(reconcile()));
    child.on("exit", () => {
      child = null;
      rmSync(socketPath, { force: true });
    });
  }
  launch();
  process.once("exit", () => {
    child?.kill();
    rmSync(runtime, { recursive: true, force: true });
  });
  for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => process.exit(0));
  return async (path, payload) => {
    if (!child) launch();
    check(child, unavailable, 503);
    check(existsSync(socketPath), "The agent is indexing the starter cases. Try again shortly.", 503);
    return new Promise((resolve, reject) => {
      const req = request(
        {
          socketPath,
          path,
          method: payload ? "POST" : "GET",
          headers: { "Content-Type": "application/json" },
        },
        (res) => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", (chunk) => (body += chunk));
          res.on("end", () => {
            try {
              const result = JSON.parse(body);
              if (res.statusCode !== 200)
                throw Object.assign(
                  new Error(typeof result.detail === "string" ? result.detail : "Analysis failed."),
                  { status: res.statusCode },
                );
              resolve(result);
            } catch (e) {
              reject(e);
            }
          });
        },
      );
      req.setTimeout(115000, () => req.destroy());
      req.on("error", () =>
        reject(Object.assign(new Error("Agent connection lost. Try again."), { status: 503 })),
      );
      req.end(payload ? JSON.stringify(payload) : undefined);
    });
  };
}

function documents(db, owner, trade) {
  const ids = [trade.internal?.internal_id, trade.broker?.confirmation_id].filter(Boolean);
  const docs = [];
  const confirmation = trade.broker?.confirmation_id;
  if (confirmation) {
    const name = confirmation + ".eml";
    const path = new URL("documents/" + name, starter);
    if (existsSync(path)) docs.push({ name, id: name, text: readFileSync(path, "utf8") });
  }
  const names = ids.flatMap((id) => [id + ".txt", id + ".eml"]);
  const files = db
    .prepare(
      "SELECT id,name,substr(contents,1,32768) AS data FROM uploads WHERE owner=? AND source='evidence' AND name IN (" +
        names.map(() => "?").join(",") +
        ") ORDER BY created DESC LIMIT 5",
    )
    .all(owner, ...names);
  return docs.concat(
    files.map((f) => ({ id: f.id, name: f.name, text: Buffer.from(f.data).toString("utf8") })),
  );
}

function candidates(rows, trade) {
  if (trade.internal && trade.broker) return [];
  const base = trade.internal || trade.broker;
  return rows
    .filter(
      (r) => r.date === trade.date && r.outcome === (trade.internal ? "missing_internal" : "missing_broker"),
    )
    .map((r) => r.internal || r.broker)
    .filter((r) => r.broker === base.broker && r.symbol === base.symbol)
    .sort(
      (a, b) =>
        Math.abs(Date.parse(a.executed_at) - Date.parse(base.executed_at)) -
        Math.abs(Date.parse(b.executed_at) - Date.parse(base.executed_at)),
    )
    .slice(0, 20);
}

export function installAgent({ api, db, run, log, transaction, agent }) {
  db.exec(`CREATE TABLE IF NOT EXISTS investigations (
   id INTEGER PRIMARY KEY, owner INTEGER REFERENCES users(id), case_key TEXT, at TEXT, report TEXT
 ); CREATE INDEX IF NOT EXISTS investigations_by_owner ON investigations(owner,case_key,id);`);
  function history(owner, key) {
    return db
      .prepare(
        "SELECT id,at,report FROM investigations WHERE owner=? AND case_key=? ORDER BY id DESC LIMIT 10",
      )
      .all(owner, key)
      .map((r) => ({ ...JSON.parse(r.report), at: r.at, id: r.id }));
  }
  async function call(path, input) {
    try {
      check(agent, unavailable, 503);
      return await agent(path, input);
    } catch (e) {
      const status = [429, 502, 503].includes(e.status) ? e.status : 503;
      throw Object.assign(new Error(e.status === status ? e.message : unavailable), { status, agent: true });
    }
  }
  api.get("/agent", async (req, res) => res.json(await call("/health")));
  api.get("/investigations/:key", (req, res) => res.json(history(req.user.id, req.params.key)));
  api.post("/investigations/:key", async (req, res) => {
    const owner = req.user.id;
    const question = req.body?.question ?? "";
    check(typeof question === "string" && question.length <= 500, "Use a question of up to 500 characters.");
    const rows = run(owner);
    const trade = rows.find((r) => r.key === req.params.key);
    check(trade && trade.outcome !== "matched", "Exception not found. Refresh your workspace.", 404);
    const report = await call("/investigate", {
      case: trade,
      question: question.trim(),
      candidates: candidates(rows, trade),
      documents: documents(db, owner, trade),
    });
    transaction(() => {
      check(
        run(owner).some((r) => r.key === trade.key),
        "Trade changed during investigation. Refresh the workspace.",
        409,
      );
      db.prepare("INSERT INTO investigations(owner,case_key,at,report) VALUES(?,?,?,?)").run(
        owner,
        trade.key,
        new Date().toISOString(),
        JSON.stringify(report),
      );
      log(
        owner,
        "AI investigation",
        [trade.id, report.finding.title, report.model, report.sources.map((r) => r.id).join(", ")].join(
          " · ",
        ),
      );
    });
    res.json(history(owner, trade.key));
  });
}
