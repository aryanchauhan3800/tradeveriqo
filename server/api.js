import { installAgent } from "./agent.js";
import express from "express";
import multer from "multer";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check, feeds, readFeed, reconcile, starter, validate } from "./matching.js";
import { installAuth } from "./auth.js";

const samples = new Map();
for (const folder of ["inputs", "documents"]) {
  const dir = new URL(folder + "/", starter);
  for (const name of readdirSync(dir)) {
    const path = fileURLToPath(new URL(name, dir));
    samples.set(name, {
      path,
      size: statSync(path).size,
      source: folder === "inputs" ? "Starter feed" : "Sample evidence",
    });
  }
}

export function createApi(filename, agent) {
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON");
  const api = express.Router();
  api.use(express.json({ limit: "24kb" }));
  installAuth(api, db);
  db.exec(`
    CREATE TABLE IF NOT EXISTS additions (
      owner INTEGER REFERENCES users(id), source TEXT, record TEXT, PRIMARY KEY(owner,source,record)
    );
    CREATE TABLE IF NOT EXISTS reviews (
      owner INTEGER REFERENCES users(id), case_key TEXT, status TEXT, note TEXT, PRIMARY KEY(owner,case_key)
    );
    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY, owner INTEGER REFERENCES users(id), name TEXT, source TEXT,
      created TEXT, contents BLOB, digest TEXT, UNIQUE(owner,digest,source)
    );
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY, owner INTEGER REFERENCES users(id), at TEXT, action TEXT, details TEXT
    );
    CREATE INDEX IF NOT EXISTS owner_actions ON audit(owner,id);
  `);
  function transaction(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  function log(owner, action, details) {
    db.prepare("INSERT INTO audit(owner,at,action,details) VALUES(?,?,?,?)").run(
      owner,
      new Date().toISOString(),
      action,
      details,
    );
  }
  function run(owner) {
    const extra = db
      .prepare("SELECT source,record FROM additions WHERE owner=?")
      .all(owner)
      .map((item) => ({ source: item.source, record: JSON.parse(item.record) }));
    return reconcile(extra);
  }
  function workspace(owner, results = run(owner)) {
    const reviews = new Map(
      db
        .prepare("SELECT case_key,status,note FROM reviews WHERE owner=?")
        .all(owner)
        .map((r) => [r.case_key, r]),
    );
    const files = db
      .prepare(
        "SELECT id,name,source,created,length(contents) AS size FROM uploads WHERE owner=? ORDER BY created DESC",
      )
      .all(owner);
    for (const [name, { size, source }] of samples) files.push({ id: name, name, size, source });
    const audit = db
      .prepare("SELECT id,at,action,details FROM audit WHERE owner=? ORDER BY id DESC")
      .all(owner);
    const trades = results.map((trade) => ({ ...trade, review: reviews.get(trade.key) }));
    return { trades, files, audit };
  }
  installAgent({ api, db, run, log, transaction, agent });
  api.get("/workspace", (req, res) => res.json(workspace(req.user.id)));
  api.post("/match", (req, res) => {
    const owner = req.user.id;
    const results = run(owner);
    const matched = results.filter((row) => row.outcome === "matched").length;
    log(owner, "Matching completed", matched + " exact matches across " + results.length + " cases");
    res.json(workspace(owner, results));
  });
  api.post("/trades", (req, res) => {
    const owner = req.user.id;
    const record = validate(req.body || {}, "internal");
    const results = transaction(() => {
      check(
        !run(owner).some((t) => t.internal?.internal_id === record.internal_id),
        "Trade ID already exists.",
        409,
      );
      db.prepare("INSERT INTO additions VALUES(?,?,?)").run(owner, "internal", JSON.stringify(record));
      const rows = run(owner);
      log(owner, "Internal trade added", record.internal_id);
      return rows;
    });
    res.status(201).json(workspace(owner, results));
  });
  api.post("/reviews/:key", (req, res) => {
    const owner = req.user.id;
    const { status, note = "" } = req.body || {};
    check(["Investigating", "Resolved", "Open"].includes(status), "Invalid review status.");
    check(
      typeof note === "string" && note.length <= 1000 && (status !== "Resolved" || note.trim()),
      "Enter a resolution note.",
    );
    const results = transaction(() => {
      const rows = run(owner);
      const item = rows.find((t) => t.key === req.params.key);
      check(item && item.outcome !== "matched", "Case changed. Refresh the queue.", 409);
      const previous = db
        .prepare("SELECT status FROM reviews WHERE owner=? AND case_key=?")
        .get(owner, item.key);
      const current = previous?.status || "Open";
      check(req.body.previous === current && current !== status, "Review changed. Refresh the queue.", 409);
      db.prepare(
        "INSERT INTO reviews VALUES(?,?,?,?) ON CONFLICT(owner,case_key) DO UPDATE SET status=excluded.status,note=excluded.note",
      ).run(owner, item.key, status, note.trim());
      log(owner, "Review · " + status, [item.id, item.issue, note.trim()].filter(Boolean).join(" · "));
      return rows;
    });
    res.json(workspace(owner, results));
  });

  const upload = multer({ limits: { files: 5, fileSize: 20 * 1024 * 1024, fields: 1 } });
  api.post("/documents", upload.array("files", 5), (req, res) => {
    const owner = req.user.id;
    const source = req.body?.source;
    check(
      ["internal", "broker", "evidence"].includes(source) && req.files?.length,
      "Select a source and at least one file.",
    );
    const results = transaction(() => {
      const add = db.prepare("INSERT OR IGNORE INTO additions VALUES(?,?,?)");
      const used = db
        .prepare("SELECT COALESCE(SUM(length(contents)),0) AS size FROM uploads WHERE owner=?")
        .get(owner).size;
      check(
        used + req.files.reduce((sum, f) => sum + f.size, 0) <= 100 * 1024 * 1024,
        "Workspace upload limit is 100 MB.",
        413,
      );
      for (const file of req.files) {
        const name = file.originalname;
        check(
          file.size > 0 && name.length <= 150 && /\.(csv|pdf|xlsx?|txt|eml)$/i.test(name),
          "Choose a supported, nonempty file.",
        );
        const hash = createHash("sha256").update(file.buffer).digest("hex");
        const saved = db
          .prepare("INSERT INTO uploads VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner,digest,source) DO NOTHING")
          .run(randomUUID(), owner, name, source, new Date().toISOString(), file.buffer, hash);
        if (!saved.changes) continue;
        if (Object.hasOwn(feeds, source)) {
          check(/\.csv$/i.test(name), "Use CSV for matching or choose Supporting evidence.");
          for (const record of readFeed(file.buffer, source)) add.run(owner, source, JSON.stringify(record));
        }
        log(owner, source === "evidence" ? "Evidence uploaded" : "Trade feed imported", name);
      }
      return run(owner);
    });
    res.json(workspace(owner, results));
  });
  api.get("/documents/:id", (req, res) => {
    const sample = samples.get(req.params.id);
    if (sample) return res.download(sample.path);
    const file = db
      .prepare("SELECT name,contents FROM uploads WHERE owner=? AND id=?")
      .get(req.user.id, req.params.id);
    check(file, "Document not found.", 404);
    res.attachment(file.name).type("application/octet-stream").send(Buffer.from(file.contents));
  });
  api.use((req, res) => res.status(404).json({ error: "Unknown API route." }));
  api.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof multer.MulterError)
      return res.status(400).json({ error: "Upload up to five files, 20 MB each." });
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON." });
    if (err.agent || (err.status >= 400 && err.status < 500))
      return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "Could not complete this request." });
  });
  return { api, db };
}
