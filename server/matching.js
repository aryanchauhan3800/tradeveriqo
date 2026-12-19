import { parse } from "csv-parse/sync";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const starter = new URL("./starter/", import.meta.url);
export const feeds = { internal: "internal_trades.csv", broker: "broker_confirmations.csv" };
const fields = [
  "execution_ref",
  "broker",
  "symbol",
  "instrument",
  "executed_at",
  "side",
  "quantity",
  "price_inr",
  "settlement_date",
];
const idField = { internal: "internal_id", broker: "confirmation_id" };
export const fieldNames = {
  broker: "Broker",
  symbol: "Symbol",
  side: "Side",
  quantity: "Quantity",
  price_inr: "Price",
  settlement_date: "Settlement date",
};

export function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

function validDay(day) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}

export function validate(row, source) {
  const key = idField[source];
  const record = {};
  for (const field of [key, ...fields]) {
    const value = row[field];
    check(
      typeof value === "string" &&
        value.trim().length <= 120 &&
        (value.trim() || (source === "broker" && field === "execution_ref")),
      "Check the " + field + " column.",
    );
    record[field] = value.trim();
  }
  check(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(record[key]), "Invalid record ID.");
  check(["BUY", "SELL"].includes(record.side), "Side must be BUY or SELL.");
  check(/^[1-9]\d{0,8}$/.test(record.quantity), "Quantity must be a positive integer up to 9 digits.");
  check(
    /^\d{1,10}(\.\d{1,2})?$/.test(record.price_inr) && Number(record.price_inr) > 0,
    "Use a positive INR price with up to two decimals.",
  );
  const [rupees, paise = ""] = record.price_inr.split(".");
  record.price_inr = Number(rupees) + "." + paise.padEnd(2, "0");
  const stamp = record.executed_at;
  check(
    /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d:[0-5]\d\+05:30$/.test(stamp) && validDay(stamp.slice(0, 10)),
    "Use an IST timestamp such as 2026-11-04T09:22:09+05:30.",
  );
  check(validDay(record.settlement_date), "Invalid settlement date.");
  return record;
}

export function readFeed(bytes, source) {
  let rows;
  try {
    rows = parse(bytes, { columns: true, skip_empty_lines: true, bom: true, trim: true });
  } catch {
    check(false, "Invalid CSV. Check the column count and quoting.");
  }
  check(rows.length && rows.length <= 10000, "Import between 1 and 10,000 rows per file.");
  return rows.map((row, index) => {
    try {
      return validate(row, source);
    } catch (err) {
      throw Object.assign(err, { message: "Row " + (index + 2) + " · " + err.message });
    }
  });
}

const seed = Object.fromEntries(
  Object.entries(feeds).map(([source, name]) => [
    source,
    readFeed(readFileSync(new URL("inputs/" + name, starter)), source),
  ]),
);
const events = parse(readFileSync(new URL("inputs/investigation_events.csv", starter)), { columns: true });
const evidence = new Map(events.map((event) => [event.internal_id + "|" + event.confirmation_id, event]));

function indexBy(rows, key) {
  const index = new Map();
  for (const row of rows) {
    const value = key(row);
    if (!index.has(value)) index.set(value, []);
    index.get(value).push(row);
  }
  return index;
}

function result(internal, broker, method) {
  const id = internal?.internal_id || broker.confirmation_id;
  const pairKey = (internal?.internal_id || "") + "|" + (broker?.confirmation_id || "");
  const key = createHash("sha256")
    .update(JSON.stringify([internal, broker]))
    .digest("hex");
  const differences =
    internal && broker ? Object.keys(fieldNames).filter((field) => internal[field] !== broker[field]) : [];
  let outcome = "matched";
  if (!internal) outcome = "missing_internal";
  else if (!broker) outcome = "missing_broker";
  else if (differences.length) outcome = "field_mismatch";
  let issue = "Matched";
  if (differences.length) issue = differences.map((field) => fieldNames[field]).join(", ") + " mismatch";
  if (!internal) issue = "Missing internal booking";
  if (!broker) issue = "Missing broker confirmation";
  const date = (internal || broker).executed_at.slice(0, 10);
  return {
    key,
    id,
    date,
    internal: internal ?? null,
    broker: broker ?? null,
    method,
    differences,
    outcome,
    issue,
    evidence: outcome === "matched" ? null : evidence.get(pairKey) || null,
  };
}

// Reserve explicit references first. A fallback requires a unique candidate in both directions.
export function match(internal, broker) {
  const internalRefs = indexBy(internal, (r) => r.execution_ref);
  const brokerRefs = indexBy(broker, (r) => r.execution_ref);
  const pairs = new Map(),
    used = new Set();
  function pair(a, b, method) {
    pairs.set(a, { broker: b, method });
    used.add(b);
  }
  for (const row of internal) {
    const candidates = brokerRefs.get(row.execution_ref);
    if (candidates?.length === 1 && internalRefs.get(row.execution_ref).length === 1)
      pair(row, candidates[0], "Execution reference");
  }
  const group = (r) => JSON.stringify([r.broker, r.symbol, r.executed_at.slice(0, 10)]);
  const available = indexBy(
    internal.filter((r) => !pairs.has(r) && !brokerRefs.has(r.execution_ref)),
    group,
  );
  const possible = new Map(),
    counts = new Map();
  for (const row of broker) {
    if (row.execution_ref) continue;
    const stamp = Date.parse(row.executed_at);
    const candidates = (available.get(group(row)) || []).filter(
      (r) => Math.abs(Date.parse(r.executed_at) - stamp) <= 10000,
    );
    for (const candidate of candidates) counts.set(candidate, (counts.get(candidate) || 0) + 1);
    if (candidates.length === 1) possible.set(row, candidates[0]);
  }
  for (const [b, a] of possible)
    if (counts.get(a) === 1) pair(a, b, "Broker, symbol and time within 10 seconds");
  const results = internal.map((a) =>
    result(a, pairs.get(a)?.broker, pairs.get(a)?.method || "No unique pair"),
  );
  for (const b of broker) if (!used.has(b)) results.push(result(null, b, "No unique pair"));
  return results.sort((a, b) =>
    (b.internal || b.broker).executed_at.localeCompare((a.internal || a.broker).executed_at),
  );
}

export function reconcile(extra = []) {
  const inputs = {};
  for (const source of Object.keys(feeds)) {
    const id = idField[source];
    const records = new Map(seed[source].map((row) => [row[id], row]));
    const refs = new Set(seed[source].map((row) => row.execution_ref));
    for (const item of extra) {
      if (item.source !== source) continue;
      const row = item.record;
      if (records.has(row[id])) {
        check(
          JSON.stringify(records.get(row[id])) === JSON.stringify(row),
          "Conflicting record ID " + row[id] + ". Check the file.",
          409,
        );
        continue;
      }
      check(
        !row.execution_ref || !refs.has(row.execution_ref),
        "Duplicate execution reference " + row.execution_ref + " in " + source + ".",
        409,
      );
      refs.add(row.execution_ref);
      records.set(row[id], row);
    }
    inputs[source] = Array.from(records.values());
  }
  return match(inputs.internal, inputs.broker);
}
