import React from "react";
import { X } from "lucide-react";
import { Status, IconButton } from "../common.jsx";
import { names, display } from "../../data/workspace.js";

export function Drawer({ title, id, onClose, children }) {
  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside role="dialog" aria-label={title} className="detail-drawer">
        <div className="drawer-header">
          <div>
            <span className="eyebrow">{title}</span>
            <h2>{id}</h2>
          </div>
          <IconButton label="Close details" onClick={onClose}>
            <X size={19} />
          </IconButton>
        </div>
        {children}
      </aside>
    </div>
  );
}
export function Comparison({ trade }) {
  const { internal, broker, differences } = trade;
  return (
    <div className="drawer-section">
      <h4>{trade.issue}</h4>
      <p className="pair-note">{trade.method}</p>
      <table className="comparison">
        <thead>
          <tr>
            <th>Field</th>
            <th>Internal</th>
            <th>Broker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Record ID</td>
            <td>{internal?.internal_id || "—"}</td>
            <td>{broker?.confirmation_id || "—"}</td>
          </tr>
          {Object.entries({
            execution_ref: "Reference",
            instrument: "Instrument",
            executed_at: "Execution (IST)",
            ...names,
          }).map(([field, label]) => (
            <tr key={field} className={differences.includes(field) ? "diff" : ""}>
              <td>{label}</td>
              {[internal, broker].map((row, i) => (
                <td key={i}>
                  {field === "executed_at" && row
                    ? row.executed_at.slice(0, 19).replace("T", " ")
                    : display(row, field)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function TradeDrawer({ trade, onClose, onInvestigate }) {
  return (
    <Drawer title="TRADE COMPARISON" id={trade.id} onClose={onClose}>
      <div className="drawer-badges">
        <Status value={trade.status} />
        {trade.review && <Status value={trade.review.status} />}
      </div>
      <Comparison trade={trade} />
      <div className="drawer-actions">
        <button className="btn secondary" onClick={onClose}>
          Close
        </button>
        {trade.status !== "Matched" && (
          <button className="btn primary" onClick={onInvestigate}>
            Review exception
          </button>
        )}
      </div>
    </Drawer>
  );
}
