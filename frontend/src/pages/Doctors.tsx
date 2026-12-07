import { useState } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import Avatar from '../components/Avatar'
import StateMessage from '../components/StateMessage'
import useFetch from '../hooks/useFetch'
import { Link, navigate } from '../router'
import { getAllDoctors, getDoctor, deleteDoctor, getAllExams } from '../services/api'
import { calculateAge, doctorLabel, normalize } from '../utils/format'
import {
  StethoscopeIcon,
  SearchIcon,
  PlusIcon,
  ChevronIcon,
  InfoIcon,
  ExamIcon,
  UsersIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
} from '../components/Icons'


export default function Doctors({ selectedId }) {
  const doctors = useFetch(getAllDoctors)
  const [search, setSearch] = useState('')

  const list = doctors.data ?? []

  
  
  
  const query = normalize(search.trim())
  const queryDigits = query.replace(/\D/g, '')
  const filtered = list.filter(
    (doctor) =>
      query === '' ||
      normalize(doctorLabel(doctor)).includes(query) ||
      (queryDigits !== '' && doctor.credential.replace(/\D/g, '').includes(queryDigits)),
  )

  
  const activeId = selectedId ?? list[0]?.id

  return (
    <>
      <Topbar crumbs={[{ label: 'Médicos' }]} />
      <div className="page">
        <PageTitle
          icon={StethoscopeIcon}
          title="Médicos"
          subtitle="Gerencie os médicos cadastrados no sistema"
        />

        {doctors.error ? (
          <section className="card">
            <StateMessage kind="error" onRetry={doctors.reload}>
              {doctors.error}
            </StateMessage>
          </section>
        ) : (
          <div className="doctors-layout">
            <section className="card doctors-list">
              <div className="card__toolbar card__toolbar--nowrap">
                <label className="search-field">
                  <SearchIcon size={18} />
                  <input
                    type="search"
                    placeholder="Buscar médico por nome ou credencial..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Buscar médico por nome ou credencial"
                  />
                </label>
                <Link to="/doctors/new" className="button button--teal">
                  <PlusIcon size={18} />
                  Adicionar médico
                </Link>
              </div>

              {doctors.loading ? (
                <StateMessage kind="loading">Carregando médicos…</StateMessage>
              ) : list.length === 0 ? (
                <StateMessage kind="empty">Nenhum médico cadastrado.</StateMessage>
              ) : filtered.length === 0 ? (
                <StateMessage kind="empty">Nenhum médico encontrado para essa pesquisa.</StateMessage>
              ) : (
                <div className="doctor-rows" role="list">
                  <div className="doctor-rows__head" aria-hidden="true">
                    <span />
                    <span>Nome</span>
                    <span>Credencial</span>
                    <span className="num">Pacientes</span>
                    <span />
                  </div>
                  {filtered.map((doctor) => (
                    <button
                      key={doctor.id}
                      type="button"
                      role="listitem"
                      className={`doctor-row${doctor.id === activeId ? ' doctor-row--active' : ''}`}
                      onClick={() => navigate(`/doctors/${doctor.id}`)}
                    >
                      <Avatar photoPath={doctor.photo_path} name={doctor.name} size="sm" kind="doctor" />
                      <strong>{doctorLabel(doctor)}</strong>
                      <span>{doctor.credential}</span>
                      <span className="num">{doctor.patients_count}</span>
                      <ChevronIcon size={16} />
                    </button>
                  ))}
                </div>
              )}

              {!doctors.loading && list.length > 0 && (
                <p className="list-footer">
                  Mostrando {filtered.length} de {list.length} médicos
                </p>
              )}
            </section>

            <DoctorDetail doctorId={activeId} listLoading={doctors.loading} onDeleted={() => { doctors.reload(); navigate('/doctors') }} />
          </div>
        )}
      </div>
    </>
  )
}

function DoctorDetail({ doctorId, listLoading, onDeleted }) {
  const { data: doctor, loading, error, reload } = useFetch(
    (signal) => (doctorId ? getDoctor(doctorId, signal) : Promise.resolve(null)),
    [doctorId],
  )
  const [patientSearch, setPatientSearch] = useState('')
  const [activeTab, setActiveTab] = useState('patients')
  const { data: allExams, loading: examsLoading, error: examsError, reload: reloadExams } = useFetch(getAllExams, [doctorId])
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  if (!doctorId) {
    return (
      <section className="card doctor-detail">
        <StateMessage kind={listLoading ? 'loading' : 'empty'}>
          {listLoading ? 'Carregando…' : 'Selecione um médico para ver os detalhes.'}
        </StateMessage>
      </section>
    )
  }

  if (error) {
    return (
      <section className="card doctor-detail">
        <StateMessage kind="error" onRetry={reload}>
          {error}
        </StateMessage>
      </section>
    )
  }

  if (loading || !doctor) {
    return (
      <section className="card doctor-detail">
        <StateMessage kind="loading">Carregando médico…</StateMessage>
      </section>
    )
  }

  const profile = { specialty: doctor.specialization || '', bio: doctor.presentation || '' }
  const doctorExams = (allExams ?? []).filter(exam => exam.doctor_id === doctor.id || exam.doctor?.id === doctor.id).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  const patientNames = new Map<string, string>((doctor.patients ?? []).map(patient => [patient.id, patient.name]))
  const query = normalize(patientSearch.trim())
  const patients = (doctor.patients ?? []).filter(
    (patient) =>
      query === '' ||
      normalize(patient.name).includes(query) ||
      patient.cpf.replace(/\D/g, '').includes(query.replace(/\D/g, '') || '\u0000'),
  )

  return (
    <section className="card doctor-detail">
      <div className="doctor-head">
        <Avatar photoPath={doctor.photo_path} name={doctor.name} size="xl" kind="doctor" />
        <div className="doctor-head__text">
          <h2>
            {doctorLabel(doctor)} <span className="pill">Médico</span>
          </h2>
          {profile.specialty && <p className="doctor-head__specialty">{profile.specialty}</p>}
          {profile.bio && <p className="doctor-head__bio">{profile.bio}</p>}
        </div>
        {}
        <div className="doctor-head__actions">
          <Link to={`/doctors/edit/${doctor.id}`} className="icon-button" title="Editar médico" aria-label="Editar médico">
            <PencilIcon size={18} />
          </Link>
          <button
            type="button"
            className="icon-button icon-button--danger"
            disabled={deleting}
            title="Excluir médico"
            aria-label="Excluir médico"
            onClick={async () => {
              if (!window.confirm(`Tem certeza que deseja excluir ${doctorLabel(doctor)}?`)) return
              setDeleting(true)
              setDeleteError('')
              try {
                await deleteDoctor(doctor.id)
                onDeleted()
              } catch (err) {
                setDeleteError(err.message)
                setDeleting(false)
              }
            }}
          >
            <TrashIcon size={18} />
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert--error" role="alert">{deleteError}</div>}


      <div className="doctor-tabs" role="tablist" aria-label="Informações do médico">
        <button type="button" role="tab" aria-selected={activeTab === 'patients'} className={`doctor-tabs__tab${activeTab === 'patients' ? ' is-active' : ''}`} onClick={() => setActiveTab('patients')}>
          <UsersIcon size={18} /> Pacientes atendidos <span>{doctor.patients?.length ?? 0}</span>
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'exams'} className={`doctor-tabs__tab${activeTab === 'exams' ? ' is-active' : ''}`} onClick={() => setActiveTab('exams')}>
          <ExamIcon size={18} /> Exames realizados <span>{doctorExams.length}</span>
        </button>
      </div>

      {activeTab === 'patients' ? (
        <div className="doctor-tab-panel" role="tabpanel">
          <div className="card__toolbar card__toolbar--nowrap">
            <h3 className="card-heading">Pacientes atendidos</h3>
            <label className="search-field search-field--small">
              <SearchIcon size={16} />
              <input type="search" placeholder="Buscar paciente..." value={patientSearch} onChange={event => setPatientSearch(event.target.value)} aria-label="Buscar paciente deste médico" />
            </label>
          </div>
          {(doctor.patients?.length ?? 0) === 0 ? (
            <StateMessage kind="empty">Este médico ainda não possui pacientes.</StateMessage>
          ) : patients.length === 0 ? (
            <StateMessage kind="empty">Nenhum paciente encontrado.</StateMessage>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead><tr><th /><th>Paciente</th><th>Idade</th><th>CPF</th><th className="num">Nº de análises</th><th /></tr></thead>
                <tbody>{patients.map(patient => {
                  const age = calculateAge(patient.birth_date)
                  return <tr key={patient.id}>
                    <td><Avatar photoPath={patient.photo_path} name={patient.name} size="sm" /></td>
                    <td className="data-table__name">{patient.name}</td>
                    <td className="nowrap">{age === null ? '—' : `${age} anos`}</td>
                    <td className="nowrap">{patient.cpf}</td>
                    <td className="num">{patient.exams_count}</td>
                    <td><Link to={`/patients/${patient.id}`} className="icon-button" title="Ver ficha do paciente" aria-label={`Ver ficha de ${patient.name}`}><EyeIcon size={18} /></Link></td>
                  </tr>
                })}</tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="doctor-tab-panel" role="tabpanel">
          {examsLoading ? <StateMessage kind="loading">Carregando exames realizados…</StateMessage> : examsError ? <StateMessage kind="error" onRetry={reloadExams}>{examsError}</StateMessage> : doctorExams.length === 0 ? <StateMessage kind="empty">Nenhum exame encontrado para este médico.</StateMessage> : (
            <div className="table-wrapper">
              <table className="data-table doctor-exams-table">
                <thead><tr><th>Exame</th><th>Paciente</th><th>Data</th><th>Resultado</th><th className="num">Confiança</th></tr></thead>
                <tbody>{doctorExams.map((exam, index) => {
                  const patientId = exam.patient_id || exam.patient?.id
                  const patientName = exam.patient?.name || (patientId ? patientNames.get(patientId) : undefined) || 'Paciente não identificado'
                  return <tr key={exam.id}>
                    <td className="data-table__name">
                      {patientId ? (
                        <Link to={`/patients/${patientId}`} className="doctor-exam-open-link" title={`Abrir ficha de ${patientName}`}>
                          Exame #{String(doctorExams.length - index).padStart(3, '0')}
                        </Link>
                      ) : `Exame #${String(doctorExams.length - index).padStart(3, '0')}`}
                    </td>
                    <td>{patientName}</td>
                    <td className="nowrap">{exam.created_at ? new Date(exam.created_at).toLocaleString('pt-BR') : '—'}</td>
                    <td><span className={`doctor-exam-result ${exam.result === 'COVID-19' ? 'doctor-exam-result--positive' : 'doctor-exam-result--negative'}`}>{exam.result || 'Sem resultado'}</span></td>
                    <td className="num">{typeof exam.confidence === 'number' ? `${(exam.confidence * 100).toFixed(2).replace('.', ',')}%` : '—'}</td>
                  </tr>
                })}</tbody>
              </table>
            </div>
          )}
          <p className="doctor-exams-note">Exames listados conforme os registros disponíveis na API.</p>
        </div>
      )}
    </section>
  )
}
