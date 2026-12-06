from .models import DoctorsBase
from .constants import DoctorTitle
from src.shared.generators.code_doctor_generator import format_doctor_credential
from src.shared.schemas import PatientSummary

from sqlmodel import SQLModel, Field
from uuid import UUID
from datetime import datetime
from pydantic import field_serializer, field_validator


class DoctorCreate(DoctorsBase):
    pass


class DoctorUpdate(SQLModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    age: int | None = Field(default=None, ge=21, le=99)
    title: DoctorTitle | None = None
    specialization: str | None = Field(default=None, min_length=2, max_length=200)
    presentation: str | None = Field(default=None, max_length=1500)


class DoctorResponse(DoctorsBase):
    id: UUID
    credential: str
    photo_path: str | None = None
    patients_count: int = 0
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None

    @field_serializer("credential")
    def mask_credential(self, credential: str) -> str:
        return format_doctor_credential(credential)


class DoctorDetailResponse(DoctorResponse):
    patients: list[PatientSummary] = []

    @field_validator("patients", mode="before")
    @classmethod
    def only_active_patients(cls, v):
        return [p for p in (v or []) if getattr(p, "deleted_at", None) is None]
