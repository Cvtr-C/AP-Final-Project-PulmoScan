from uuid import UUID

import onnxruntime as ort
from fastapi import HTTPException, UploadFile, status
from PIL import UnidentifiedImageError
from sqlmodel import Session, col, select

from src.modules.doctors.models import Doctor
from src.modules.patients.models import Patient
from .classification.inference import predict_covid
from .models import Exam
from .schemas import ExamPredictResponse, ExamUpdate
from src.shared.storage import delete_image, read_valid_image, save_bytes


def predict_preview(
    onnx_session: ort.InferenceSession, file: UploadFile
) -> ExamPredictResponse:
    image_bytes, _ = read_valid_image(file)

    try:
        result, confidence = predict_covid(onnx_session, image_bytes)
    except UnidentifiedImageError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O Arquivo está corrompido ou não é uma imagem válida.",
        )

    return ExamPredictResponse(result=result, confidence=confidence)


def create(
    session: Session,
    onnx_session: ort.InferenceSession,
    patient_id: UUID,
    doctor_id: UUID,
    file: UploadFile,
    observations: str | None = None,
) -> Exam:
    patient = session.get(Patient, patient_id)
    if not patient or patient.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Paciente não encontrado."
        )

    doctor = session.get(Doctor, doctor_id)
    if not doctor or doctor.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Médico responsável não encontrado.",
        )

    image_bytes, extension = read_valid_image(file)

    try:
        result, confidence = predict_covid(onnx_session, image_bytes)
    except UnidentifiedImageError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O Arquivo está corrompido ou não é uma imagem válida.",
        )

    img_path = save_bytes(image_bytes, extension, subfolder="exams")

    try:
        exam = Exam.model_validate(
            {
                "patient_id": patient_id,
                "doctor_id": doctor_id,
                "image_path": img_path,
                "result": result,
                "confidence": confidence,
                "observations": observations,
            }
        )

        session.add(exam)
        session.commit()
        session.refresh(exam)

        return exam
    except Exception:
        session.rollback()
        delete_image(img_path)
        raise


def read(
    session: Session, offset: int = 0, limit: int = 100, patient_id: UUID | None = None
) -> list[Exam]:
    statement = select(Exam).where(Exam.deleted_at.is_(None))

    if patient_id is not None:
        statement = statement.where(Exam.patient_id == patient_id)

    exams = session.exec(
        statement.order_by(col(Exam.created_at).desc()).offset(offset).limit(limit)
    ).all()

    return list(exams)


def read_one(session: Session, exam_id: UUID) -> Exam:
    exist_exam = session.get(Exam, exam_id)

    if not exist_exam or exist_exam.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Nenhum exame encontrado com esse ID.",
        )

    return exist_exam


def update(session: Session, exam_id: UUID, data: ExamUpdate) -> Exam:
    exist_exam = read_one(session, exam_id)

    update_data = data.model_dump(exclude_unset=True)
    exist_exam.sqlmodel_update(update_data)

    session.add(exist_exam)
    session.commit()
    session.refresh(exist_exam)

    return exist_exam


def delete(session: Session, exam_id: UUID) -> None:
    exist_exam = read_one(session, exam_id)

    exist_exam.soft_delete()
    session.add(exist_exam)
    session.commit()
