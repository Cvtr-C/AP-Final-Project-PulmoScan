from typing import TYPE_CHECKING, Optional
from uuid import UUID
from sqlmodel import SQLModel, Field, Relationship

from src.shared.models import BaseEntity
from src.modules.exams.constants import CovidResult

if TYPE_CHECKING:
    from src.modules.patients.models import Patient
    from src.modules.doctors.models import Doctor


class ExamsBase(SQLModel):
    observations: str | None = Field(default=None, max_length=1000)


class Exam(ExamsBase, BaseEntity, table=True):
    __tablename__ = "exams"

    img_path: str = Field(max_length=500, unique=True)
    result: CovidResult = Field(index=True)
    confidence: float = Field(ge=0.0, le=1.0)

    patient_id: UUID = Field(foreign_key="patients.id", index=True)
    doctor_id: UUID = Field(foreign_key="doctors.id", index=True)

    patient: Optional["Patient"] = Relationship(back_populates="exams")
    doctor: Optional["Doctor"] = Relationship(back_populates="exams")
