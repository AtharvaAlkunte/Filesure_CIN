"""Unit and API tests for CIN & LLPIN Checker."""

from __future__ import annotations

import unittest
from datetime import datetime

from fastapi.testclient import TestClient

from app.main import app
from app.validator import validate_batch, validate_identifier


class TestValidator(unittest.TestCase):
    def test_valid_listed_cin(self) -> None:
        result = validate_identifier("L17110MH1973PLC019786", line_number=1)
        self.assertTrue(result.is_valid)
        self.assertEqual(result.entity_type, "CIN")
        self.assertEqual(result.listing_status, "Listed")
        self.assertEqual(result.industry_code, "17110")
        self.assertEqual(result.industry_description, "Manufacture of textiles")
        self.assertEqual(result.state_code, "MH")
        self.assertEqual(result.state_name, "Maharashtra")
        self.assertEqual(result.incorporation_year, 1973)
        self.assertEqual(result.company_type_code, "PLC")
        self.assertEqual(result.company_type_name, "Public Limited Company")
        self.assertEqual(result.registration_number, "019786")
        self.assertEqual(result.errors, [])
        self.assertIn("Not MCA Verified", result.verification_status)

    def test_valid_unlisted_cin_with_lowercase_normalization(self) -> None:
        result = validate_identifier("  u72900ka2020ptc123456  ", line_number=2)
        self.assertTrue(result.is_valid)
        self.assertEqual(result.normalized, "U72900KA2020PTC123456")
        self.assertEqual(result.listing_status, "Unlisted")
        self.assertEqual(result.state_name, "Karnataka")
        self.assertEqual(result.company_type_code, "PTC")
        self.assertEqual(result.incorporation_year, 2020)
        self.assertEqual(result.industry_description, "Computer and related activities")
        self.assertTrue(any("uppercase" in w for w in result.warnings))

    def test_valid_legacy_and_updated_state_codes(self) -> None:
        for code, expected in [
            ("UR", "Uttarakhand"),
            ("UT", "Uttarakhand"),
            ("TG", "Telangana"),
            ("TS", "Telangana"),
            ("OR", "Odisha"),
            ("OD", "Odisha"),
            ("CT", "Chhattisgarh"),
        ]:
            cin = f"U72900{code}2021PTC012345"
            res = validate_identifier(cin, line_number=1)
            self.assertTrue(res.is_valid, f"Expected {cin} to be valid")
            self.assertEqual(res.state_name, expected)

    def test_valid_llpin_non_applicable_fields(self) -> None:
        result = validate_identifier("AAB-1234", line_number=1)
        self.assertTrue(result.is_valid)
        self.assertEqual(result.entity_type, "LLPIN")
        self.assertIsNone(result.listing_status)
        self.assertIsNone(result.state_code)
        self.assertIsNone(result.state_name)
        self.assertIsNone(result.incorporation_year)
        self.assertIsNone(result.industry_code)
        self.assertIsNone(result.industry_description)
        self.assertIsNone(result.company_type_code)
        self.assertIsNone(result.company_type_name)
        self.assertEqual(result.registration_number, "1234")

    def test_invalid_llpin_missing_hyphen(self) -> None:
        result = validate_identifier("AAA1234", line_number=1)
        self.assertFalse(result.is_valid)
        self.assertEqual(result.entity_type, "LLPIN")
        self.assertTrue(any("hyphen" in e.lower() for e in result.errors))

    def test_invalid_llpin_all_zero_serial(self) -> None:
        result = validate_identifier("AAA-0000", line_number=1)
        self.assertFalse(result.is_valid)
        self.assertEqual(result.entity_type, "LLPIN")
        self.assertTrue(any("0000" in e for e in result.errors))

    def test_invalid_cin_multiple_semantic_errors(self) -> None:
        future_year = datetime.now().year + 5
        cin = f"U00000ZZ{future_year}XYZ000000"
        result = validate_identifier(cin, line_number=1)
        self.assertFalse(result.is_valid)
        self.assertEqual(result.entity_type, "CIN")
        self.assertEqual(len(result.errors), 5)
        joined = " ".join(result.errors)
        self.assertIn("00000", joined)
        self.assertIn("ZZ", joined)
        self.assertIn(str(future_year), joined)
        self.assertIn("XYZ", joined)
        self.assertIn("000000", joined)

    def test_invalid_21_char_cin_positional_errors(self) -> None:
        cin = "X72A00DL1800P1C12345Z"
        result = validate_identifier(cin, line_number=1)
        self.assertFalse(result.is_valid)
        self.assertEqual(result.entity_type, "CIN")
        self.assertGreaterEqual(len(result.errors), 4)

    def test_invalid_internal_spaces_and_special_chars(self) -> None:
        res_space = validate_identifier("U72900 KA2020PTC123456", line_number=1)
        self.assertFalse(res_space.is_valid)
        self.assertTrue(any("space" in e.lower() for e in res_space.errors))

        res_char = validate_identifier("AAA_1234", line_number=2)
        self.assertFalse(res_char.is_valid)
        self.assertTrue(any("invalid character" in e.lower() for e in res_char.errors))

    def test_unmapped_nic_division_warns_without_failing(self) -> None:
        # Division 03 exists in NIC-2008, not NIC-2004
        res = validate_identifier("U03110MH2020PTC012345", line_number=1)
        self.assertTrue(res.is_valid)
        self.assertIn("Unmapped", res.industry_description or "")
        self.assertTrue(any("03" in w for w in res.warnings))

    def test_batch_summary_counts(self) -> None:
        batch = validate_batch(
            [
                "L17110MH1973PLC019786",  # Valid Listed CIN
                "U72900KA2020PTC123456",  # Valid Unlisted CIN
                "",  # Blank line skipped
                "AAA-1234",  # Valid LLPIN
                "AAB-5678",  # Valid LLPIN
                "AAA1234",  # Invalid LLPIN
                "INVALID123",  # Invalid Unknown
                "L17110XX1999PLC000001",  # Invalid CIN
            ]
        )
        s = batch.summary
        self.assertEqual(s.total, 7)
        self.assertEqual(s.valid, 4)
        self.assertEqual(s.invalid, 3)
        self.assertEqual(s.companies, 2)
        self.assertEqual(s.llps, 2)
        self.assertEqual(s.listed, 1)
        self.assertEqual(s.unlisted, 1)
        self.assertEqual(batch.verification_mode, "format_only")

    def test_api_endpoints(self) -> None:
        client = TestClient(app)

        health = client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "ok")

        ref = client.get("/api/reference")
        self.assertEqual(ref.status_code, 200)
        self.assertIn("MH", ref.json()["state_codes"])
        self.assertIn("PTC", ref.json()["company_type_codes"])

        empty_resp = client.post("/api/validate", json={"inputs": ["   ", ""]})
        self.assertEqual(empty_resp.status_code, 422)

        resp = client.post(
            "/api/validate",
            json={
                "inputs": [
                    "L85110KA1981PLC013115",
                    "AAA-1234",
                    "BAD-0000",
                ]
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["summary"]["total"], 3)
        self.assertEqual(data["summary"]["valid"], 2)
        self.assertEqual(data["summary"]["invalid"], 1)
        self.assertEqual(data["summary"]["companies"], 1)
        self.assertEqual(data["summary"]["llps"], 1)
        self.assertEqual(data["summary"]["listed"], 1)
        self.assertEqual(data["summary"]["unlisted"], 0)


if __name__ == "__main__":
    unittest.main()
