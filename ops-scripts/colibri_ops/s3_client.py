"""Subida de reportes a Amazon S3."""

from __future__ import annotations

from pathlib import Path
from typing import Any


def upload_report(local_path: Path, bucket: str, key: str, *, client: Any = None) -> str:
    """Sube un reporte a S3 con cifrado del lado del servidor y devuelve su URI."""
    if client is None:
        import boto3

        client = boto3.client("s3")

    client.upload_file(
        str(local_path),
        bucket,
        key,
        ExtraArgs={"ServerSideEncryption": "AES256", "ContentType": "text/csv"},
    )
    return f"s3://{bucket}/{key}"
