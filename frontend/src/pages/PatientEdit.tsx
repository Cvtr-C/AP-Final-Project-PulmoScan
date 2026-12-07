import { useState } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import Segmented from '../components/Segmented'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import StateMessage from '../components/StateMessage'
import useFetch from '../hooks/useFetch'
import { Link, navigate } from '../router'
import { getPatient, getAllDoctors, updatePatient, uploadPatientPhoto, deletePatientPhoto } from '../services/api'
import { calculateAge, doctorLabel, maskCpf } from '../utils/format'
import { UserIcon, CalendarIcon, IdCardIcon, StethoscopeIcon, NoteIcon, SaveIcon, AlertIcon } from '../components/Icons'

const SEX_OPTIONS = ['Masculino', 'Feminino', 'Outro'].map(value => ({ value, label: value }))
const today = new Date().toISOString().slice(0, 10)

export default function PatientEdit({ patientId }) {
  const { data: patient, loading, error, reload } = useFetch(signal => getPatient(patientId, signal), [patientId])
  const doctors = useFetch(getAllDoctors)
  const [form, setForm] = useState<any>(null)
  const [photo, setPhoto] = useState<any>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (loading) return <div className="page"><StateMessage kind="loading">Carregando dados do paciente…</StateMessage></div>
  if (error) return <div className="page"><StateMessage kind="error" onRetry={reload}>{error}</StateMessage></div>
  if (!patient) return null

  const values = form || {
    name: patient.name || '', birth_date: patient.birth_date || '', sex: patient.sex || 'Masculino',
    cpf: patient.cpf || '', doctor_id: patient.doctor_id || '', history: patient.history ?? patient.observations ?? '',
  }
  const set = (key: string, value: string) => setForm(old => ({ ...(old || values), [key]: value }))
  const age = calculateAge(values.birth_date)

  async function submit(event) {
    event.preventDefault()
    const errors: Record<string, string> = {}
    if (values.name.trim().length < 2) errors.name = 'Nome inválido: informe pelo menos 2 caracteres.'
    if (!values.birth_date || age === null || age < 0 || age > 100) errors.birth_date = 'Data de nascimento/idade inválida. A idade deve estar entre 0 e 100 anos.'
    if (values.cpf.replace(/\D/g, '').length !== 11) errors.cpf = 'CPF inválido: informe os 11 dígitos.'
    if (!values.doctor_id) errors.doctor_id = 'Selecione o médico responsável.'
    setFieldErrors(errors); setMessage('')
    if (Object.keys(errors).length) return
    setSaving(true)
    try {
      await updatePatient(patientId, { name: values.name.trim(), birth_date: values.birth_date, sex: values.sex, age, cpf: values.cpf.replace(/\D/g, ''), history: values.history.trim() || null, doctor_id: values.doctor_id })
      if (photo) await uploadPatientPhoto(patientId, photo)
      else if (removePhoto) await deletePatientPhoto(patientId)
      navigate(`/patients/${patientId}`)
    } catch (err) { setMessage(err.message); setFieldErrors(err.fields || {}); setSaving(false) }
  }

  return <>
    <Topbar backTo={`/patients/${patientId}`} crumbs={[{ label: 'Pacientes', to: '/patients' }, { label: patient.name, to: `/patients/${patientId}` }, { label: 'Atualizar' }]} />
    <form className="page" onSubmit={submit} noValidate>
      <PageTitle icon={UserIcon} title="Atualizar paciente" subtitle="Edite os dados, substitua ou remova a foto de perfil." />
      <section className="card form-card">
        {message && <div className="alert alert--error" role="alert"><AlertIcon size={18}/>{message}</div>}
        <div className="field"><span className="field__label">Foto de perfil</span>
          <ProfilePhotoPicker name={values.name} kind="patient" file={photo} onChange={f => {setPhoto(f); setRemovePhoto(false)}} photoPath={removePhoto ? null : patient.photo_path} onRemovePhoto={() => {setRemovePhoto(true); setPhoto(null)}} />
          {removePhoto && <span className="field__hint">A foto atual será excluída ao salvar.</span>}
        </div>
        <div className="field"><label className="field__label">Nome completo<input className="plain-input" value={values.name} onChange={e => set('name',e.target.value)} /></label>{fieldErrors.name && <span className="field__error">{fieldErrors.name}</span>}</div>
        <div className="form-row">
          <div className="field"><label className="field__label">Nascimento<input className="plain-input" type="date" min="1900-01-01" max={today} value={values.birth_date} onChange={e => set('birth_date',e.target.value)} /></label>{fieldErrors.birth_date && <span className="field__error">{fieldErrors.birth_date}</span>}</div>
          <div className="field"><span className="field__label">Idade calculada</span><div className="input input--readonly">{age ?? '—'} anos</div></div>
        </div>
        <div className="field"><span className="field__label">Sexo</span><Segmented name="sex" label="Sexo" options={SEX_OPTIONS} value={values.sex} onChange={v => set('sex',v)} /></div>
        <div className="field"><label className="field__label">CPF<input className="plain-input" value={values.cpf} onChange={e => set('cpf',maskCpf(e.target.value))} /></label>{fieldErrors.cpf && <span className="field__error">{fieldErrors.cpf}</span>}</div>
        <div className="field"><label className="field__label">Médico responsável<select className="plain-input" value={values.doctor_id} onChange={e => set('doctor_id',e.target.value)}><option value="">Selecione…</option>{(doctors.data || []).map(d => <option key={d.id} value={d.id}>{doctorLabel(d)}</option>)}</select></label>{fieldErrors.doctor_id && <span className="field__error">{fieldErrors.doctor_id}</span>}</div>
        <div className="field"><label className="field__label">Histórico / observações<textarea className="plain-input" rows={4} value={values.history} onChange={e => set('history',e.target.value)} /></label></div>
      </section>
      <div className="form-actions"><Link className="button" to={`/patients/${patientId}`}>Cancelar</Link><button className="button button--primary" disabled={saving}><SaveIcon size={18}/>{saving ? 'Salvando…' : 'Salvar alterações'}</button></div>
    </form>
  </>
}
