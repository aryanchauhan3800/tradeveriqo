"""Fetch only the tokenizer, config and safetensors for the local encoder."""

import subprocess
from hashlib import file_digest
from pathlib import Path

REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
URL = (
    f"https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/{REVISION}/"
)
FILES = [
    "model.safetensors",
    "config.json",
    "config_sentence_transformers.json",
    "modules.json",
    "sentence_bert_config.json",
    "special_tokens_map.json",
    "tokenizer.json",
    "tokenizer_config.json",
    "vocab.txt",
    "1_Pooling/config.json",
]

if __name__ == "__main__":
    for name in FILES:
        dest = Path(__file__).parent / "model" / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        if not dest.exists():
            temp = dest.with_suffix(".part")
            subprocess.run(
                ["curl", "--retry", "3", "-fsSL", URL + name, "-o", str(temp)],
                check=True,
            )
            temp.replace(dest)
    with (Path(__file__).parent / "model/model.safetensors").open("rb") as weights:
        if (
            file_digest(weights, "sha256").hexdigest()
            != "53aa51172d142c89d9012cce15ae4d6cc0ca6895895114379cacb4fab128d9db"
        ):
            raise ValueError(
                "Unexpected encoder weights. Remove model.safetensors and retry."
            )
