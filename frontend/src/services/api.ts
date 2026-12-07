import type { Doctor, DoctorCreateInput, DoctorUpdateInput, Exam, ExamPrediction, Patient, PatientCreateInput, PatientStats } from '../types'



export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')


const MAX_LIMIT = 100


export class ApiError extends Error {
  fields: Record<string, string>

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.fields = fields
  }
}

const FIELD_LABELS = {
  name: 'Nome',
  cpf: 'CPF',
  age: 'Idade',
  birth_date: 'Data de nascimento',
  sex: 'Sexo',
  gender: 'Sexo',
  doctor_id: 'Médico responsável',
  title: 'Título',
  specialization: 'Especialidade médica',
  presentation: 'Apresentação profissional',
  history: 'Histórico / observações',
}

function explainValidationItem(item: { loc?: unknown[]; msg?: string }) {
  const location = Array.isArray(item.loc) ? item.loc : []
  const field = String(location[location.length - 1] ?? '')
  const label = FIELD_LABELS[field] || (field ? field.replaceAll('_', ' ') : 'Campo')
  const msg = String(item.msg || 'Valor inválido').replace(/^Value error,\\s*/i, '')
  const lower = msg.toLowerCase()

  if (lower.includes('field required') || lower.includes('missing')) return { field, message: `${label}: campo obrigatório. Preencha esta informação.` }
  if (field === 'cpf' || lower.includes('cpf')) return { field: 'cpf', message: 'CPF inválido. Confira os 11 dígitos e os dígitos verificadores.' }
  if (field === 'age' || lower.includes('age') || lower.includes('idade')) return { field: 'age', message: 'Idade inválida. Confira a idade informada.' }
  if (field === 'name' || lower.includes('name') || lower.includes('nome')) return { field: 'name', message: 'Nome inválido. Informe pelo menos 2 caracteres.' }
  if (field === 'doctor_id') return { field: 'doctor_id', message: 'Selecione um médico responsável válido.' }
  if (field === 'birth_date') return { field: 'birth_date', message: 'Data de nascimento inválida ou não informada.' }
  return { field, message: `${label}: ${msg}` }
}


async function readErrorDetail(response: Response): Promise<ApiError> {
  try {
    const body = await response.json()
    if (Array.isArray(body.detail)) {
      const parsed = body.detail.map(explainValidationItem)
      const fields = Object.fromEntries(parsed.filter((e) => e.field).map((e) => [e.field, e.message]))
      return new ApiError(parsed.map((e) => e.message).join(' '), fields)
    }
    if (typeof body.detail === 'string') {
      const detail = body.detail
      const lower = detail.toLowerCase()
      if (lower.includes('cpf')) return new ApiError('Erro na validação do CPF. Confira os números digitados.', { cpf: 'CPF inválido. Confira os números digitados.' })
      if (lower.includes('médico') || lower.includes('medico') || lower.includes('doctor')) return new ApiError('Erro no médico responsável. Verifique se o médico está cadastrado e ativo.', { doctor_id: 'Médico responsável inválido.' })
      if (lower.includes('already exists') || lower.includes('unique')) return new ApiError('Já existe um cadastro com esses dados. Verifique o CPF.')
      return new ApiError(detail)
    }
  } catch (error) {
    if (error instanceof ApiError) return error
  }
  return new ApiError(`A API respondeu com erro ${response.status}.`)
}

async function request<T = unknown>(path: string, { params = {}, method = 'GET', body, signal }: { params?: Record<string, string | number | null | undefined>; method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const url = new URL(`${API_URL}${path}`)
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    }
  })

  const options: RequestInit = { method, signal }
  if (body !== undefined) {
    if (body instanceof FormData) {
      options.body = body 
    } else {
      options.headers = { 'Content-Type': 'application/json' }
      options.body = JSON.stringify(body)
    }
  }

  let response
  try {
    response = await fetch(url, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(
      `Não foi possível conectar à API em ${API_URL}. Verifique se o servidor FastAPI está em execução.`,
    )
  }

  if (!response.ok) throw await readErrorDetail(response)
  
  if (response.status === 204) return null
  return response.json() as Promise<T>
}


async function fetchAllPages<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const items: T[] = []
  let offset = 0
  while (true) {
    const page = await request<T[]>(path, { params: { offset, limit: MAX_LIMIT }, signal })
    items.push(...page)
    if (page.length < MAX_LIMIT) return items
    offset += MAX_LIMIT
  }
}




export function getPatients({ offset = 0, limit = 10, search, doctorId, signal }: { offset?: number; limit?: number; search?: string; doctorId?: string; signal?: AbortSignal } = {}): Promise<Patient[]> {
  return request<Patient[]>('/patients/', {
    params: { offset, limit, search: search?.trim(), doctor_id: doctorId },
    signal,
  })
}


export function getPatient(patientId: string, signal?: AbortSignal): Promise<Patient> {
  return request<Patient>(`/patients/${patientId}`, { signal })
}


export function createPatient(data: PatientCreateInput): Promise<Patient> {
  return request<Patient>('/patients/', { method: 'POST', body: data })
}


export function updatePatient(patientId: string, data: Partial<PatientCreateInput>): Promise<Patient> {
  return request<Patient>(`/patients/${encodeURIComponent(patientId)}`, { method: 'PATCH', body: data })
}


export function deletePatient(patientId: string): Promise<null> {
  return request<null>(`/patients/${encodeURIComponent(patientId)}`, { method: 'DELETE' })
}


export async function getPatientStats(signal?: AbortSignal): Promise<PatientStats> {
  const patients = await fetchAllPages<Patient>('/patients/', signal)
  return {
    totalPatients: patients.length,
    patientsWithExams: patients.filter((p) => p.exams_count > 0).length,
    totalExams: patients.reduce((sum, p) => sum + p.exams_count, 0),
  }
}




export function getAllDoctors(signal?: AbortSignal): Promise<Doctor[]> {
  return fetchAllPages<Doctor>('/doctors/', signal)
}


export function getDoctor(doctorId: string, signal?: AbortSignal): Promise<Doctor> {
  return request<Doctor>(`/doctors/${doctorId}`, { signal })
}


export function createDoctor(data: DoctorCreateInput): Promise<Doctor> {
  return request<Doctor>('/doctors/', { method: 'POST', body: data })
}


export function updateDoctor(doctorId: string, data: DoctorUpdateInput): Promise<Doctor> {
  return request<Doctor>(`/doctors/${encodeURIComponent(doctorId)}`, { method: 'PATCH', body: data })
}


export function deleteDoctor(doctorId: string): Promise<null> {
  return request<null>(`/doctors/${encodeURIComponent(doctorId)}`, { method: 'DELETE' })
}



async function uploadProfilePhoto(resource: 'patients' | 'doctors', id: string, file: File): Promise<Patient | Doctor> {
  const formData = new FormData()
  formData.append('file', file)
  return request<Patient | Doctor>(`/${resource}/${encodeURIComponent(id)}/photo`, { method: 'PUT', body: formData })
}

export function uploadPatientPhoto(patientId: string, file: File): Promise<Patient | Doctor> {
  return uploadProfilePhoto('patients', patientId, file)
}

export function uploadDoctorPhoto(doctorId: string, file: File): Promise<Patient | Doctor> {
  return uploadProfilePhoto('doctors', doctorId, file)
}

export function deletePatientPhoto(patientId: string): Promise<null> {
  return request<null>(`/patients/${encodeURIComponent(patientId)}/photo`, { method: 'DELETE' })
}

export function deleteDoctorPhoto(doctorId: string): Promise<null> {
  return request<null>(`/doctors/${encodeURIComponent(doctorId)}/photo`, { method: 'DELETE' })
}




export function getPhotoUrl(path?: string | null): string | null {
  if (!path) return null
  return `${API_URL}/${path.replace(/^\/+/, '')}`
}





export function getPatientExams(patientId: string, signal?: AbortSignal): Promise<Exam[]> {
  return request<Exam[]>('/exams/', { params: { patient_id: patientId, limit: 100 }, signal })
}


export function createExam({ patientId, doctorId, file, observations }: { patientId: string; doctorId: string; file: File; observations?: string }): Promise<Exam> {
  const form = new FormData()
  form.append('patient_id', patientId)
  form.append('doctor_id', doctorId)
  form.append('file', file)
  if (observations?.trim()) form.append('observations', observations.trim())
  return request<Exam>('/exams/', { method: 'POST', body: form })
}


export function predictExam(file: File): Promise<ExamPrediction> {
  const form = new FormData()
  form.append('file', file)
  return request<ExamPrediction>('/exams/predict', { method: 'POST', body: form })
}


export function updateExam(examId: string, data: { observations: string | null }): Promise<Exam> {
  return request<Exam>(`/exams/${encodeURIComponent(examId)}`, { method: 'PATCH', body: data })
}


export function deleteExam(examId: string): Promise<null> {
  return request<null>(`/exams/${encodeURIComponent(examId)}`, { method: 'DELETE' })
}


export function getAllExams(signal?: AbortSignal): Promise<Exam[]> {
  return fetchAllPages<Exam>('/exams/', signal)
}
