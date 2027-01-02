"""Download verified models and execute the existing production worker."""

import hashlib
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import requests


def main():
    account = os.environ["CF_ACCOUNT_ID"]
    namespace = os.environ["CF_MODELS_KV_ID"]
    key = os.environ["MODEL_KEY"]
    expected = os.environ["MODEL_RELEASE_SHA256"]

    url = (
        f"https://api.cloudflare.com/client/v4/accounts/{account}"
        f"/storage/kv/namespaces/{namespace}/values/{key}"
    )

    response = requests.get(
        url,
        headers={
            "Authorization": "Bearer " + os.environ["CF_API_TOKEN"]
        },
        timeout=60,
    )

    response.raise_for_status()

    if hashlib.sha256(response.content).hexdigest() != expected:
        raise RuntimeError("Model release checksum mismatch.")

    with tempfile.TemporaryDirectory() as directory:
        release = Path(directory) / "models.tar.gz"
        release.write_bytes(response.content)

        result = subprocess.run(
            [
                sys.executable,
                "-m",
                "electricity_predictor.worker.production_worker",
            ],
            env={
                **os.environ,
                "MODEL_RELEASE_URL": release.as_uri(),
            },
            capture_output=True,
            text=True,
        )

        if result.returncode != 0:
            raise RuntimeError("Production worker failed.")

    print("MODEL_RELEASE_INTEGRITY=PASS")
    print("PRODUCTION_WORKER=PASS")


if __name__ == "__main__":
    main()
