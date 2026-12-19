import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Search, Download } from "lucide-react";
import { EmptyState } from "./common.jsx";
import { exportRows } from "../api.js";

export function search(item, query) {
  const trade = item.item || item;
  return [
    item.id,
    item.status,
    trade.issue,
    ...Object.values(trade.internal || {}),
    ...Object.values(trade.broker || {}),
    trade.evidence?.text,
    trade.evidence?.event_id,
  ]
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}
export function Toolbar({ query, setQuery, filter, setFilter, options, rows, name }) {
  function download() {
    exportRows(
      name,
      rows.map((row) => {
        const t = row.item || row;
        return {
          internal_id: t.internal?.internal_id,
          confirmation_id: t.broker?.confirmation_id,
          date: t.date,
          broker: t.counterparty,
          instrument: t.instrument,
          outcome: t.outcome,
          method: t.method,
          fields: t.differences.join("|"),
          internal_values: t.differences.map((f) => t.internal[f]).join("|"),
          broker_values: t.differences.map((f) => t.broker[f]).join("|"),
          review: t.outcome === "matched" ? "" : t.review?.status || "Open",
          note: t.review?.note,
          event: t.evidence?.event_id,
        };
      }),
    );
  }
  return (
    <div className="table-toolbar">
      <div className="search-box">
        <Search size={16} />
        <input
          type="search"
          className="search-input"
          placeholder="Search ID, broker, symbol or issue…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="toolbar-actions">
        <select
          aria-label="Filter status"
          className="select"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", ...options].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="btn secondary small" disabled={!rows.length} onClick={download}>
          <Download size={15} /> Export CSV
        </button>
      </div>
    </div>
  );
}
export function Paged({ rows, children, onPage }) {
  const [current, setPage] = useState(0);
  const last = Math.ceil(rows.length / 25) - 1;
  if (!rows.length) return <EmptyState title="No records" description="There are no results in this view." />;
  const page = Math.min(current, last);
  const start = page * 25;
  return (
    <>
      {children(rows.slice(start, start + 25))}
      <div className="table-bottom">
        <span>
          {start + 1}–{Math.min(start + 25, rows.length)} of {rows.length}
        </span>
        <div className="pagination">
          <button
            aria-label="Previous page"
            disabled={!page}
            onClick={() => {
              setPage(page - 1);
              onPage?.(rows[start - 25]);
            }}
          >
            <ChevronLeft size={15} />
          </button>
          <span>
            {page + 1} / {last + 1}
          </span>
          <button
            aria-label="Next page"
            disabled={page === last}
            onClick={() => {
              setPage(page + 1);
              onPage?.(rows[start + 25]);
            }}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </>
  );
}
