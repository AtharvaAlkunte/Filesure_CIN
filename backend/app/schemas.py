"""Pydantic request and response models for the CIN & LLPIN Checker API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

EntityKind = Literal["CIN", "LLPIN", "Unknown"]


class ValidateRequest(BaseModel):
    inputs: list[str] = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="List of CIN or LLPIN strings (one per line).",
    )


class ValidationResult(BaseModel):
    line_number: int
    input: str
    normalized: str
    entity_type: EntityKind
    is_valid: bool
    verification_status: str
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    # Decoded CIN fields (null / non-applicable for LLPIN or invalid entries)
    listing_status: str | None = None
    industry_code: str | None = None
    industry_description: str | None = None
    state_code: str | None = None
    state_name: str | None = None
    incorporation_year: int | None = None
    company_type_code: str | None = None
    company_type_name: str | None = None
    registration_number: str | None = None


class ValidationSummary(BaseModel):
    total: int
    valid: int
    invalid: int
    companies: int
    llps: int
    listed: int
    unlisted: int


class ValidateResponse(BaseModel):
    verification_mode: Literal["format_only"] = "format_only"
    disclaimer: str
    summary: ValidationSummary
    results: list[ValidationResult]


class ReferenceDataResponse(BaseModel):
    cin_regex: str
    llpin_regex: str
    min_incorporation_year: int
    max_incorporation_year: int
    listing_status_codes: dict[str, str]
    state_codes: dict[str, str]
    company_type_codes: dict[str, str]
    nic_2004_divisions: dict[str, str]
