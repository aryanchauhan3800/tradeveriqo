const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const money = (value) => (value == null ? "—" : inr.format(value));
export const names = {
  price_inr: "Price",
  quantity: "Quantity",
  settlement_date: "Settlement date",
  side: "Side",
  broker: "Broker",
  symbol: "Symbol",
};
export function display(record, field) {
  if (!record) return "—";
  if (field === "price_inr") return money(record[field]);
  if (field === "quantity") return Number(record[field]).toLocaleString("en-IN");
  return record[field] || "—";
}
export function prepare(rows) {
  const trades = [],
    exceptions = [];
  for (const row of rows) {
    const { internal, broker, differences, outcome } = row;
    const source = internal || broker;
    const status = outcome === "matched" ? "Matched" : outcome === "field_mismatch" ? "Unmatched" : "Missing";
    const trade = {
      ...row,
      status,
      counterparty: source.broker,
      instrument: source.instrument,
      quantity: display(source, "quantity"),
      price: display(source, "price_inr"),
    };
    trades.push(trade);
    if (status === "Matched") continue;
    const detail = differences.length
      ? differences
          .map(
            (field) =>
              names[field] +
              " · Internal " +
              display(internal, field) +
              " / Broker " +
              display(broker, field),
          )
          .join(" · ")
      : row.issue;
    let amount = "—";
    if (differences.length && differences.every((field) => ["price_inr", "quantity"].includes(field))) {
      const gross = (r) => BigInt(r.price_inr.replace(".", "")) * BigInt(r.quantity);
      amount = money(Math.abs(Number(gross(internal) - gross(broker))) / 100);
    }
    const priority =
      status === "Missing" ||
      differences.includes("side") ||
      differences.includes("symbol") ||
      differences.includes("broker")
        ? "High"
        : "Medium";
    exceptions.push({
      id: "EXC-" + row.id,
      trade: row.id,
      key: row.key,
      item: trade,
      issue: row.issue,
      detail,
      priority,
      amount,
      counterparty: source.broker,
      status: row.review?.status || "Open",
      date: row.date,
    });
  }
  exceptions.sort((a, b) => a.priority.localeCompare(b.priority));
  return { trades, exceptions };
}

export function volumes(trades, days) {
  const grouped = new Map();
  for (const t of trades) {
    if (!grouped.has(t.date)) grouped.set(t.date, { day: t.date, matched: 0, exceptions: 0 });
    grouped.get(t.date)[t.status === "Matched" ? "matched" : "exceptions"]++;
  }
  return [...grouped.values()].reverse().slice(-days);
}
