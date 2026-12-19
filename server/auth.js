import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { rateLimit } from "express-rate-limit";
import { check } from "./matching.js";

const derive = promisify(scrypt);
const duration = 7 * 24 * 60 * 60 * 1000;
const digest = (token) => createHash("sha256").update(token).digest("hex");
const hashPassword = (password, salt) =>
  derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });

export function installAuth(api, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      salt TEXT NOT NULL, password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id), expires INTEGER NOT NULL
    );
  `);
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.SECURE_COOKIES === "true",
    path: "/",
  };
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && req.get("X-TradeVeriqo") !== "1")
      return res.status(403).json({ error: "Request rejected." });
    const token = req.headers.cookie?.match(/(?:^|;\s*)tv_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    if (token) {
      req.sessionHash = digest(token);
      req.user = db
        .prepare(
          `SELECT id,email,name FROM users JOIN sessions ON users.id=sessions.user_id
        WHERE digest=? AND expires>?`,
        )
        .get(req.sessionHash, Date.now());
    }
    next();
  });
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 25,
    skipSuccessfulRequests: true,
    message: { error: "Too many attempts. Try again in 15 minutes." },
  });
  api.post(["/signup", "/login"], limit, async (req, res) => {
    const { email, password, name } = req.body || {};
    check(
      typeof email === "string" && email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()),
      "Enter a valid email address.",
    );
    check(
      typeof password === "string" && password.length >= 8 && password.length <= 128,
      "Use 8 to 128 characters for your password.",
    );
    const address = email.trim().toLowerCase();
    let account;
    if (req.path === "/signup") {
      check(
        typeof name === "string" && name.trim().length >= 1 && name.trim().length <= 80,
        "Enter your name.",
      );
      const salt = randomBytes(16).toString("hex");
      const hash = await hashPassword(password, salt);
      account = db
        .prepare(
          "INSERT INTO users(email,name,salt,password_hash) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id,name,email",
        )
        .get(address, name.trim(), salt, hash);
      check(account, "This email is already registered. Sign in instead.", 409);
    } else {
      account = db.prepare("SELECT * FROM users WHERE email=?").get(address);
      const hash = await hashPassword(password, account?.salt || "0".repeat(32));
      check(account && timingSafeEqual(hash, account.password_hash), "Incorrect email or password.", 401);
    }
    const token = randomBytes(32).toString("hex");
    db.prepare("DELETE FROM sessions WHERE expires<=? OR digest=?").run(Date.now(), req.sessionHash || "");
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(digest(token), account.id, Date.now() + duration);
    res.cookie("tv_session", token, { ...cookieOptions, maxAge: duration });
    res.json({ id: account.id, name: account.name, email: account.email });
  });
  api.get("/session", (req, res) => res.json(req.user || null));
  api.post("/logout", (req, res) => {
    if (req.sessionHash) db.prepare("DELETE FROM sessions WHERE digest=?").run(req.sessionHash);
    res.clearCookie("tv_session", cookieOptions).json({ ok: true });
  });
  api.use((req, res, next) => {
    check(req.user, "Sign in to continue.", 401);
    if (req.method !== "GET" || req.get("X-Workspace"))
      check(req.get("X-Workspace") === String(req.user.id), "Account changed. Sign in again.", 401);
    next();
  });
}
