from typing import Annotated
from fastapi import Depends
from sqlmodel import Session, SQLModel, create_engine

engine = create_engine(
    "sqlite:///database.db", connect_args={"check_same_thread": False}
)


def create_db_and_tables():
    from src.modules.doctors.models import Doctor
    from src.modules.patients.models import Patient
    from src.modules.exams.models import Exam

    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]
