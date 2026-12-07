export type DoctorTitle = 'Dr.' | 'Dra.' | string
export type PatientSex = 'Masculino' | 'Feminino' | 'Outro' | string
export type ExamResult = 'COVID-19' | 'Não COVID-19' | string

export interface DoctorSummary {
  id: string
  name: string
  title: DoctorTitle
  credential?: string
  photo_path?: string | null
  age?: number
}

export interface Doctor extends DoctorSummary {
  specialization: string
  presentation?: string | null
  patients_count?: number
  patients?: PatientSummary[]
  created_at?: string
  updated_at?: string
  deleted_at?: string | null
}

export interface PatientSummary {
  id: string
  name: string
  age?: number
  photo_path?: string | null
}

export interface Patient {
  id: string
  name: string
  birth_date: string
  sex: PatientSex
  age: number
  cpf: string
  history?: string | null
  observations?: string | null
  doctor_id: string
  doctor?: DoctorSummary | null
  photo_path?: string | null
  exams_count: number
  last_exam?: ExamSummary | null
  exams?: Exam[]
  created_at?: string
  updated_at?: string
  deleted_at?: string | null
}

export interface ExamSummary {
  id: string
  result: ExamResult
  confidence: number
  created_at: string
}

export interface Exam extends ExamSummary {
  patient_id: string
  doctor_id: string
  img_path: string
  observations?: string | null
  patient?: PatientSummary | null
  doctor?: DoctorSummary | null
  updated_at?: string
  deleted_at?: string | null
}

export interface ExamPrediction {
  result: ExamResult
  confidence: number
}

export interface PatientCreateInput {
  name: string
  birth_date: string
  sex: PatientSex
  age: number
  cpf: string
  history?: string | null
  doctor_id: string
}

export interface DoctorCreateInput {
  name: string
  age: number
  title: DoctorTitle
  specialization: string
  presentation?: string | null
}

export interface DoctorUpdateInput {
  name?: string
  age?: number
  title?: DoctorTitle
  specialization?: string | null
  presentation?: string | null
}

export interface PatientStats {
  totalPatients: number
  patientsWithExams: number
  totalExams: number
}
