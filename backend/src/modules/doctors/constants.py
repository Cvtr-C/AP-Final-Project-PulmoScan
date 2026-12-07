from enum import Enum


class DoctorTitle(str, Enum):
    DR = "Dr."
    DRA = "Dra."


MIN_DOCTOR_AGE = 21
MAX_DOCTOR_AGE = 99
CREDENTIAL_LENGTH = 7
