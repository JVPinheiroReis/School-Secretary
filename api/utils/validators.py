import re

from django.core.exceptions import ValidationError


def is_valid_cpf(value: str) -> bool:
    if not isinstance(value, str):
        return False

    digits = re.sub(r"\D", "", value)
    if len(digits) != 11 or len(set(digits)) == 1:
        return False

    # First check digit
    first_sum = sum(int(digits[i]) * (10 - i) for i in range(9))
    first_digit = (first_sum * 10) % 11
    if first_digit == 10:
        first_digit = 0
    if int(digits[9]) != first_digit:
        return False

    # Second check digit
    second_sum = sum(int(digits[i]) * (11 - i) for i in range(10))
    second_digit = (second_sum * 10) % 11
    if second_digit == 10:
        second_digit = 0
    return int(digits[10]) == second_digit


def cpf_validator(value):
    if not is_valid_cpf(value):
        raise ValidationError(
            ("%(value)s is not valid"),
            params={"value": value},
        )


def cep_validator(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{8}", value):
        raise ValidationError(
            ("%(value)s is not valid"),
            params={"value": value},
        )


def phone_validator(value):
    if not isinstance(value, str) or not re.fullmatch(r"\(\d{2}\) 9\d{4}-\d{4}", value):
        raise ValidationError(
            ("%(value)s is not valid"),
            params={"value": value},
        )
