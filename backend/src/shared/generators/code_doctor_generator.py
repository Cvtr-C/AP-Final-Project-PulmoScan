import re
import secrets
from src.modules.doctors.constants import MAX_DOCTOR_AGE, MIN_DOCTOR_AGE


def gerated_doctor_credential(
    doctor_order: int,
    hiring_age: int,
    prefix: int | None = None,
) -> str:

    if doctor_order < 1:
        raise ValueError("A ordem de entrada do médico (N) deve ser um inteiro >= 1.")

    if not (MIN_DOCTOR_AGE <= hiring_age <= MAX_DOCTOR_AGE):
        raise ValueError(
            f"A idade de contratação do médico deve estar entre {MIN_DOCTOR_AGE} e {MAX_DOCTOR_AGE} anos."
        )

    if prefix is None:
        prefix = secrets.randbelow(100)
    elif not (0 <= prefix <= 99):
        raise ValueError("O prefixo aleatório (AA) deve estar entre 0 e 99.")

    base_value = prefix + 11
    order_block = abs(base_value - doctor_order) % 100
    quotient_digit = base_value // 20

    return f"{prefix:02d}{order_block:02d}{quotient_digit}{hiring_age:02d}"


def format_doctor_credential(credential: str) -> str:
    digits = re.sub(r"\D", "", credential)
    if len(digits) != 7:
        raise ValueError(
            "A credencial deve conter exatamente 7 dígitos para ser formatada."
        )

    return f"{digits[0:2]}.{digits[2:5]}-{digits[5:7]}"
