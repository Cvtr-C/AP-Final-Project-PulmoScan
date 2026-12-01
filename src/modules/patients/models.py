from typing import TYPE_CHECKING, Optional
from pydantic import field_validator
from sqlmodel import SQLModel, Field, Relationship
from uuid import UUID
from datetime import date

from src.shared.validators.cpf_validator import sanitize_and_validate_cpf
from src.shared.models import BaseEntity
from src.modules.patients.constants import PatientSex

if TYPE_CHECKING:
    from src.modules.exams.models import Exam
    from src.modules.doctors.models import Doctor


class PatientsBase(SQLModel):
    name: str = Field(min_length=2, max_length=100)
    birth_date: date
    sex: PatientSex
    age: int = Field(ge=0, le=100)
    cpf: str = Field(
        min_length=11, max_length=11, unique=True, description="CPF do paciente"
    )
    history: str | None = Field(default=None, max_length=1000)

    @field_validator("cpf", mode="before")
    @classmethod
    def check_cpf(cls, value: str) -> str:
        return sanitize_and_validate_cpf(value)


class Patient(BaseEntity, PatientsBase, table=True):
    __tablename__ = "patients"

    doctor_id: UUID = Field(foreign_key="doctors.id", index=True)

    photo_path: str | None = Field(default=None, max_length=255)

    doctor: Optional["Doctor"] = Relationship(back_populates="patients")
    exams: list["Exam"] = Relationship(back_populates="patient")

    @property
    def exams_count(self) -> int:
        return len([e for e in self.exams if e.deleted_at is None])

    @property
    def last_exam(self):
        active_exams = [e for e in self.exams if e.deleted_at is None]
        if not active_exams:
            return None
        return max(active_exams, key=lambda e: e.created_at)
