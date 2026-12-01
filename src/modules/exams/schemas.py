from datetime import datetime
from uuid import UUID
from sqlmodel import Field, SQLModel

from src.shared.schemas import DoctorSummary, PatientSummary
from .constants import CovidResult
from .models import ExamsBase


class ExamPredictResponse(SQLModel):
    result: CovidResult
    confidence: float


class ExamUpdate(SQLModel):
    observations: str | None = Field(default=None, max_length=1000)


class ExamResponse(ExamsBase):
    id: UUID
    patient_id: UUID
    doctor_id: UUID
    image_path: str
    result: CovidResult
    confidence: float
    patient: PatientSummary | None = None
    doctor: DoctorSummary | None = None
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None = None
