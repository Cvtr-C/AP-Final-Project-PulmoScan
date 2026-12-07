from sqlmodel import SQLModel, Field
from uuid import UUID
from datetime import datetime, date
from pydantic import field_validator, field_serializer

from .models import PatientsBase
from .constants import PatientSex
from src.shared.validators.cpf_validator import sanitize_and_validate_cpf
from src.shared.schemas import DoctorSummary, ExamSummary


class PatientCreate(PatientsBase):
    doctor_id: UUID


class PatientUpdate(SQLModel):
    name: str | None = None
    birth_date: date | None = None
    sex: PatientSex | None = None
    age: int | None = None
    cpf: str | None = None
    history: str | None = None
    doctor_id: UUID | None = None

    @field_validator("cpf", mode="before")
    @classmethod
    def check_cpf(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return sanitize_and_validate_cpf(value)


class PatientResponse(PatientsBase):
    id: UUID
    photo_path: str | None = None
    exams_count: int = 0
    doctor: DoctorSummary | None = None
    last_exam: ExamSummary | None = None
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None
    doctor_id: UUID

    @field_serializer("cpf")
    def format_cpf(self, cpf: str) -> str:
        return f"{cpf[:3]}.{cpf[3:6]}.{cpf[6:9]}-{cpf[9:]}"


class PatientDetailResponse(PatientResponse):
    exams: list[ExamSummary] = []

    @field_validator("exams", mode="before")
    @classmethod
    def only_active_exams_newest_first(cls, v):
        active = [e for e in (v or []) if getattr(e, "deleted_at", None) is None]
        return sorted(active, key=lambda e: e.created_at, reverse=True)
