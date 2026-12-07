from fastapi import APIRouter, Query, status, UploadFile, File
from src.modules.doctors.schemas import (
    DoctorCreate,
    DoctorUpdate,
    DoctorResponse,
    DoctorDetailResponse,
)
from database import SessionDep
from src.modules.doctors.service import (
    create,
    read,
    read_one,
    update,
    delete,
    upload_photo,
    delete_photo,
)
from typing import Annotated
from uuid import UUID

doctor_router = APIRouter(prefix="/doctors", tags=["Doctors"])


@doctor_router.post(
    "/", response_model=DoctorResponse, status_code=status.HTTP_201_CREATED
)
def create_doctor(data: DoctorCreate, session: SessionDep) -> DoctorResponse:
    return create(data=data, session=session)


@doctor_router.get("/", response_model=list[DoctorResponse])
def read_doctors(
    session: SessionDep,
    offset: Annotated[int, Query(ge=0, description="Quantidade de itens a pular.")] = 0,
    limit: Annotated[
        int, Query(ge=1, le=100, description="Máximo de itens por página.")
    ] = 100,
    search: Annotated[str | None, Query(description="Buscar médico por nome.")] = None,
) -> list[DoctorResponse]:
    return read(session=session, offset=offset, limit=limit, search=search)


@doctor_router.get("/{doctor_id}", response_model=DoctorDetailResponse)
def read_one_doctor(session: SessionDep, doctor_id: UUID) -> DoctorResponse:
    return read_one(session=session, doctor_id=doctor_id)


@doctor_router.patch("/{doctor_id}", response_model=DoctorResponse)
def update_doctor(
    session: SessionDep, doctor_id: UUID, data: DoctorUpdate
) -> DoctorResponse:
    return update(session=session, doctor_id=doctor_id, data=data)


@doctor_router.delete("/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_doctor(session: SessionDep, doctor_id: UUID):
    return delete(session=session, doctor_id=doctor_id)


@doctor_router.put("/{doctor_id}/photo", response_model=DoctorResponse)
def upload_doctor_photo(
    session: SessionDep,
    doctor_id: UUID,
    file: Annotated[UploadFile, File(description="Foto do médico (JPG ou PNG).")],
):
    return upload_photo(session=session, doctor_id=doctor_id, file=file)


@doctor_router.delete("/{doctor_id}/photo", status_code=status.HTTP_204_NO_CONTENT)
def remove_doctor_photo(session: SessionDep, doctor_id: UUID):
    delete_photo(session=session, doctor_id=doctor_id)
