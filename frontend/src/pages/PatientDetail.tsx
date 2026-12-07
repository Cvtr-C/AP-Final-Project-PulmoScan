import { useState } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import Avatar from '../components/Avatar'
import PatientExams from '../components/PatientExams'
import StateMessage from '../components/StateMessage'
import useFetch from '../hooks/useFetch'
import { Link } from '../router'
import { getPatient, deletePatient } from '../services/api'
import { doctorLabel, formatDate } from '../utils/format'
import {
  ClipboardIcon,
  UserIcon,
  StethoscopeIcon,
  PencilIcon,
  IdCardIcon,
  CalendarIcon,
  TrashIcon,
  AlertIcon,
  NoteIcon,
} from '../components/Icons'

const NEXT_STEP = 'Disponível na próxima etapa'

export default function PatientDetail({ patientId }) {
  const { data: patient, loading, error, reload } = useFetch(
    (signal) => getPatient(patientId, signal),
    [patientId],
  )

  return (
    <>
      <Topbar
        backTo="/patients"
        crumbs={[{ label: 'Pacientes', to: '/patients' }, { label: 'Ficha do Paciente' }]}
      />
      <div className="page">
        <PageTitle
          icon={ClipboardIcon}
          title="Ficha do Paciente"
          subtitle="Dados pessoais e histórico de exames"
        />

        {error ? (
          <section className="card">
            <StateMessage kind="error" onRetry={reload}>
              {error}
            </StateMessage>
          </section>
        ) : loading || !patient ? (
          <section className="card">
            <StateMessage kind="loading">Carregando ficha do paciente…</StateMessage>
          </section>
        ) : (
          <PatientRecord patient={patient} onChanged={reload} />
        )}
      </div>
    </>
  )
}

function PatientRecord({ patient, onChanged }) {
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const { doctor } = patient
  const exams = patient.exams ?? []

  return (
    <>
      <div className="detail-grid">
        <section className="card">
          <div className="card__toolbar">
            <h2 className="card-heading">
              <UserIcon size={22} /> Dados do Paciente
            </h2>
            <div className="detail-actions">
              <Link to={`/patients/edit/${patient.id}`} className="button button--outline button--small">
                <PencilIcon size={16} />
                Atualizar informações
              </Link>
              <button
                type="button"
                className="button button--danger button--small"
                disabled={deleting}
                onClick={async () => {
                  if (!window.confirm(`Tem certeza que deseja excluir o paciente ${patient.name}?`)) return
                  setDeleting(true)
                  setDeleteError('')
                  try {
                    await deletePatient(patient.id)
                    window.location.hash = '/patients'
                  } catch (error) {
                    setDeleteError(error.message)
                    setDeleting(false)
                  }
                }}
              >
                <TrashIcon size={16} />
                {deleting ? 'Excluindo…' : 'Excluir paciente'}
              </button>
            </div>
          </div>

          {deleteError && <div className="alert alert--error" role="alert"><AlertIcon size={18} />{deleteError}</div>}
          <div className="person">
            <Avatar photoPath={patient.photo_path} name={patient.name} size="xl" />
            <div className="person__body">
              <h3>{patient.name}</h3>
              <ul className="meta-list">
                <li>
                  <NoteIcon size={18} /> <b>CPF:</b> {patient.cpf}
                </li>
                <li>
                  <CalendarIcon size={18} /> <b>Idade:</b> {patient.age} anos
                </li>
                <li>
                  <UserIcon size={18} /> <b>Sexo:</b> {patient.sex}
                </li>
                <li>
                  <CalendarIcon size={18} /> <b>Nascimento:</b> {formatDate(patient.birth_date)}
                </li>
              </ul>
            </div>
          </div>

          {(patient.observations || patient.history) && (
            <div className="history-box">
              <b>Histórico clínico</b>
              <p>{patient.observations ?? patient.history}</p>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card__toolbar">
            <h2 className="card-heading">
              <StethoscopeIcon size={22} /> Médico Responsável
            </h2>
          </div>

          {doctor ? (
            <div className="person">
              <Avatar photoPath={doctor.photo_path} name={doctor.name} size="xl" kind="doctor" />
              <div className="person__body">
                <h3>
                  <Link to={`/doctors/${patient.doctor_id}`} className="plain-link">
                    {doctorLabel(doctor)}
                  </Link>
                </h3>
                <ul className="meta-list meta-list--column">
                  <li>
                    <IdCardIcon size={18} /> <b>Credencial:</b> {doctor.credential}
                  </li>
                  <li>
                    <CalendarIcon size={18} /> <b>Idade:</b> {doctor.age} anos
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <StateMessage kind="empty">Médico não encontrado.</StateMessage>
          )}
        </section>
      </div>

      <PatientExams patient={patient} onChanged={onChanged} />
    </>
  )
}
