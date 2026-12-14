from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class ServiceHealth(BaseModel):
    database: Literal["configured", "error"]
    ai_gemini: Literal["configured", "unconfigured"]


class HealthResponse(BaseModel):
    status: str
    auth_mode: Literal["disabled_direct_workspace"]
    storage_mode: Literal["disabled_direct_extraction"]
    services: ServiceHealth


class OrgCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class OrgUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class ReviewerAdd(BaseModel):
    display_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    role: Literal["admin", "reviewer", "member"] = "reviewer"


class ReviewerRoleUpdate(BaseModel):
    role: Literal["admin", "reviewer", "member"]


class AdminOrgLimitsUpdate(BaseModel):
    plan_tier: Optional[Literal["starter", "growth", "enterprise"]] = None
    max_monthly_ai_calls: Optional[int] = Field(default=None, ge=0)
    max_file_size_bytes: Optional[int] = Field(default=None, gt=0)
    is_active: Optional[bool] = None
