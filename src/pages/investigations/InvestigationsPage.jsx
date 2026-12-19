import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  FileText,
  LoaderCircle,
  Send,
  Sparkles,
  Search,
  RefreshCw,
} from "lucide-react";
import { SectionHeading, Status, EmptyState } from "../../components/common.jsx";
import { search, Paged } from "../../components/Records.jsx";
import { request } from "../../api.js";
import "./investigations.css";

function Report({ report, jump }) {
  const { finding, explanation, sources, related, candidate } = report;
  return (
    <div className="ai-report">
      {report.question && <p className="ai-question">{report.question}</p>}
      <div className="ai-eyebrow">
        <Sparkles size={14} /> Root cause assessment
      </div>
      <h3>{finding.title}</h3>
      <p>{explanation}</p>
      {report.disagreement && (
        <p className="ai-warning">
          The model and the evidence check disagreed. This assessment uses the field check. Verify the source
          event manually.
        </p>
      )}
      <div className="ai-action">
        <b>Recommended check</b>
        <p>{report.nextStep}</p>
      </div>
      <div className="ai-eyebrow">
        <FileText size={14} /> Sources used
      </div>
      {sources.map((s) => (
        <details key={s.ref} open={!["broker", "internal", "document"].includes(s.kind)}>
          <summary>
            <span>{s.ref}</span> {s.id} · {s.kind.replaceAll("_", " ")}
          </summary>
          <p>{s.text}</p>
          {s.time && <small>{s.time.slice(0, 19).replace("T", " ")} IST</small>}
          {s.file && (
            <a href={"/api/documents/" + encodeURIComponent(s.file)} download={s.id}>
              Download document
            </a>
          )}
        </details>
      ))}
      {candidate && (
        <div className="ai-action">
          <b>Possible counterpart · {candidate.id}</b>
          <p>{candidate.text}</p>
          <small>Text similarity {candidate.similarity}. Verify manually before pairing.</small>
        </div>
      )}
      {related.length > 0 && (
        <>
          <div className="ai-eyebrow">Similar sample cases · for comparison only</div>
          <div className="ai-related">
            {related.map((r) => (
              <button key={r.key} onClick={() => jump(r)} title={r.issue}>
                {r.id}
                <ArrowUpRight size={13} />
              </button>
            ))}
          </div>
        </>
      )}
      <small>
        {report.model} · {new Date(report.at).toLocaleString()} · Human review required
      </small>
    </div>
  );
}

function Analysis({ entry, user, review, refresh, jump, health }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(0);
  const path = "investigations/" + entry.key;
  useEffect(() => {
    let active = true;
    request(path, undefined, user.id)
      .then((data) => {
        if (active) setHistory(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path, user.id]);
  async function analyze(prompt) {
    setError("");
    setWorking(true);
    try {
      const reports = await request(path, { question: prompt }, user.id);
      setHistory(reports);
      setSelected(0);
      setQuestion("");
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setWorking(false);
    }
  }
  const current = history[selected];
  const event = entry.item.evidence;
  return (
    <section className="panel ai-detail">
      <div className="ai-casehead">
        <div>
          <div className="ai-eyebrow">
            {entry.trade} · {entry.date}
          </div>
          <h2>{entry.issue}</h2>
          <p>
            {entry.item.instrument} · {entry.counterparty}
          </p>
        </div>
        <button className="btn secondary" onClick={() => review(entry)}>
          Review case <ArrowRight size={15} />
        </button>
      </div>
      <div className="ai-facts">
        <div>
          <small>Internal booking</small>
          <b>{entry.item.internal?.internal_id || "Missing"}</b>
        </div>
        <div>
          <small>Confirmation</small>
          <b>{entry.item.broker?.confirmation_id || "Missing"}</b>
        </div>
        <div>
          <small>Gross difference</small>
          <b>{entry.amount}</b>
        </div>
      </div>
      {entry.item.differences.length > 0 && <p className="ai-delta">{entry.detail}</p>}
      {!current && (
        <div className="ai-opening">
          <div className="ai-eyebrow">
            <Clock3 size={14} /> {event ? event.source.replaceAll("_", " ") : "Trade timeline"}
          </div>
          <p>
            {event?.text ||
              "No investigation event is linked to this case. The agent will check available records for supporting evidence."}
          </p>
          {event && (
            <small>
              {event.event_id} · {event.event_time.slice(0, 19).replace("T", " ")} IST
            </small>
          )}
        </div>
      )}
      <div className="ai-controls">
        <button
          className="btn primary"
          disabled={working || loading || !health?.ready}
          onClick={() => analyze("")}
        >
          {working ? (
            <LoaderCircle className="ai-spin" size={16} />
          ) : current ? (
            <RefreshCw size={15} />
          ) : (
            <Sparkles size={16} />
          )}
          {working ? "Analyzing evidence…" : current ? "Run again" : "Run investigation"}
        </button>
        {history.length > 1 && (
          <select
            className="select"
            aria-label="Previous analyses"
            value={selected}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            {history.map((r, i) => (
              <option key={r.id} value={i}>
                {i === 0 ? "Latest · " : ""}
                {new Date(r.at).toLocaleString()}
              </option>
            ))}
          </select>
        )}
      </div>
      <form
        className="ai-ask"
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim()) analyze(question.trim());
        }}
      >
        <input
          aria-label="Ask about this case"
          placeholder="Ask about a value, event or next step…"
          maxLength={500}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={working}
        />
        <button aria-label="Ask agent" disabled={!health?.ready || working || loading || !question.trim()}>
          <Send size={17} />
        </button>
      </form>
      {error && (
        <p role="alert" className="ai-error">
          {error}
        </p>
      )}
      <div role="status">
        {working && (
          <p className="ai-working">Checking trade records and retrieved sources with {health?.model}…</p>
        )}
      </div>
      {current && <Report report={current} jump={jump} />}
    </section>
  );
}

export function InvestigationsPage({ exceptions, query, setQuery, setSelectedException, user, update }) {
  const [filter, setFilter] = useState("Active");
  const [selected, setSelected] = useState("");
  const [health, setHealth] = useState(null);
  useEffect(() => {
    let active = true,
      timer;
    async function check() {
      let next;
      try {
        next = await request("agent", undefined, user.id);
      } catch (e) {
        next = { ready: false, message: e.message };
      }
      if (active) {
        setHealth(next);
        timer = setTimeout(check, next.ready ? 45000 : 6000);
      }
    }
    check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user.id]);
  const rows = exceptions
    .filter(
      (e) =>
        (filter === "All" || (filter === "Active" ? e.status !== "Resolved" : filter === e.status)) &&
        search(e, query),
    )
    .sort((a, b) => a.status.localeCompare(b.status));
  const entry = rows.find((e) => e.key === selected) || rows[0];
  function jump(r) {
    setFilter("All");
    setQuery(r.id);
    setSelected(r.key);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <SectionHeading
        eyebrow="INVESTIGATION AGENT"
        title="Investigations"
        description="Trace a discrepancy to its source and decide what to verify next."
        action={
          <div className="ai-health">
            <i />
            {!health
              ? "Connecting…"
              : health.ready
                ? health.model + " · " + health.indexed.toLocaleString() + " cases indexed"
                : health.message || "Waiting for Ollama"}
          </div>
        }
      />
      <div className="ai-grid">
        <section className="panel ai-queue">
          <div className="ai-filters">
            <div className="search-box">
              <Search size={16} />
              <input
                type="search"
                className="search-input"
                aria-label="Find a case"
                placeholder="Search cases…"
                value={query}
                onChange={(e) => {
                  setSelected("");
                  setQuery(e.target.value);
                }}
              />
            </div>
            <select
              className="select"
              aria-label="Case status"
              value={filter}
              onChange={(e) => {
                setSelected("");
                setFilter(e.target.value);
              }}
            >
              {["Active", "Open", "Investigating", "Resolved", "All"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <Paged rows={rows} key={filter + query} onPage={(row) => setSelected(row.key)}>
            {(slice) => (
              <div className="ai-list" key={slice[0].key}>
                {slice.map((e) => (
                  <button
                    className="ai-entry"
                    key={e.key}
                    aria-pressed={entry?.key === e.key}
                    onClick={() => setSelected(e.key)}
                  >
                    <div>
                      <strong>{e.trade}</strong>
                      <Status value={e.status} />
                    </div>
                    <b>{e.issue}</b>
                    <small>
                      {e.counterparty} · {e.date}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </Paged>
        </section>
        {entry ? (
          <Analysis
            key={entry.key}
            entry={entry}
            user={user}
            review={setSelectedException}
            refresh={update}
            jump={jump}
            health={health}
          />
        ) : (
          <EmptyState title="No matching cases" description="Try another search or case status." />
        )}
      </div>
    </>
  );
}
