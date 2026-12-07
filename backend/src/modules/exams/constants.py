from enum import Enum


class CovidResult(str, Enum):
    COVID = "COVID-19"
    NON_COVID = "Não COVID-19"
