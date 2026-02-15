"""
Sheetsense - Pydantic v2 Schemas
Request/Response models with comprehensive validation.
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional


# ──────────────────────────── AUTH ────────────────────────────


class UserRegister(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserInfo(BaseModel):
    email: str
    name: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserInfo


# ──────────────────────────── REPORTS ────────────────────────────


class SchemaColumn(BaseModel):
    name: str
    dtype: str
    non_null_count: int
    sample_values: list[str]


class SchemaInfo(BaseModel):
    columns: list[SchemaColumn]
    row_count: int
    col_count: int
    preview_rows: list[dict]
    numeric_columns: list[str]
    categorical_columns: list[str]


class ReportResponse(BaseModel):
    report_id: str
    status: str
    filename: str
    ai_summary: str
    schema: dict
    row_count: int
    col_count: int
    generated_code: Optional[str] = None


class ReportListItem(BaseModel):
    id: str
    original_filename: str
    status: str
    created_at: str
    row_count: int
    col_count: int
    ai_summary: Optional[str] = None


class ErrorResponse(BaseModel):
    detail: str
