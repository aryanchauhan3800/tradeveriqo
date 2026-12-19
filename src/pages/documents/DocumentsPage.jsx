import React, { useState } from "react";
import { Download, UploadCloud } from "lucide-react";
import { SectionHeading } from "../../components/common.jsx";
import { Paged } from "../../components/Records.jsx";

export function DocumentsPage({ files, busy, update }) {
  const [source, setSource] = useState("broker");
  const [count, setCount] = useState(0);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const ok = await update(
      "documents",
      new FormData(form),
      source === "evidence" ? "Evidence saved." : "Feed processed and matching updated.",
    );
    if (ok) {
      form.elements.files.value = "";
      setCount(0);
    }
  }
  return (
    <>
      <SectionHeading
        eyebrow="DATA SOURCES"
        title="Documents"
        description="Download the starter CSVs for column names and formats. Imports add new records and skip identical rows."
      />
      <form className="panel upload-panel" onSubmit={submit}>
        <h3>Import documents</h3>
        <div className="upload-fields">
          <select
            name="source"
            className="select"
            aria-label="Document source"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setCount(0);
            }}
          >
            <option value="broker">Broker confirmations</option>
            <option value="internal">Internal trades</option>
            <option value="evidence">Supporting evidence</option>
          </select>
          <input
            required
            key={source}
            aria-label="Select files"
            type="file"
            name="files"
            multiple
            accept={source === "evidence" ? ".pdf,.xlsx,.xls,.eml,.txt,.csv" : ".csv"}
            onChange={(e) => setCount(e.target.files.length)}
          />
          <button disabled={busy || !count} className="btn primary">
            <UploadCloud size={17} />
            {source === "evidence" ? "Save evidence" : "Upload and match"}
          </button>
        </div>
        <p>
          {source === "evidence"
            ? "For AI review, name a TXT or plain-text EML file with the exact trade or confirmation ID, such as TRD-1024.txt. Other files are stored for manual review."
            : "Use " +
              (source === "internal" ? "internal_trades.csv" : "broker_confirmations.csv") +
              " as a template. Conflicting IDs cancel the whole import."}{" "}
          Up to five files, 20 MB each.
        </p>
      </form>
      <div className="panel table-panel">
        <div className="panel-heading">
          <h3>Document library</h3>
        </div>
        <Paged rows={files}>
          {(slice) => (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>FILE</th>
                    <th>SOURCE</th>
                    <th>SIZE</th>
                    <th>ADDED</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {slice.map((f) => (
                    <tr key={f.id}>
                      <td>{f.name}</td>
                      <td>{f.source}</td>
                      <td>{(f.size / 1024).toFixed(1)} KB</td>
                      <td>{f.created ? new Date(f.created).toLocaleString() : "Starter dataset"}</td>
                      <td>
                        <a
                          className="text-link"
                          href={"/api/documents/" + encodeURIComponent(f.id)}
                          download={f.name}
                        >
                          <Download size={14} /> Download
                        </a>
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
