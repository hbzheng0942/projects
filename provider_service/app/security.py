from __future__ import annotations

import base64
import json
from cryptography.fernet import Fernet

from .config import settings


def _build_fernet_key(raw_key: str) -> bytes:
  key = raw_key.strip()
  # Accept 64-char hex key and convert to Fernet-compatible base64 key.
  if len(key) == 64 and all(c in "0123456789abcdefABCDEF" for c in key):
    return base64.urlsafe_b64encode(bytes.fromhex(key))
  return key.encode("utf-8")


fernet = Fernet(_build_fernet_key(settings.provider_accounts_encryption_key))


def encrypt_payload(payload: dict) -> str:
  raw = json.dumps(payload, ensure_ascii=True, separators=(",", ":")).encode("utf-8")
  return fernet.encrypt(raw).decode("utf-8")


def decrypt_payload(cipher_text: str) -> dict:
  raw = fernet.decrypt(cipher_text.encode("utf-8"))
  return json.loads(raw.decode("utf-8"))
