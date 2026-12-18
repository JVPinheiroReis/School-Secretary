from django.core.exceptions import ValidationError
from django.test import SimpleTestCase

from utils.date import get_current_year, get_day_name, get_today
from utils.validators import (
    cep_validator,
    cpf_validator,
    is_valid_cpf,
    phone_validator,
)


class ValidatorsTest(SimpleTestCase):
    def test_valid_cpfs(self):
        valid_cpfs = [
            "52998224725",
            "529.982.247-25",
            "64382979099",
            "68588002043",
            "35603513080",
            "11144477735",
        ]
        for cpf in valid_cpfs:
            with self.subTest(cpf=cpf):
                self.assertTrue(is_valid_cpf(cpf))
                cpf_validator(cpf)

    def test_invalid_cpfs(self):
        invalid_cpfs = [
            "",
            "123",
            "11111111111",
            "00000000000",
            "999.999.999-99",
            "52998224726",  # wrong second check digit
            "52998224715",  # wrong first check digit
            "529982247250",  # too long
            "abcdefghijk",
            None,
            12345678901,
        ]
        for cpf in invalid_cpfs:
            with self.subTest(cpf=cpf):
                self.assertFalse(is_valid_cpf(cpf))
                with self.assertRaises(ValidationError):
                    cpf_validator(cpf)

    def test_cep_validator(self):
        for valid in ["71880729", "01001000"]:
            with self.subTest(cep=valid):
                cep_validator(valid)

        for invalid in ["", "7188072", "718807290", "71880-729", "abcdefgh", None]:
            with self.subTest(cep=invalid):
                with self.assertRaises(ValidationError):
                    cep_validator(invalid)

    def test_phone_validator(self):
        for valid in ["(86) 98870-1869", "(11) 91234-5678"]:
            with self.subTest(phone=valid):
                phone_validator(valid)

        for invalid in [
            "",
            "86988701869",
            "(86) 88870-1869",  # missing leading 9
            "(86) 98870-18699",  # extra trailing digit
            "(86) 98870-186",
            None,
        ]:
            with self.subTest(phone=invalid):
                with self.assertRaises(ValidationError):
                    phone_validator(invalid)


class DateUtilsTest(SimpleTestCase):
    def test_get_day_name(self):
        expected = {
            0: "sunday",
            1: "monday",
            2: "tuesday",
            3: "wednesday",
            4: "thursday",
            5: "friday",
            6: "saturday",
            7: "Invalid index",
            -1: "Invalid index",
        }
        for idx, name in expected.items():
            with self.subTest(idx=idx):
                self.assertEqual(get_day_name(idx), name)

    def test_get_current_year_and_today(self):
        today = get_today()
        self.assertEqual(get_current_year(), today.year)


class QrAndPdfUtilsTest(SimpleTestCase):
    def test_qr_svg_supports_payloads_larger_than_134_bytes(self):
        from utils.qrcode_svg import build_qr_matrix, generate_qr_svg_data_uri

        long_payload = (
            "otpauth://totp/School%20Secretary:very.long.institutional.administrator"
            ".account.name@colegioexemplo.edu.br?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP"
            "&issuer=School%20Secretary"
        )
        self.assertGreater(len(long_payload.encode("utf-8")), 134)
        matrix = build_qr_matrix(long_payload)
        self.assertIn(len(matrix), (45, 49, 53))
        uri = generate_qr_svg_data_uri(long_payload)
        self.assertTrue(uri.startswith("data:image/svg+xml;base64,"))

        with self.assertRaises(ValueError):
            build_qr_matrix("x" * 231)

    def test_pdfgen_quotes_and_sanitizes_content_disposition_filename(self):
        from utils.pdfgen import pdfgen

        response = pdfgen(
            "grades.html",
            {"student": {"full_name": "Maria Silva"}, "data": {}},
            'Grades_Maria "Silva"/2026\r\n.pdf',
        )
        self.assertEqual(response.status_code, 200)
        disposition = response["Content-Disposition"]
        self.assertTrue(disposition.startswith('inline; filename="'))
        self.assertTrue(disposition.endswith('"'))
        self.assertNotIn("\r", disposition)
        self.assertNotIn("\n", disposition)
