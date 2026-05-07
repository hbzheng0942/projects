from __future__ import annotations

from pydantic import BaseModel, Field


ProviderId = str


class ApiError(BaseModel):
  code: str
  message: str
  retryable: bool = False


class PasswordLoginRequest(BaseModel):
  username: str = Field(min_length=1)
  password: str = Field(min_length=1)

class GarminTokenLoginRequest(BaseModel):
  accessToken: str = Field(min_length=1)
  refreshToken: str | None = None


class StravaExchangeRequest(BaseModel):
  code: str = Field(min_length=1)


class ProviderActivitySummary(BaseModel):
  id: str
  title: str
  startTime: str
  distanceM: float
  durationS: float
  type: str


class ActivitiesResponse(BaseModel):
  items: list[ProviderActivitySummary]
  nextCursor: str | None = None


class ProviderSession(BaseModel):
  provider: str
  region: str | None = None
  payload: dict
