# TradeVeriqo

A local React application with an Express API and a persistent SQLite database. Each account starts with the same 1,000 synthetic INR reconciliation cases. Additional trades, uploaded files, review decisions and audit entries are private to the account.

## Docker Compose

Run the stack with Docker Engine and Compose v2 or newer on Linux or Docker Desktop. Allow room for a CPU PyTorch image, MiniLM encoder and the roughly 2 GB Qwen model. The first build and model pull require internet access. No OpenAI API key is needed.

```sh
docker compose up -d --build
docker compose ps
curl -f http://127.0.0.1:3000/healthz
```

Open http://127.0.0.1:3000 and sign up. Use `APP_PORT=3001 docker compose up -d --build` if port 3000 is occupied. The model setup container should exit successfully after pulling Qwen. The application becomes healthy after the Python service finishes indexing all starter cases and confirms Ollama has the model.

Only the app port is published, on loopback. FastAPI uses a private Unix socket. Ollama stays on the Compose network. The `workspace` volume stores the SQLite database, uploads, reports and sessions. The `models` volume stores Ollama weights. The Docker database is separate from any native installation. Use `docker compose logs -f app ollama model` to troubleshoot and `docker compose down` to stop the stack while retaining both volumes.

For a server deployment, place an HTTPS reverse proxy in front of the app, pass through the same-origin API, allow time for inference and set `SECURE_COOKIES=true`. Run a single app replica with the persistent volume. Keep the AI services private. This is a synthetic-data prototype. Restrict registration and access before exposing it to the internet.

## Investigations

Open **Investigations**, search for a case and choose **Run investigation**. Expand the cited records, ask a question about the selected case, or open **Review case** to record your own decision. Choose All or Resolved to find closed reviews. The last ten reports for a case are available in the history dropdown. Questions are evaluated independently against current evidence. Each successful report is saved in the owner's workspace and logged. Analysis never edits a trade or resolves a case.

| Example | Evidence check |
| --- | --- |
| TRD-29776 | Internal amendment pending. Ask which settlement date the broker supplied. |
| TRD-48184 | Broker used an earlier version. Inspect the linked email event. |
| TRD-1024 | Insufficient evidence. Ask for the gross difference. |
| CN-810974 | Missing internal booking. The cause is unknown. |

The authenticated Node API loads the selected pair itself and sends it to a private FastAPI worker. LangGraph orchestrates retrieval, field checks, Ollama reasoning and citation validation. Sentence Transformers uses all-MiniLM-L6-v2 for semantic search. ChromaDB keeps a shared in-memory index of the 1,000 synthetic cases and a separate temporary collection for each request. Similar sample cases are for comparison only. On unpaired records, an optional semantic suggestion ranks up to 20 unpaired opposite-side records with the same broker, symbol and date. It never changes deterministic matching.

Qwen 2.5 3B proposes a hypothesis, identifies the question type and selects sources. Answers are composed from verified values and excerpts. The authoritative cause checks recognize the starter amendment and earlier-version event formats and verify the exact field and value direction. Unsubstantiated causes remain unknown. A disagreement with the model is flagged for review. This is constrained case Q&A, with no free-form trade instructions or autonomous actions. The model is pretrained. No training or runtime lookup uses the evaluation labels.

To add supporting text, upload a UTF-8 TXT or plain-text EML file under **Documents → Supporting evidence**. Name it exactly after either record ID, for example `TRD-1024.txt`. Rerun the investigation. The worker considers the five newest matching uploads, reads up to 32 KiB from each and ranks excerpts from up to 6,000 characters per file. Up to three document excerpts accompany the source records and event. Documents are unverified context. PDF and spreadsheet uploads remain downloadable for manual inspection.

## Native development

Use macOS or Linux, Python 3.12, uv, Node 22.22+ and Ollama. Start Ollama in the background or run `ollama serve` in a separate terminal. Set up the worker once.

```sh
ollama pull qwen2.5:3b
uv venv --python 3.12 server/ai/.venv
uv pip sync --python server/ai/.venv/bin/python server/ai/requirements.txt
server/ai/.venv/bin/python server/ai/download.py
```


Use Node.js 22.22 or a newer LTS release with built-in node:sqlite. Node 22 can print an experimental SQLite warning.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173 and choose **Sign up**. The development command starts both Vite and the API. For the optimized build, use the following commands and open http://127.0.0.1:3000.

```sh
npm run build
npm start
```

## Try the review workflow

1. Open **Trade matching** and search for `TRD-1024` or `CN-229086`.
2. Open the result. The internal price is ₹251 and the broker price is ₹250 for 1,000 units.
3. Choose **Review exception**. Inspect the linked event and sample documents. Use **Start investigation** to keep the case active. To test resolution, enter a note and select **Resolve case**.
4. Check **Audit trail** from the navigation menu. Closing a review changes the active count. It preserves the source records, the detected discrepancy and the original match rate. Use the Resolved filter in **Exceptions** to reopen cases.

## Import data

**Documents** provides downloadable internal and broker templates. Upload a UTF-8 CSV for one feed at a time. Use all template columns. IDs must be unique within a feed. Execution references must also be unique when populated. A broker row can have a blank reference. Enter execution timestamps in IST such as `2026-11-04T09:22:09+05:30`, dates as YYYY-MM-DD, BUY or SELL for side, a positive integer for quantity and an INR price with at most two decimal places.

Imports append records. Identical rows are skipped. A conflicting ID, duplicate reference or invalid row rolls back the batch. The limit is 10,000 rows per CSV, five files per request, 20 MB per file and 100 MB per account. **New trade** adds a single internal record. All feed changes rerun matching. Only structured trade CSVs affect matching. Supported text and email evidence can be retrieved for investigation as described above.

## Engine and tests

The server loads two trade feeds under `server/starter/inputs`. It pairs unique execution references first. When a broker reference is blank, the fallback requires a unique candidate in both directions for the same broker, symbol and IST trade date within 10 seconds. The engine compares broker, symbol, side, quantity, normalized INR price and settlement date exactly. It attaches investigation events after pairing. Review state follows the exact pair and its contents.

Run `npm test` to check all 1,000 cases against the evaluation-only key, fallback ambiguity, account boundaries, file imports, session persistence and review conflicts. The starter set contains 720 matches, 200 field mismatches, 40 missing broker confirmations and 40 missing internal bookings. These are results on synthetic data.

Run the Python evaluation after setting up the worker.

```sh
server/ai/.venv/bin/python server/ai/evaluate.py --live
```

This evaluates retrieval and field-based cause checks on all 280 exceptions and exercises Ollama on five representative cases and an amendment question. Omit `--live` to skip model calls. The answer key is excluded from the Docker image.

## Storage and hosting

The database defaults to `~/.tradeveriqo/workspace.sqlite`. Set `TRADEVERIQO_DATA` to change the directory. Keep it outside the served assets and retain it between restarts. The server uses salted scrypt password hashes, seven-day HTTP-only sessions and rate-limited login attempts. Accounts are local, with no email verification or password recovery.

The default host is 127.0.0.1. HOST and PORT override the listener. Run the built frontend and API on the same Node server. GitHub Pages alone cannot run this backend. For a hosted instance, use durable storage and HTTPS, set SECURE_COOKIES=true, and review access, backup and data-handling requirements before loading sensitive records.
