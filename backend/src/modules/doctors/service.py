from .schemas import DoctorCreate, DoctorUpdate
from .models import Doctor
from src.shared.generators.code_doctor_generator import (
    gerated_doctor_credential,
)
from src.shared.storage import delete_image, save_image

from sqlmodel import select, Session, func, col
from fastapi import HTTPException, UploadFile
from uuid import UUID


def create(data: DoctorCreate, session: Session) -> Doctor:
    total_doctors = session.exec(select(func.count()).select_from(Doctor)).one()
    next_order = total_doctors + 1

    credential = gerated_doctor_credential(doctor_order=next_order, hiring_age=data.age)

    valid_doctor_data = Doctor.model_validate(data, update={"credential": credential})

    session.add(valid_doctor_data)
    session.commit()
    session.refresh(valid_doctor_data)

    return valid_doctor_data


def read(
    session: Session, offset: int = 0, limit: int = 8, search: str | None = None
) -> list[Doctor]:
    query = select(Doctor).where(Doctor.deleted_at.is_(None))
    if search:
        query = query.where(col(Doctor.name).ilike(f"%{search}%"))

    return list(session.exec(query.offset(offset).limit(limit)).all())


def read_one(session: Session, doctor_id: UUID) -> Doctor:
    exist_doctor = session.get(Doctor, doctor_id)

    if not exist_doctor or exist_doctor.deleted_at is not None:
        raise HTTPException(
            status_code=404, detail="Nenhum médico encontrado com esse ID"
        )

    return exist_doctor


def update(session: Session, doctor_id: UUID, data: DoctorUpdate) -> Doctor:
    exist_doctor = read_one(session, doctor_id)

    doctor = data.model_dump(exclude_unset=True)
    for field in ("name", "age", "title", "specialization"):
        if doctor.get(field) is None:
            doctor.pop(field, None)

    exist_doctor.sqlmodel_update(doctor)

    session.add(exist_doctor)
    session.commit()
    session.refresh(exist_doctor)

    return exist_doctor


def delete(session: Session, doctor_id: UUID):
    exist_doctor = read_one(session, doctor_id)

    exist_doctor.soft_delete()
    session.add(exist_doctor)
    session.commit()


def upload_photo(session: Session, doctor_id: UUID, file: UploadFile) -> Doctor:
    doctor = read_one(session, doctor_id)
    old_photo = doctor.photo_path

    doctor.photo_path = save_image(file, subfolder="doctors")
    session.add(doctor)
    session.commit()
    session.refresh(doctor)

    delete_image(old_photo)
    return doctor


def delete_photo(session: Session, doctor_id: UUID) -> None:
    doctor = read_one(session, doctor_id)
    delete_image(doctor.photo_path)
    doctor.photo_path = None
    session.add(doctor)
    session.commit()
