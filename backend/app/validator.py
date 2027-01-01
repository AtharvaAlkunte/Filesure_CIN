"""Pure Python regex and mapping-based CIN & LLPIN validator and decoder."""

from __future__ import annotations

import re
from datetime import datetime

from .mappings import (
    COMPANY_TYPE_CODES,
    LISTING_STATUS_CODES,
    NIC_2004_DIVISIONS,
    STATE_CODES,
)
from .schemas import ValidateResponse, ValidationResult, ValidationSummary

CIN_PATTERN = re.compile(
    r"^(?P<listing>[LU])"
    r"(?P<industry>\d{5})"
    r"(?P<state>[A-Z]{2})"
    r"(?P<year>\d{4})"
    r"(?P<company_type>[A-Z]{3})"
    r"(?P<reg_no>\d{6})$"
)

LLPIN_PATTERN = re.compile(r"^(?P<prefix>[A-Z]{3})-(?P<serial>\d{4})$")
LLPIN_NO_HYPHEN_PATTERN = re.compile(r"^[A-Z]{3}\d{4}$")
ALLOWED_CHARS_PATTERN = re.compile(r"^[A-Z0-9-]+$")

CIN_LENGTH = 21
LLPIN_LENGTH = 8
MIN_INCORPORATION_YEAR = 1850

VERIFICATION_DISCLAIMER = (
    "Format validation only: results verify identifier syntax, dates, and "
    "predefined MCA code mappings locally using regex. This does NOT verify "
    "actual company/LLP existence, active status, or legal name with the "
    "Ministry of Corporate Affairs (MCA21)."
)


def get_current_year() -> int:
    return datetime.now().year


def _diagnose_21_char_cin(value: str, max_year: int) -> list[str]:
    """Return pinpoint positional errors for a 21-character string."""
    errors: list[str] = []

    listing = value[0]
    industry = value[1:6]
    state = value[6:8]
    year_str = value[8:12]
    company_type = value[12:15]
    reg_no = value[15:21]

    if listing not in LISTING_STATUS_CODES:
        errors.append(
            f"Position 1 (listing status) must be 'L' or 'U', got '{listing}'."
        )

    if not re.fullmatch(r"\d{5}", industry):
        errors.append(
            f"Positions 2–6 (industry code) must be 5 digits, got '{industry}'."
        )
    elif industry == "00000":
        errors.append(
            "Positions 2–6 (industry code) cannot be '00000'."
        )

    if not re.fullmatch(r"[A-Z]{2}", state):
        errors.append(
            f"Positions 7–8 (state code) must be 2 letters (A–Z), got '{state}'."
        )
    elif state not in STATE_CODES:
        errors.append(
            f"Unknown MCA state/UT code '{state}' at positions 7–8."
        )

    if not re.fullmatch(r"\d{4}", year_str):
        errors.append(
            f"Positions 9–12 (incorporation year) must be 4 digits, got '{year_str}'."
        )
    else:
        year = int(year_str)
        if year < MIN_INCORPORATION_YEAR or year > max_year:
            errors.append(
                f"Incorporation year '{year}' at positions 9–12 is out of valid range "
                f"({MIN_INCORPORATION_YEAR}–{max_year})."
            )

    if not re.fullmatch(r"[A-Z]{3}", company_type):
        errors.append(
            f"Positions 13–15 (company type) must be 3 letters (A–Z), got '{company_type}'."
        )
    elif company_type not in COMPANY_TYPE_CODES:
        errors.append(
            f"Unknown company type code '{company_type}' at positions 13–15. "
            f"Expected one of: {', '.join(sorted(COMPANY_TYPE_CODES))}."
        )

    if not re.fullmatch(r"\d{6}", reg_no):
        errors.append(
            f"Positions 16–21 (registration number) must be 6 digits, got '{reg_no}'."
        )
    elif reg_no == "000000":
        errors.append(
            "Positions 16–21 (registration number) cannot be '000000'."
        )

    if not errors:
        errors.append("Invalid CIN format.")
    return errors


def _diagnose_llpin_candidate(value: str) -> list[str]:
    """Return pinpoint errors for a string shaped like an LLPIN."""
    errors: list[str] = []

    if LLPIN_NO_HYPHEN_PATTERN.fullmatch(value):
        return [
            f"Missing hyphen in LLPIN '{value}'. Expected format AAA-1234 "
            f"(e.g., '{value[:3]}-{value[3:]}')."
        ]

    if "-" in value:
        parts = value.split("-")
        if len(parts) != 2:
            return [
                f"Invalid LLPIN format: expected a single hyphen (AAA-1234), found {len(parts) - 1}."
            ]
        prefix, serial = parts
        if not re.fullmatch(r"[A-Z]{3}", prefix):
            errors.append(
                f"LLPIN prefix before hyphen must be 3 letters (A–Z), got '{prefix}'."
            )
        if not re.fullmatch(r"\d{4}", serial):
            errors.append(
                f"LLPIN suffix after hyphen must be 4 digits (0–9), got '{serial}'."
            )
        elif serial == "0000":
            errors.append(
                "LLPIN serial number after hyphen cannot be '0000' (must be 0001–9999)."
            )
        return errors or ["Invalid LLPIN format. Expected AAA-1234."]

    return [
        f"Invalid LLPIN length/format: expected 8 characters (AAA-1234), got {len(value)}."
    ]


def validate_identifier(raw_value: str, line_number: int) -> ValidationResult:
    """Identify, validate, and decode a single CIN or LLPIN string."""
    original = raw_value.strip()
    normalized = original.upper()
    max_year = get_current_year()
    warnings: list[str] = []

    if original != normalized:
        warnings.append("Normalized lowercase input to uppercase for format checking.")

    # Reject internal whitespace explicitly
    if any(ch.isspace() for ch in normalized):
        looks_like_cin = len(normalized.replace(" ", "")) >= 15
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="CIN" if looks_like_cin else "Unknown",
            is_valid=False,
            verification_status="Invalid Format",
            errors=[
                "Contains internal spaces or whitespace. Remove spaces inside the identifier."
            ],
            warnings=warnings,
        )

    # Check disallowed special characters early
    if not ALLOWED_CHARS_PATTERN.fullmatch(normalized):
        bad_chars = sorted(set(re.findall(r"[^A-Z0-9-]", normalized)))
        formatted_chars = ", ".join(repr(ch) for ch in bad_chars)
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="Unknown",
            is_valid=False,
            verification_status="Invalid Format",
            errors=[
                f"Contains invalid character(s): {formatted_chars}. "
                "Only letters (A–Z), digits (0–9), and a hyphen (-) for LLPIN are allowed."
            ],
            warnings=warnings,
        )

    # 1. Exact CIN regex match -> decode and verify mapping/domain rules
    cin_match = CIN_PATTERN.fullmatch(normalized)
    if cin_match:
        listing_code = cin_match.group("listing")
        industry_code = cin_match.group("industry")
        state_code = cin_match.group("state")
        year_str = cin_match.group("year")
        year = int(year_str)
        company_type_code = cin_match.group("company_type")
        reg_no = cin_match.group("reg_no")

        errors: list[str] = []
        if industry_code == "00000":
            errors.append(
                "Positions 2–6 (industry code) cannot be '00000'."
            )
        if state_code not in STATE_CODES:
            errors.append(
                f"Unknown MCA state/UT code '{state_code}' at positions 7–8."
            )
        if year < MIN_INCORPORATION_YEAR or year > max_year:
            errors.append(
                f"Incorporation year '{year}' at positions 9–12 is out of valid range "
                f"({MIN_INCORPORATION_YEAR}–{max_year})."
            )
        if company_type_code not in COMPANY_TYPE_CODES:
            errors.append(
                f"Unknown company type code '{company_type_code}' at positions 13–15. "
                f"Expected one of: {', '.join(sorted(COMPANY_TYPE_CODES))}."
            )
        if reg_no == "000000":
            errors.append(
                "Positions 16–21 (registration number) cannot be '000000'."
            )

        division_code = industry_code[:2]
        industry_desc = NIC_2004_DIVISIONS.get(division_code)
        if industry_desc is None and industry_code != "00000":
            industry_desc = f"Unmapped NIC-2004 division ({division_code})"
            warnings.append(
                f"NIC-2004 division '{division_code}' is not in the standard predefined table; "
                "legacy or revised NIC codes may still be valid on MCA."
            )

        is_valid = len(errors) == 0
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="CIN",
            is_valid=is_valid,
            verification_status=(
                "Valid Format (Not MCA Verified)" if is_valid else "Invalid Format"
            ),
            errors=errors,
            warnings=warnings,
            listing_status=LISTING_STATUS_CODES.get(listing_code),
            industry_code=industry_code,
            industry_description=industry_desc,
            state_code=state_code,
            state_name=STATE_CODES.get(state_code),
            incorporation_year=year,
            company_type_code=company_type_code,
            company_type_name=COMPANY_TYPE_CODES.get(company_type_code),
            registration_number=reg_no,
        )

    # 2. Exact LLPIN regex match -> verify serial number is non-zero
    llpin_match = LLPIN_PATTERN.fullmatch(normalized)
    if llpin_match:
        serial = llpin_match.group("serial")
        errors = []
        if serial == "0000":
            errors.append(
                "LLPIN serial number after hyphen cannot be '0000' (must be 0001–9999)."
            )
        is_valid = len(errors) == 0
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="LLPIN",
            is_valid=is_valid,
            verification_status=(
                "Valid Format (Not MCA Verified)" if is_valid else "Invalid Format"
            ),
            errors=errors,
            warnings=warnings,
            # Company-specific fields are intentionally None (non-applicable) for LLPIN
            listing_status=None,
            industry_code=None,
            industry_description=None,
            state_code=None,
            state_name=None,
            incorporation_year=None,
            company_type_code=None,
            company_type_name=None,
            registration_number=serial,
        )

    # 3. Invalid input -> identify likely kind and report exact positional errors
    if len(normalized) == CIN_LENGTH and "-" not in normalized:
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="CIN",
            is_valid=False,
            verification_status="Invalid Format",
            errors=_diagnose_21_char_cin(normalized, max_year),
            warnings=warnings,
        )

    if LLPIN_NO_HYPHEN_PATTERN.fullmatch(normalized) or (
        "-" in normalized and len(normalized) <= 12
    ):
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="LLPIN",
            is_valid=False,
            verification_status="Invalid Format",
            errors=_diagnose_llpin_candidate(normalized),
            warnings=warnings,
        )

    if len(normalized) >= 15:
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="CIN",
            is_valid=False,
            verification_status="Invalid Format",
            errors=[
                f"Invalid CIN length: expected {CIN_LENGTH} characters, got {len(normalized)}. "
                "Format: [L|U][5 digits][2-letter state][4-digit year][3-letter type][6 digits]."
            ],
            warnings=warnings,
        )

    if 5 <= len(normalized) <= 10:
        return ValidationResult(
            line_number=line_number,
            input=original,
            normalized=normalized,
            entity_type="LLPIN" if normalized[:3].isalpha() else "Unknown",
            is_valid=False,
            verification_status="Invalid Format",
            errors=[
                f"Invalid identifier (length {len(normalized)}). "
                "Expected an 8-character LLPIN (AAA-1234) or a 21-character CIN "
                "(e.g., L17110MH1973PLC019786)."
            ],
            warnings=warnings,
        )

    return ValidationResult(
        line_number=line_number,
        input=original,
        normalized=normalized,
        entity_type="Unknown",
        is_valid=False,
        verification_status="Invalid Format",
        errors=[
            f"Unrecognized identifier format (length {len(normalized)}). "
            "Expected a 21-character CIN (e.g., L17110MH1973PLC019786) or "
            "an 8-character LLPIN (e.g., AAA-1234)."
        ],
        warnings=warnings,
    )


def validate_batch(raw_inputs: list[str]) -> ValidateResponse:
    """Validate a list of CIN/LLPIN lines and compute summary counts."""
    results: list[ValidationResult] = []
    for idx, line in enumerate(raw_inputs, start=1):
        if not line or not line.strip():
            continue
        results.append(validate_identifier(line, line_number=idx))

    total = len(results)
    valid = sum(1 for r in results if r.is_valid)
    invalid = total - valid
    companies = sum(1 for r in results if r.is_valid and r.entity_type == "CIN")
    llps = sum(1 for r in results if r.is_valid and r.entity_type == "LLPIN")
    listed = sum(
        1
        for r in results
        if r.is_valid and r.entity_type == "CIN" and r.listing_status == "Listed"
    )
    unlisted = sum(
        1
        for r in results
        if r.is_valid and r.entity_type == "CIN" and r.listing_status == "Unlisted"
    )

    return ValidateResponse(
        disclaimer=VERIFICATION_DISCLAIMER,
        summary=ValidationSummary(
            total=total,
            valid=valid,
            invalid=invalid,
            companies=companies,
            llps=llps,
            listed=listed,
            unlisted=unlisted,
        ),
        results=results,
    )
