import re


def sanitize_and_validate_cpf(valor: str) -> str:
    if not isinstance(valor, str):
        raise ValueError(
            "O CPF deve ser enviado como texto (str) para preservar zeros à esquerda."
        )

    cpf = re.sub(r"\D", "", valor)

    if len(cpf) != 11:
        raise ValueError("O CPF deve conter exatamente 11 dígitos numéricos.")

    if len(set(cpf)) == 1:
        raise ValueError("CPF inválido: todos os dígitos são iguais.")

    sum_1 = sum(int(cpf[i]) * (10 - i) for i in range(9))
    rest_1 = sum_1 % 11
    digit_1 = 0 if rest_1 < 2 else 11 - rest_1

    sum_2 = sum(int(cpf[i]) * (11 - i) for i in range(10))
    rest_2 = sum_2 % 11
    digit_2 = 0 if rest_2 < 2 else 11 - rest_2

    if cpf[-2:] != f"{digit_1}{digit_2}":
        raise ValueError("CPF inválido: dígitos verificadores não conferem.")

    return cpf
