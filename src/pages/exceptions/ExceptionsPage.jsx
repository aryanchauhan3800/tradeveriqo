import React from "react";
import { RefreshCw, ChevronRight } from "lucide-react";
import { Status, Priority, SectionHeading } from "../../components/common.jsx";
import { Toolbar, Paged, search } from "../../components/Records.jsx";

export function ExceptionsPage({
  exceptions,
  open,
  query,
  setQuery,
  filter,
  setFilter,
  setSelectedException,
  busy,
  update,
}) {
  const rows = exceptions.filter(
    (e) =>
      (filter === "All" ||
        e.status === filter ||
        (filter === "High priority" && e.priority === "High" && e.status !== "Resolved")) &&
      search(e, query),
  );
  return (
    <>
      <SectionHeading
        eyebrow="EXCEPTION MANAGEMENT"
        title="Exception queue"
        description="Inspect discrepancies and record decisions. Gross difference is shown for price and quantity breaks."
        action={
          <button className="btn secondary" disabled={busy} onClick={() => update()}>
            <RefreshCw size={15} /> Refresh queue
          </button>
        }
      />
      <div className="metrics-strip exception-metrics">
        <div>
          <span>Open</span>
          <b>{exceptions.filter((e) => e.status === "Open").length}</b>
        </div>
        <div>
          <span>Investigating</span>
          <b>{exceptions.filter((e) => e.status === "Investigating").length}</b>
        </div>
        <div>
          <span>Active high priority</span>
          <b>{open.filter((e) => e.priority === "High").length}</b>
        </div>
        <div>
          <span>Resolved</span>
          <b>{exceptions.length - open.length}</b>
        </div>
      </div>
      <div className="panel table-panel full-table">
        <Toolbar
          {...{ query, setQuery, filter, setFilter, rows }}
          options={["Open", "Investigating", "High priority", "Resolved"]}
          name="exceptions"
        />
        <Paged key={filter + query} rows={rows}>
          {(slice) => (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>TRADE / BROKER</th>
                    <th>ISSUE</th>
                    <th>GROSS DIFFERENCE</th>
                    <th>PRIORITY</th>
                    <th>STATUS</th>
                    <th>TRADE DATE</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {slice.map((e) => (
                    <tr className="click-row" key={e.key} onClick={() => setSelectedException(e)}>
                      <td>
                        <button className="mono record-link">{e.trade}</button>
                        <small className="cell-sub">{e.counterparty}</small>
                      </td>
                      <td>{e.issue}</td>
                      <td>{e.amount}</td>
                      <td>
                        <Priority value={e.priority} />
                      </td>
                      <td>
                        <Status value={e.status} />
                      </td>
                      <td>{e.date}</td>
                      <td>
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
      </div>
    </>
  );
}
