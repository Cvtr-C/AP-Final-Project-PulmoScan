import re
from datetime import date, datetime
from uuid import UUID

from pydantic import field_serializer
from sqlmodel import SQLModel

from src.modules.doctors.constants import DoctorTitle
from src.modules.exams.constants import CovidResult
from src.modules.patients.constants import PatientSex


class DoctorSummary(SQLModel):
    id: UUID
    name: str
    title: DoctorTitle
    age: int
    specialization: str
    presentation: str | None = None
    credential: str
    photo_path: str | None = None

    @field_serializer("credential")
    def mask_credential(self, credential: str) -> str:
        digits = re.sub(r"\D", "", credential)
        if len(digits) == 7:
            return f"{digits[0:2]}.{digits[2:5]}-{digits[5:7]}"
        return credential


class PatientSummary(SQLModel):
    id: UUID
    name: str
    cpf: str
    birth_date: date
    sex: PatientSex
    photo_path: str | None = None
    exams_count: int = 0

    @field_serializer("cpf")
    def mask_cpf(self, cpf: str) -> str:
        digits = re.sub(r"\D", "", cpf)
        if len(digits) == 11:
            return f"{digits[:3]}.{digits[3:6]}.{digits[6:9]}-{digits[9:]}"
        return cpf


class ExamSummary(SQLModel):
    id: UUID
    img_path: str
    result: CovidResult
    confidence: float
    observations: str | None = None
    created_at: datetime
    doctor: DoctorSummary | None = None
