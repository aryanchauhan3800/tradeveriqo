"""Private FastAPI worker. The parent sends only synthetic seed cases at startup."""

import json
import sys
from threading import Lock

import httpx
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from retrieval import Search
from workflow import MODEL, URL, workflow


class Investigation(BaseModel):
    case: dict
    question: str = Field(max_length=500)
    candidates: list[dict]
    documents: list[dict]


def create_app(search):
    graph = workflow(search)
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    lock = Lock()

    @app.get("/health")
    def health():
        try:
            response = httpx.post(
                URL + "/api/show", json={"model": MODEL}, timeout=5, trust_env=False
            )
            ready = response.is_success
        except httpx.HTTPError:
            ready = False
        return {"ready": ready, "model": MODEL, "indexed": len(search.cases)}

    @app.post("/investigate")
    def investigate(request: Investigation):
        if not lock.acquire(blocking=False):
            raise HTTPException(
                429, "Another case is being analyzed. Try again shortly."
            )
        try:
            result = graph.invoke(request.model_dump())
            return result["report"]
        except httpx.HTTPError:
            raise HTTPException(
                503, "Ollama is unavailable. Check that the local model is running."
            )
        except (ValueError, KeyError):
            raise HTTPException(
                502,
                "The model produced an incomplete report. Run the investigation again.",
            )
        finally:
            lock.release()

    return app


if __name__ == "__main__":
    seeds = json.load(sys.stdin)
    uvicorn.run(
        create_app(Search(seeds)),
        uds=sys.argv[1],
        access_log=False,
        log_level="warning",
    )
