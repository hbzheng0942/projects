from __future__ import annotations

from .coros import CorosProvider
from .garmin import GarminProvider
from .igpsport import IGPSportProvider


def get_adapter(provider: str):
  if provider == "garmin_cn":
    return GarminProvider(is_cn=True)
  if provider == "garmin_global":
    return GarminProvider(is_cn=False)
  if provider == "igpsport":
    return IGPSportProvider()
  if provider == "coros":
    return CorosProvider()
  raise ValueError(f"Unsupported provider: {provider}")
