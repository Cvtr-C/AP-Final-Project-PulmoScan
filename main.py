from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from contextlib import asynccontextmanager
from pathlib import Path

from database import create_db_and_tables
from src.modules.doctors.routes import doctor_router
from src.modules.exams.classification.inference import create_onnx_session
from src.modules.exams.routes import exam_router
from src.modules.patients.routes import patient_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    app.state.onnx_session = create_onnx_session()
    yield


app = FastAPI(lifespan=lifespan, title="PulmoScan — COVID-19 Lung CT Screening API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path("uploads").mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(doctor_router)
app.include_router(patient_router)
app.include_router(exam_router)
