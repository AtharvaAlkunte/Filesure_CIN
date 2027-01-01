
"""FastAPI application entrypoint for the CIN & LLPIN Checker."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .mappings import (
    COMPANY_TYPE_CODES,
    LISTING_STATUS_CODES,
    NIC_2004_DIVISIONS,
    STATE_CODES,
)
from .schemas import ReferenceDataResponse, ValidateRequest, ValidateResponse
from .validator import (
    MIN_INCORPORATION_YEAR,
    get_current_year,
    validate_batch,
)

app = FastAPI(
    title="CIN & LLPIN Checker API",
    description=(
        "Offline regex and mapping-based format validator and decoder for "
        "Indian Corporate Identification Numbers (CIN) and Limited Liability "
        "Partnership Identification Numbers (LLPIN). Does not connect to MCA."
    ),
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        # Vercel production and deployment domains
        "https://filesure-cin-q4yv.vercel.app",
        "https://filesure-cin-q4yv-git-main-atharva-alkunte-s-projects.vercel.app",
        "https://filesure-cin-q4yv-ehuiy6fhw-atharva-alkunte-s-projects.vercel.app",
    ],
    allow_origin_regex=r"^https://filesure-cin-q4yv(-[a-z0-9-]+)?\.vercel\.app$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "CIN & LLPIN Checker API",
        "verification_mode": "format_only",
        "health": "/api/health",
    }


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "verification_mode": "format_only",
    }


@app.get("/api/reference", response_model=ReferenceDataResponse)
def get_reference_data() -> ReferenceDataResponse:
    return ReferenceDataResponse(
        cin_regex=r"^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$",
        llpin_regex=r"^[A-Z]{3}-\d{4}$",
        min_incorporation_year=MIN_INCORPORATION_YEAR,
        max_incorporation_year=get_current_year(),
        listing_status_codes=LISTING_STATUS_CODES,
        state_codes=STATE_CODES,
        company_type_codes=COMPANY_TYPE_CODES,
        nic_2004_divisions=NIC_2004_DIVISIONS,
    )


@app.post("/api/validate", response_model=ValidateResponse)
def validate_identifiers(payload: ValidateRequest) -> ValidateResponse:
    non_empty = [
        line for line in payload.inputs
        if line and line.strip()
    ]

    if not non_empty:
        raise HTTPException(
            status_code=422,
            detail="Please provide at least one non-empty CIN or LLPIN.",
        )

    return validate_batch(payload.inputs)
