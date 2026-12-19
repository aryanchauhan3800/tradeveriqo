import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { parse } from "csv-parse/sync";
import express from "express";
import { createApi } from "./api.js";
import { starter, reconcile, match } from "./matching.js";
import { prepare } from "../src/data/workspace.js";

test("all 1,000 starter cases agree with the independent answer key", () => {
  const truth = parse(readFileSync(new URL("evaluation/answer_key.csv", starter)), { columns: true });
  const rows = reconcile();
  const remaining = new Map(truth.map((r) => [r.internal_id + "|" + r.confirmation_id, r]));
  assert.equal(remaining.size, 1000);
  assert.equal(rows.length, 1000);
  for (const row of rows) {
    const pair = (row.internal?.internal_id || "") + "|" + (row.broker?.confirmation_id || "");
    const expected = remaining.get(pair);
    assert.ok(expected, pair);
    remaining.delete(pair);
    assert.equal(row.outcome, expected.outcome, pair);
    assert.equal(row.differences.join(), expected.field, pair);
    if (expected.field) {
      assert.equal(row.internal[expected.field], expected.internal_value, pair);
      assert.equal(row.broker[expected.field], expected.broker_value, pair);
    }
    assert.equal(row.evidence?.event_id || "", expected.evidence_id, pair);
  }
  assert.equal(remaining.size, 0);
  const { exceptions } = prepare(rows);
  assert.equal(exceptions.length, 280);
  assert.equal(exceptions.find((e) => e.trade === "TRD-1024").amount, "₹1,000.00");
});
test("time fallback is inclusive, unambiguous, and cannot steal an exact match", () => {
  const a = {
    ...reconcile().find((r) => r.outcome === "matched").internal,
    executed_at: "2026-11-02T10:00:00+05:30",
  };
  const { internal_id, ...rest } = a;
  const b = { ...rest, confirmation_id: "TEST", execution_ref: "", executed_at: "2026-11-02T10:00:10+05:30" };
  assert.equal(match([a], [b])[0].outcome, "matched");
  assert.equal(match([a], [{ ...b, executed_at: "2026-11-02T10:00:11+05:30" }]).length, 2);
  assert.equal(match([a], [b, { ...b, confirmation_id: "SECOND" }]).length, 3);
  assert.equal(match([a, { ...a, execution_ref: "ALT", internal_id: "OTHER" }], [b]).length, 3);
  const exact = { ...b, confirmation_id: "EXACT", execution_ref: a.execution_ref };
  assert.equal(match([a], [b, exact]).find((r) => r.internal).broker.confirmation_id, "EXACT");
  assert.equal(match([a], [{ ...exact, execution_ref: "DIFFERENT" }]).length, 2);
});

test("authentication, private uploads, matching, review conflicts, logout and restart", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "tradeveriqo-test-"));
  let db, server, url;
  async function start() {
    const service = createApi(join(dir, "test.sqlite"), async (path, payload) => {
      assert.equal(path, "/investigate");
      return {
        finding: { title: "Test" },
        model: "test",
        question: payload.question,
        sources: payload.documents,
      };
    });
    db = service.db;
    server = express().use("/api", service.api).listen(0, "127.0.0.1");
    await once(server, "listening");
    url = "http://127.0.0.1:" + server.address().port + "/api/";
  }
  async function stop() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
  await start();
  t.after(async () => {
    await stop();
    rmSync(dir, { recursive: true, force: true });
  });
  async function call(path, body, actor = {}, code = 200) {
    const headers = { "X-TradeVeriqo": "1" };
    if (actor.cookie) headers.cookie = actor.cookie;
    if (actor.id) headers["X-Workspace"] = String(actor.id);
    if (body !== undefined && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const res = await fetch(url + path, { headers, method: body === undefined ? "GET" : "POST", body });
    const data = res.headers.get("content-type")?.includes("json") ? await res.json() : await res.text();
    assert.equal(res.status, code, path + " " + (data?.error || ""));
    if (res.headers.has("set-cookie") && data?.id)
      return { ...data, cookie: res.headers.get("set-cookie").split(";")[0] };
    return data;
  }
  await call("workspace", undefined, {}, 401);
  const user = { email: "Test@example.org", password: "Test-only-Password", name: "Test" };
  const first = await call("signup", user);
  assert.equal(first.email, "test@example.org");
  await call("signup", user, {}, 409);
  await call("login", { ...user, password: "incorrect" }, {}, 401);
  const initial = await call("workspace", undefined, first);
  const row = initial.trades.find((r) => r.id === "TRD-1024");
  const investigation = "investigations/" + row.key;
  await call(investigation, {}, {}, 401);
  await call(investigation, { question: "q".repeat(501) }, first, 400);
  await call("investigations/" + initial.trades.find((r) => r.outcome === "matched").key, {}, first, 404);
  const evidence = new FormData();
  evidence.append("source", "evidence");
  evidence.append("files", new Blob(["workspace one only"]), "TRD-1024.txt");
  await call("documents", evidence, first);
  const [report] = await call(
    investigation,
    { question: "Explain", documents: [{ text: "untrusted" }] },
    first,
  );
  assert.deepEqual(
    report.sources.map((d) => d.name),
    ["CN-229086.eml", "TRD-1024.txt"],
  );
  const review = "reviews/" + row.key;
  const decision = { status: "Resolved", previous: "Open", note: "Confirmed with broker" };
  await call(review, { ...decision, note: " " }, first, 400);
  await call(review, decision, first);
  await call(review, decision, first, 409);
  const record = { ...row.internal, internal_id: "MY-NEW-ID", execution_ref: "MY-NEW-REF" };
  const added = await call("trades", record, first, 201);
  assert.equal(added.trades.find((r) => r.id === record.internal_id).outcome, "missing_broker");
  await call("trades", record, first, 409);
  const { internal_id, ...details } = record;
  const confirm = { confirmation_id: "MY-CONFIRMATION", ...details };
  const csv = Object.keys(confirm).join(",") + "\n" + Object.values(confirm).join(",");
  function upload(body) {
    const form = new FormData();
    form.append("source", "broker");
    form.append("files", new Blob([body]), "feed.csv");
    return form;
  }
  const result = await call("documents", upload(csv), first);
  const id = result.files[0].id;
  assert.equal(result.trades.find((r) => r.id === record.internal_id).outcome, "matched");
  assert.equal(await call("documents/" + id, undefined, first), csv);
  await call("documents", upload(csv.replace("251.00", "252.00")), first, 409);
  await call("documents", upload("bad,row\n1,2"), first, 400);
  const second = await call("signup", { ...user, email: "second@example.org" });
  assert.deepEqual(await call(investigation, undefined, second), []);
  await call("documents/" + id, undefined, second, 404);
  await call("match", {}, { ...second, id: first.id }, 401);
  const other = await call("workspace", undefined, second);
  assert.equal(other.trades.length, 1000);
  assert.equal(other.trades.find((r) => r.key === row.key).review, undefined);
  assert.equal(other.audit.length, 0);
  await call("logout", {}, first);
  await call("workspace", undefined, first, 401);
  const login = await call("login", user);
  await stop();
  await start();
  assert.equal((await call("session", undefined, login)).id, first.id);
  const after = await call("match", {}, login);
  assert.equal((await call(investigation, undefined, login))[0].question, "Explain");
  assert.equal(after.files.length, initial.files.length + 2);
  assert.equal(after.trades.length, 1001);
  assert.equal(after.trades.find((r) => r.key === row.key).review.note, decision.note);
  assert.equal(after.audit.length, 6);
});
