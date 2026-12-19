import React from "react";
import { SectionHeading, EmptyState } from "../../components/common.jsx";
import { Paged } from "../../components/Records.jsx";
import { exportRows } from "../../api.js";
export function AuditPage({ rows, user }) {
  return (
    <>
      <SectionHeading
        eyebrow="WORKSPACE HISTORY"
        title="Audit trail"
        description={"Matching runs, imports and review decisions by " + user.email + " in local time."}
        action={
          <button
            className="btn secondary"
            disabled={!rows.length}
            onClick={() =>
              exportRows(
                "audit",
                rows.map((r) => ({ ...r, reviewer: user.email })),
              )
            }
          >
            Export CSV
          </button>
        }
      />
      <div className="panel">
        {rows.length ? (
          <Paged rows={rows}>
            {(slice) =>
              slice.map((row) => (
                <article className="event-row" key={row.id}>
                  <div>
                    <b>{row.action}</b>
                    <p>{row.details}</p>
                  </div>
                  <small>{new Date(row.at).toLocaleString()}</small>
                </article>
              ))
            }
          </Paged>
        ) : (
          <EmptyState
            title="No activity yet"
            description="Run matching, import a document or review a case to create your first entry."
          />
        )}
      </div>
    </>
  );
}
export function SettingsPage({ user, signOut }) {
  return (
    <>
      <SectionHeading
        eyebrow="ADMINISTRATION"
        title="Settings"
        description="Your account and current reconciliation rules."
        action={
          <button className="btn secondary" onClick={signOut}>
            Sign out
          </button>
        }
      />
      <div className="panel">
        {[
          ["Account", user.name + " · " + user.email],
          [
            "Workspace",
            "Your uploads and reviews are private to your account. Each workspace starts with 1,000 synthetic INR cases.",
          ],
          [
            "Record pairing",
            "Pair by unique execution reference first. If the broker reference is blank, require a unique match in both directions for the same broker, symbol and date, within 10 seconds in IST.",
          ],
          [
            "Field checks",
            "Compare broker, symbol, side, quantity, INR price and settlement date exactly. The instrument name is displayed as a description.",
          ],
          [
            "Review policy",
            "Missing records, broker, side and symbol discrepancies receive high priority. Resolving an exception preserves the original matching result.",
          ],
        ].map(([title, body]) => (
          <article className="event-row" key={title}>
            <div>
              <b>{title}</b>
              <p>{body}</p>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
