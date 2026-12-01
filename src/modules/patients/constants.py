from enum import Enum


class PatientSex(str, Enum):
    MALE = "Masculino"
    FEMALE = "Feminino"
    OTHER = "Outro"
