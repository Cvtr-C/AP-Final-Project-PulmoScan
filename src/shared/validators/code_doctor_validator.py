import re
from src.modules.doctors.constants import MAX_DOCTOR_AGE, MIN_DOCTOR_AGE


def sanitize_and_validate_doctor_credential(
    value: str,
    doctor_order: int | None = None,
    hiring_age: int | None = None,
) -> str:

    if not isinstance(value, str):
        raise ValueError(
            "A credencial deve ser enviada como texto (str) para preservar zeros à esquerda."
        )

    digits = re.sub(r"\D", "", value)

    if len(digits) != 7:
        raise ValueError(
            "A credencial médica deve conter exatamente 7 dígitos numéricos (padrão 00.000-00)."
        )

    prefix = int(digits[0:2])
    order_block = int(digits[2:4])
    quotient_digit = int(digits[4])
    age_block = int(digits[5:7])

    base_value = prefix + 11
    expected_quotient = base_value // 20
    if quotient_digit != expected_quotient:
        raise ValueError(
            f"Credencial inválida: o dígito da divisão inteira deveria ser {expected_quotient}."
        )

    if not (MIN_DOCTOR_AGE <= age_block <= MAX_DOCTOR_AGE):
        raise ValueError(
            f"Credencial inválida: o bloco de idade ({age_block:02d}) deve estar entre "
            f"{MIN_DOCTOR_AGE} e {MAX_DOCTOR_AGE}."
        )

    if doctor_order is not None:
        if doctor_order < 1:
            raise ValueError("A ordem do médico (N) deve ser um inteiro >= 1.")

        expected_order_block = abs(base_value - doctor_order) % 100

        if order_block != expected_order_block:
            raise ValueError(
                f"Credencial incompatível com o {doctor_order}º médico: "
                f"bloco esperado {expected_order_block:02d}, recebido {order_block:02d}."
            )

    if hiring_age is not None and age_block != hiring_age:
        raise ValueError(
            f"Credencial incompatível com a idade de contratação informada "
            f"(esperado {hiring_age:02d}, recebido {age_block:02d})."
        )

    return digits
