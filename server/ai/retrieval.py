"""Semantic search over synthetic precedents and ephemeral, case-scoped evidence."""

from email import policy
from email.parser import Parser
from pathlib import Path
from uuid import uuid4

import chromadb
import torch
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).parent
LABELS = {"price_inr": "price (INR)", "settlement_date": "settlement date"}


def description(record):
    return (
        f"{record['broker']} | {record['instrument']} ({record['symbol']}) | "
        f"{record['side']} {record['quantity']} at INR {record['price_inr']} | "
        f"executed {record['executed_at']} | settles {record['settlement_date']}"
    )


def narrative(case):
    event = case.get("evidence") or {}
    return f"{case['issue']}. {event.get('text', '')} {description(case['internal'] or case['broker'])}"


def file_text(doc):
    text = doc["text"]
    if doc["name"].lower().endswith(".eml"):
        try:
            mail = Parser(policy=policy.default).parsestr(text)
            part = mail.get_body(preferencelist=("plain",))
            text = part.get_content() if part else ""
        except (ValueError, LookupError, KeyError, TypeError):
            return ""
    return " ".join(text.split())


def sources(case, documents):
    for side, field in (("internal", "internal_id"), ("broker", "confirmation_id")):
        record = case.get(side)
        if record:
            yield {
                "id": record[field],
                "kind": side,
                "time": record["executed_at"],
                "text": description(record)
                + " | reference "
                + (record["execution_ref"] or "absent"),
            }
    event = case.get("evidence")
    if event:
        yield {
            "id": event["event_id"],
            "kind": event["source"],
            "time": event["event_time"],
            "text": event["text"],
        }
    for doc in documents:
        text = file_text(doc)
        for i in range(0, min(len(text), 6000), 600):
            yield {
                "id": doc["name"],
                "kind": "document",
                "file": doc["id"],
                "text": text[i : i + 720],
            }


class Search:
    def __init__(self, cases):
        torch.set_num_threads(3)
        self.model = SentenceTransformer(
            str(ROOT / "model"), local_files_only=True, device="cpu"
        )
        self.db = chromadb.EphemeralClient(
            settings=Settings(anonymized_telemetry=False)
        )
        self.cases = {case["key"]: case for case in cases}
        self.index = self.collection()
        stories = [narrative(c) for c in cases]
        self.index.add(
            ids=list(self.cases),
            documents=stories,
            embeddings=self.encode(stories),
            metadatas=[{"issue": c["issue"]} for c in cases],
        )

    def collection(self):
        return self.db.create_collection(
            "tv_" + uuid4().hex,
            embedding_function=None,
            metadata={"hnsw:space": "cosine"},
        )

    def encode(self, texts):
        return self.model.encode(
            texts, batch_size=32, normalize_embeddings=True, show_progress_bar=False
        )

    def related(self, case):
        result = self.index.query(
            query_embeddings=self.encode([narrative(case)]),
            n_results=4,
            where={"issue": {"$ne": "Matched"}},
        )
        return [
            {"key": key, "id": self.cases[key]["id"], "issue": self.cases[key]["issue"]}
            for key in result["ids"][0]
            if key != case["key"]
        ][:3]

    def counterpart(self, case, candidates):
        if not candidates:
            return None
        target = case["internal"] or case["broker"]
        vectors = self.encode([description(r) for r in [target, *candidates]])
        scores = vectors[1:] @ vectors[0]
        idx = int(scores.argmax())
        other = candidates[idx]
        return {
            "id": other.get("internal_id") or other.get("confirmation_id"),
            "similarity": round(float(scores[idx]), 3),
            "text": description(other),
        }

    def retrieve(self, state):
        case = state["case"]
        docs = list(sources(case, state["documents"]))
        query = (
            case["issue"]
            + ". "
            + (
                state["question"]
                or "What caused this discrepancy? Find the original execution, amendment, or missing record."
            )
        )
        # The collection exists only for this request. No user evidence is in the shared index.
        store = self.collection()
        try:
            vectors = self.encode([query] + [d["text"] for d in docs])
            store.add(
                ids=[str(i) for i in range(len(docs))],
                documents=[d["text"] for d in docs],
                embeddings=vectors[1:],
            )
            results = store.query(query_embeddings=vectors[:1], n_results=len(docs))
            ranked = [docs[int(i)] for i in results["ids"][0]]
            # Keep both trade records and the exact event even if a document ranks higher.
            anchors = [d for d in ranked if d["kind"] != "document"]
            excerpts = [d for d in ranked if d["kind"] == "document"][:3]
            refs = [{**d, "ref": f"S{i}"} for i, d in enumerate(anchors + excerpts, 1)]
            return {
                "refs": refs,
                "related": self.related(case),
                "candidate": self.counterpart(case, state["candidates"]),
            }
        finally:
            self.db.delete_collection(store.name)
