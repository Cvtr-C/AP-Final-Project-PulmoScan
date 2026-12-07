from .schemas import PatientCreate, PatientUpdate
from .models import Patient
from src.modules.doctors.models import Doctor
from src.shared.storage import delete_image, save_image

import re
from uuid import UUID
from sqlmodel import Session, select, col, or_
from fastapi import HTTPException, status, UploadFile


def create(data: PatientCreate, session: Session) -> Patient:
    doctor = session.get(Doctor, data.doctor_id)
    if not doctor or doctor.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Médico responsável não encontrado",
        )

    exist_cpf = session.exec(select(Patient).where(Patient.cpf == data.cpf)).first()
    if exist_cpf:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um paciente cadastrado com esse CPF",
        )

    patient = Patient.model_validate(data)

    session.add(patient)
    session.commit()
    session.refresh(patient)

    return patient


def read(
    session: Session,
    offset: int = 0,
    limit: int = 8,
    search: str | None = None,
    doctor_id: UUID | None = None,
) -> list[Patient]:
    query = select(Patient).where(Patient.deleted_at.is_(None))

    if doctor_id is not None:
        query = query.where(Patient.doctor_id == doctor_id)

    if search and search.strip():
        term = search.strip()
        digits = re.sub(r"\D", "", term)
        if digits:
            query = query.where(
                or_(
                    col(Patient.name).ilike(f"%{term}%"),
                    col(Patient.cpf).contains(digits),
                )
            )
        else:
            query = query.where(col(Patient.name).ilike(f"%{term}%"))

    return list(
        session.exec(
            query.order_by(col(Patient.name).asc()).offset(offset).limit(limit)
        ).all()
    )


def read_one(session: Session, patient_id: UUID) -> Patient:
    exist_patient = session.get(Patient, patient_id)

    if not exist_patient or exist_patient.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Nenhum paciente foi encontrado com esse ID",
        )

    return exist_patient


def update(session: Session, patient_id: UUID, data: PatientUpdate) -> Patient:
    exist_patient = read_one(session, patient_id)

    update_data = data.model_dump(exclude_unset=True)

    if "doctor_id" in update_data and update_data["doctor_id"] is not None:
        doctor = session.get(Doctor, update_data["doctor_id"])
        if not doctor or doctor.deleted_at is not None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Médico responsável não encontrado",
            )

    if "cpf" in update_data and update_data["cpf"] is not None:
        exist_cpf = session.exec(
            select(Patient).where(
                Patient.cpf == update_data["cpf"], Patient.id != patient_id
            )
        ).first()
        if exist_cpf:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Já existe outro paciente cadastrado com esse CPF",
            )

    exist_patient.sqlmodel_update(update_data)

    session.add(exist_patient)
    session.commit()
    session.refresh(exist_patient)

    return exist_patient


def delete(session: Session, patient_id: UUID) -> None:
    exist_patient = read_one(session, patient_id)

    exist_patient.soft_delete()
    session.add(exist_patient)
    session.commit()


def upload_photo(session: Session, patient_id: UUID, file: UploadFile) -> Patient:
    patient = read_one(session, patient_id)
    old_photo = patient.photo_path

    patient.photo_path = save_image(file, subfolder="patients")
    session.add(patient)
    session.commit()
    session.refresh(patient)

    delete_image(old_photo)
    return patient


def delete_photo(session: Session, patient_id: UUID) -> None:
    patient = read_one(session, patient_id)
    delete_image(patient.photo_path)
    patient.photo_path = None
    session.add(patient)
    session.commit()
