from typing import TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship
from src.shared.models import BaseEntity
from src.modules.doctors.constants import (
    MIN_DOCTOR_AGE,
    MAX_DOCTOR_AGE,
    CREDENTIAL_LENGTH,
    DoctorTitle,
)

if TYPE_CHECKING:
    from src.modules.patients.models import Patient
    from src.modules.exams.models import Exam


class DoctorsBase(SQLModel):
    name: str = Field(min_length=2, max_length=100)
    age: int = Field(ge=MIN_DOCTOR_AGE, le=MAX_DOCTOR_AGE)
    title: DoctorTitle
    specialization: str = Field(min_length=2, max_length=200)
    presentation: str | None = Field(default=None, max_length=1500)


class Doctor(BaseEntity, DoctorsBase, table=True):
    __tablename__ = "doctors"

    credential: str = Field(
        min_length=CREDENTIAL_LENGTH,
        max_length=CREDENTIAL_LENGTH,
        unique=True,
        index=True,
        description="Credencial médica gerada automaticamente",
    )

    photo_path: str | None = Field(default=None, max_length=255)

    patients: list["Patient"] = Relationship(back_populates="doctor")
    exams: list["Exam"] = Relationship(back_populates="doctor")

    @property
    def patients_count(self) -> int:
        return len([p for p in self.patients if p.deleted_at is None])
