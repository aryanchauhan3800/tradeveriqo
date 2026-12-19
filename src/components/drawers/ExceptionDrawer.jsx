import React, { useState } from "react";
import { Status, Priority } from "../common.jsx";
import { Drawer, Comparison } from "./TradeDrawer.jsx";
export function ExceptionDrawer({ item, onClose, onReview, busy, files, investigate }) {
  const { evidence, review } = item.item;
  const attachments = files.filter(
    (file) =>
      file.source === "Sample evidence" && file.name.split(".")[0] === item.item.broker?.confirmation_id,
  );
  const [note, setNote] = useState(review?.note || "");
  return (
    <Drawer title="EXCEPTION REVIEW" id={item.id} onClose={onClose}>
      <div className="drawer-badges">
        <Priority value={item.priority} />
        <Status value={item.status} />
      </div>
      <Comparison trade={item.item} />
      <div className="drawer-section">
        <h4>Investigation evidence</h4>
        {investigate && (
          <button className="btn secondary small" style={{ marginBottom: 10 }} onClick={investigate}>
            Open AI investigation
          </button>
        )}
        {evidence ? (
          <div className="finding">
            <div className="finding-label">
              {evidence.event_id} · {evidence.source.replaceAll("_", " ")}
            </div>
            <p>{evidence.text}</p>
            <small>{evidence.event_time.slice(0, 19).replace("T", " ")} IST</small>
          </div>
        ) : (
          <p className="pair-note">No event linked to this case.</p>
        )}
        {attachments.length > 0 && (
          <div className="review-files">
            {attachments.map((file) => (
              <a
                className="text-link"
                key={file.id}
                href={"/api/documents/" + encodeURIComponent(file.id)}
                download={file.name}
              >
                {file.name}
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="drawer-section">
        <label className="review-note">
          Reviewer note
          <textarea
            readOnly={busy || item.status === "Resolved"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            placeholder="Record your findings. A note is required to resolve."
          />
        </label>
        <p className="pair-note">Resolution closes the review and preserves both source records.</p>
      </div>
      <div className="drawer-actions">
        {item.status === "Resolved" ? (
          <button className="btn primary" disabled={busy} onClick={() => onReview("Open", "")}>
            Reopen case
          </button>
        ) : (
          <>
            {item.status === "Open" && (
              <button
                className="btn secondary"
                disabled={busy}
                onClick={() => onReview("Investigating", note)}
              >
                Start investigation
              </button>
            )}
            <button
              className="btn primary"
              disabled={busy || !note.trim()}
              onClick={() => onReview("Resolved", note)}
            >
              Resolve case
            </button>
          </>
        )}
      </div>
    </Drawer>
  );
}
