import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Download,
  MoreHorizontal,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Paged, Toolbar, search } from "../../components/Records.jsx";
import { volumes } from "../../data/workspace.js";
import { exportRows } from "../../api.js";
import { DashboardMetricCard } from "./DashboardMetricCard.jsx";
import { ActivityChart, MatchRateRing, VolumeChart } from "./WorkspaceCharts.jsx";
import { Status, Priority, SectionHeading, EmptyState } from "../../components/common.jsx";

function Range({ days, setDays }) {
  return (
    <select
      aria-label="Trade dates"
      className="select compact"
      value={days}
      onChange={(e) => setDays(Number(e.target.value))}
    >
      <option value={0}>All dates</option>
      <option value={7}>Last 7 trading days</option>
      <option value={14}>Last 14 trading days</option>
    </select>
  );
}
function summarize(trades) {
  const matched = trades.filter((t) => t.status === "Matched").length;
  const missing = trades.filter((t) => t.status === "Missing").length;
  return {
    matched,
    missing,
    unmatched: trades.length - matched - missing,
    rate: Number(((100 * matched) / trades.length).toFixed(1)),
  };
}
function Metrics({ trades, exceptions, open }) {
  const { matched, rate } = summarize(trades);
  return (
    <div className="metrics-grid">
      <DashboardMetricCard
        label="Total cases"
        value={trades.length.toLocaleString("en-US")}
        change={trades.filter((t) => t.internal).length + " internal"}
        foot={trades.filter((t) => t.broker).length + " broker"}
        icon={BriefcaseBusiness}
      />
      <DashboardMetricCard
        label="Match rate"
        value={rate + "%"}
        change={matched + " matched"}
        foot="exact comparisons"
        icon={CheckCircle2}
        tone="green"
      />
      <DashboardMetricCard
        label="Active exceptions"
        value={open.length}
        change={open.filter((e) => e.priority === "High").length + " high priority"}
        foot="awaiting resolution"
        icon={AlertCircle}
        tone="orange"
      />
      <DashboardMetricCard
        label="Resolved exceptions"
        value={exceptions.length - open.length}
        change={exceptions.length + " total"}
        foot="exceptions detected"
        icon={ShieldCheck}
        tone="purple"
      />
    </div>
  );
}
export function Overview({ trades, exceptions, open, go, setSelectedTrade, setSelectedException }) {
  const [days, setDays] = useState(0);
  const { matched, unmatched, missing, rate } = summarize(trades);
  const recent = trades.slice(0, 5);
  return (
    <>
      <section className="overview-hero">
        <div className="hero-copy">
          <div className="workspace-label">
            <i /> INR · Private workspace
          </div>
          <h1>
            Trade operations
            <br />
            <em>overview.</em>
          </h1>
          <p>Monitor matching activity and resolve trade exceptions across your workspace.</p>
          <div className="heading-actions">
            <button className="btn primary" onClick={() => go("Documents")}>
              <Plus size={16} /> Upload documents
            </button>
            <button className="btn secondary" onClick={() => go("Reports & analytics")}>
              View report <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
        <button
          className="sculpture-control"
          onClick={() => window.dispatchEvent(new Event("sculpture-morph"))}
        >
          <RefreshCw size={14} /> Morph sculpture
        </button>
      </section>
      <div className="overview-section-title">
        <h2>Workspace performance</h2>
        <button className="text-link" onClick={() => go("Exceptions")}>
          Review exceptions <ArrowRight size={14} />
        </button>
      </div>
      <Metrics trades={trades} exceptions={exceptions} open={open} />
      <div className="dashboard-grid">
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Trade processing activity</h3>
              <p>Matched trades and exceptions over time</p>
            </div>
            <Range days={days} setDays={setDays} />
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-blue" />
              Matched trades
            </span>
            <span>
              <i className="legend-orange" />
              Exceptions
            </span>
          </div>
          <ActivityChart volumeData={volumes(trades, days)} />
        </div>
        <div className="panel status-panel">
          <div className="panel-heading">
            <div>
              <h3>Matching overview</h3>
              <p>Current processing status</p>
            </div>
            <button className="more-btn" onClick={() => go("Trade matching")}>
              <MoreHorizontal size={19} />
            </button>
          </div>
          <MatchRateRing rate={rate} />
          <div className="status-breakdown">
            <div>
              <span>
                <i className="legend-green" />
                Matched
              </span>
              <b>{matched}</b>
            </div>
            <div>
              <span>
                <i className="legend-orange" />
                Field mismatch
              </span>
              <b>{unmatched}</b>
            </div>
            <div>
              <span>
                <i className="legend-gray" />
                Missing side
              </span>
              <b>{missing}</b>
            </div>
          </div>
          <button className="text-link" onClick={() => go("Trade matching")}>
            View all trades <ArrowRight size={14} />
          </button>
        </div>
      </div>
      <div className="lower-grid">
        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent trade activity</h3>
              <p>Latest trades processed by the platform</p>
            </div>
            <button className="text-link" onClick={() => go("Trade matching")}>
              View all <ArrowRight size={14} />
            </button>
          </div>
          <TradeTable trades={recent} onSelect={setSelectedTrade} compact />
        </div>
        <div className="panel exceptions-panel">
          <div className="panel-heading">
            <div>
              <h3>Priority exceptions</h3>
              <p>Items requiring your attention</p>
            </div>
            <button className="more-btn" onClick={() => go("Exceptions")}>
              <MoreHorizontal size={19} />
            </button>
          </div>
          {open.slice(0, 3).map((e) => (
            <button className="exception-mini" key={e.key} onClick={() => setSelectedException(e)}>
              <div className="exception-mini-icon">
                <AlertCircle size={16} />
              </div>
              <div className="exception-mini-content">
                <b>{e.issue}</b>
                <span>
                  {e.trade} · {e.counterparty}
                </span>
                <small>{e.date}</small>
              </div>
              <Priority value={e.priority} />
            </button>
          ))}
          <button className="text-link full-link" onClick={() => go("Exceptions")}>
            View exception queue <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </>
  );
}

export function TradeTable({ trades, onSelect, compact = false }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>TRADE ID</th>
            <th>COUNTERPARTY</th>
            <th>INSTRUMENT</th>
            <th>QUANTITY</th>
            <th>PRICE</th>
            <th>STATUS</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.key} onClick={() => onSelect(t)} className="click-row">
              <td>
                <button className="mono record-link">{t.id}</button>
                {!compact && <small className="cell-sub">{t.date}</small>}
              </td>
              <td>{t.counterparty}</td>
              <td>{t.instrument}</td>
              <td>{t.quantity}</td>
              <td className="price-cell">{t.price}</td>
              <td>
                <Status value={t.status} />
              </td>
              <td>
                <ChevronRight size={16} className="row-chevron" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {trades.length === 0 && (
        <EmptyState title="No trades found" description="Try changing your search or filter." />
      )}
    </div>
  );
}

export function TradesPage({
  trades,
  query,
  setQuery,
  filter,
  setFilter,
  setSelectedTrade,
  setModal,
  busy,
  update,
}) {
  const { matched, unmatched, missing } = summarize(trades);
  const rows = trades.filter((t) => (filter === "All" || t.status === filter) && search(t, query));
  return (
    <>
      <SectionHeading
        eyebrow="TRADE OPERATIONS"
        title="Trade matching"
        description="Compare broker confirmations against internal records. Select a trade to inspect both sides."
        action={
          <div className="heading-actions">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => update("match", {}, "Matching completed.")}
            >
              <RefreshCw size={15} /> Run matching
            </button>
            <button className="btn primary" onClick={() => setModal("newTrade")}>
              <Plus size={16} /> New trade
            </button>
          </div>
        }
      />
      <div className="metrics-strip">
        <div>
          <span>Total cases</span>
          <b>{trades.length}</b>
        </div>
        <div>
          <span>Matched</span>
          <b>{matched}</b>
        </div>
        <div>
          <span>Field mismatches</span>
          <b>{unmatched}</b>
        </div>
        <div>
          <span>Missing records</span>
          <b>{missing}</b>
        </div>
      </div>
      <div className="panel table-panel full-table">
        <Toolbar
          {...{ query, setQuery, filter, setFilter, rows }}
          name="trades"
          options={["Matched", "Unmatched", "Missing"]}
        />
        <Paged key={filter + query} rows={rows}>
          {(slice) => <TradeTable trades={slice} onSelect={setSelectedTrade} />}
        </Paged>
      </div>
    </>
  );
}
export function ReportsPage({ trades, exceptions }) {
  const [days, setDays] = useState(0);
  const dates = new Set([...new Set(trades.map((t) => t.date))].slice(0, days || undefined));
  const selected = trades.filter((t) => dates.has(t.date));
  const issues = exceptions.filter((e) => dates.has(e.date));
  const { matched, unmatched } = summarize(selected);
  const data = volumes(selected, 0);
  return (
    <>
      <SectionHeading
        eyebrow="PERFORMANCE & INSIGHTS"
        title="Reports & analytics"
        description="Daily reconciliation results by execution date, with current review status."
        action={
          <button className="btn secondary" onClick={() => exportRows("daily-results", data)}>
            <Download size={15} /> Export daily CSV
          </button>
        }
      />
      <div className="report-toolbar">
        <span>
          <CalendarDays size={15} /> Reporting period
        </span>
        <Range days={days} setDays={setDays} />
      </div>
      <Metrics trades={selected} exceptions={issues} open={issues.filter((e) => e.status !== "Resolved")} />
      <div className="dashboard-grid">
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Trade processing trend</h3>
              <p>Matched trades and exceptions</p>
            </div>
          </div>
          <VolumeChart volumeData={data} />
        </div>
        <div className="panel report-summary">
          <h3>Matching results</h3>
          <p>
            {selected.at(-1).date} – {selected[0].date}
          </p>
          <div>
            <span>Matched</span>
            <b>{matched}</b>
          </div>
          <div>
            <span>Field mismatches</span>
            <b>{unmatched}</b>
          </div>
          <div>
            <span>Missing broker confirmations</span>
            <b>{selected.filter((t) => !t.broker).length}</b>
          </div>
          <div>
            <span>Missing internal bookings</span>
            <b>{selected.filter((t) => !t.internal).length}</b>
          </div>
        </div>
      </div>
    </>
  );
}
