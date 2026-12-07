from fastapi import APIRouter, Query, status, File, UploadFile
from src.modules.patients.schemas import (
    PatientCreate,
    PatientUpdate,
    PatientResponse,
    PatientDetailResponse,
)
from database import SessionDep
from src.modules.patients.service import (
    create,
    read,
    read_one,
    update,
    delete,
    delete_photo,
    upload_photo,
)
from typing import Annotated
from uuid import UUID

patient_router = APIRouter(prefix="/patients", tags=["Patients"])


@patient_router.post(
    "/", response_model=PatientResponse, status_code=status.HTTP_201_CREATED
)
def create_patient(data: PatientCreate, session: SessionDep) -> PatientResponse:
    return create(data=data, session=session)


@patient_router.get("/", response_model=list[PatientResponse])
def read_patients(
    session: SessionDep,
    offset: Annotated[int, Query(ge=0, description="Quantidade de itens a pular")] = 0,
    limit: Annotated[
        int, Query(ge=1, le=100, description="Máximo de items por página.")
    ] = 100,
    search: Annotated[
        str | None, Query(description="Buscar pacientes por nome ou cpf")
    ] = None,
    doctor_id: Annotated[
        UUID | None, Query(description="Filtrar pacientes de um médico específico")
    ] = None,
) -> list[PatientResponse]:
    return read(
        session=session, offset=offset, limit=limit, search=search, doctor_id=doctor_id
    )


@patient_router.get("/{patient_id}", response_model=PatientDetailResponse)
def read_one_patient(session: SessionDep, patient_id: UUID) -> PatientResponse:
    return read_one(session=session, patient_id=patient_id)


@patient_router.patch("/{patient_id}", response_model=PatientResponse)
def update_patient(
    session: SessionDep, patient_id: UUID, data: PatientUpdate
) -> PatientResponse:
    return update(session=session, patient_id=patient_id, data=data)


@patient_router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(session: SessionDep, patient_id: UUID):
    return delete(session, patient_id)


@patient_router.put("/{patient_id}/photo", response_model=PatientResponse)
def upload_patient_photo(
    session: SessionDep,
    patient_id: UUID,
    file: Annotated[UploadFile, File(description="Foto do paciente (JPG ou PNG).")],
):
    return upload_photo(session=session, patient_id=patient_id, file=file)


@patient_router.delete("/{patient_id}/photo", status_code=status.HTTP_204_NO_CONTENT)
def remove_patient_photo(session: SessionDep, patient_id: UUID):
    delete_photo(session=session, patient_id=patient_id)
