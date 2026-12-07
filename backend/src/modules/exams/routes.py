from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, UploadFile, status

from database import SessionDep
from .classification.inference import OnnxSessionDep
from src.modules.exams.schemas import (
    ExamPredictResponse,
    ExamResponse,
    ExamUpdate,
)
from src.modules.exams.service import (
    create,
    delete,
    predict_preview,
    read,
    read_one,
    update,
)

exam_router = APIRouter(prefix="/exams", tags=["Exams"])


@exam_router.post("/predict", response_model=ExamPredictResponse)
def preview_exam_prediction(
    onnx_session: OnnxSessionDep,
    file: Annotated[
        UploadFile, File(description="Imagem de tomografia (jpeg ou png).")
    ],
):
    return predict_preview(onnx_session=onnx_session, file=file)


@exam_router.post("/", response_model=ExamResponse, status_code=status.HTTP_201_CREATED)
def create_exam(
    session: SessionDep,
    onnx_session: OnnxSessionDep,
    patient_id: Annotated[UUID, Form(description="ID do paciente.")],
    doctor_id: Annotated[UUID, Form(description="ID do médico responsável.")],
    file: Annotated[
        UploadFile, File(description="Imagem de tomografia (jpeg ou png).")
    ],
    observations: Annotated[
        str | None, Form(description="Observações clínicas opcionais.")
    ] = None,
):
    return create(
        session=session,
        onnx_session=onnx_session,
        patient_id=patient_id,
        doctor_id=doctor_id,
        file=file,
        observations=observations,
    )


@exam_router.get("/", response_model=list[ExamResponse])
def read_exams(
    session: SessionDep,
    offset: Annotated[int, Query(ge=0, description="Quantidade de itens a pular.")] = 0,
    limit: Annotated[
        int, Query(ge=1, le=100, description="Máximo de itens por página.")
    ] = 100,
    patient_id: Annotated[
        UUID | None, Query(description="Filtrar exames de um paciente específico.")
    ] = None,
):
    return read(session=session, offset=offset, limit=limit, patient_id=patient_id)


@exam_router.get("/{exam_id}", response_model=ExamResponse)
def read_one_exam(session: SessionDep, exam_id: UUID):
    return read_one(session=session, exam_id=exam_id)


@exam_router.patch("/{exam_id}", response_model=ExamResponse)
def update_exam(session: SessionDep, exam_id: UUID, data: ExamUpdate):
    return update(session=session, exam_id=exam_id, data=data)


@exam_router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam(session: SessionDep, exam_id: UUID):
    delete(session=session, exam_id=exam_id)
