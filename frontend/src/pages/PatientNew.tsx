import { useState } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import Segmented from '../components/Segmented'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import useFetch from '../hooks/useFetch'
import { Link, navigate } from '../router'
import { createPatient, getAllDoctors, uploadPatientPhoto } from '../services/api'
import { calculateAge, doctorLabel, maskCpf } from '../utils/format'
import {
  UserPlusIcon,
  UsersIcon,
  UserIcon,
  CalendarIcon,
  IdCardIcon,
  StethoscopeIcon,
  NoteIcon,
  SaveIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ClipboardIcon,
  AlertIcon,
} from '../components/Icons'

const MAX_HISTORY = 1000 
const MAX_AGE = 100 


const SEX_OPTIONS = ['Masculino', 'Feminino', 'Outro'].map((value) => ({ value, label: value }))

const today = new Date().toISOString().slice(0, 10)

function isValidCpf(cpf: string) {
  const digits = cpf.split('').map(Number)
  const calculate = (length) => {
    const sum = digits.slice(0, length).reduce((total, digit, index) => total + digit * (length + 1 - index), 0)
    const remainder = (sum * 10) % 11
    return remainder === 10 ? 0 : remainder
  }
  return calculate(9) === digits[9] && calculate(10) === digits[10]
}

function validate(form: any, age: number | null): Record<string, string> {
  const errors: Record<string, string> = {}
  if (form.name.trim().length < 2) errors.name = 'Informe o nome completo.'
  if (!form.birth_date) errors.birth_date = 'Informe a data de nascimento.'
  else if (age === null) errors.birth_date = 'Data de nascimento inválida.'
  else if (age < 0) errors.birth_date = 'A data de nascimento não pode estar no futuro.'
  else if (age > MAX_AGE) errors.birth_date = `Idade inválida: o limite é ${MAX_AGE} anos.`
  const cpfDigits = form.cpf.replace(/\D/g, '')
  if (cpfDigits.length !== 11) errors.cpf = 'CPF inválido: informe os 11 dígitos.'
  else if (/^(\d)\1{10}$/.test(cpfDigits) || !isValidCpf(cpfDigits)) errors.cpf = 'CPF inválido: confira os dígitos verificadores.'
  if (!form.doctor_id) errors.doctor_id = 'Selecione o médico responsável.'
  return errors
}

function Field({ label, error, required = true, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label">
        <span>
          {label} {required && <span className="field__required">*</span>}
        </span>
        {children}
      </label>
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}

export default function PatientNew() {
  const [form, setForm] = useState<{ name: string; birth_date: string; sex: string; cpf: string; doctor_id: string; history: string }>({
    name: '',
    birth_date: '',
    sex: 'Masculino',
    cpf: '',
    doctor_id: '',
    history: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  const doctors = useFetch(getAllDoctors)
  const age = calculateAge(form.birth_date)

  const setField = (field: string, value: string) => setForm((previous) => ({ ...previous, [field]: value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const foundErrors = validate(form, age)
    setErrors(foundErrors)
    setSubmitError(null)
    if (Object.keys(foundErrors).length > 0) return

    setSaving(true)
    try {
      const created = await createPatient({
        name: form.name.trim(),
        birth_date: form.birth_date,
        sex: form.sex,
        age,
        cpf: form.cpf.replace(/\D/g, ''),
        history: form.history.trim() || null,
        doctor_id: form.doctor_id,
      })
      if (photoFile) {
        try { await uploadPatientPhoto(created.id, photoFile) }
        catch (photoError) { window.alert(`Paciente cadastrado, mas a foto não foi enviada: ${photoError.message}`) }
      }
      navigate(`/patients/${created.id}`)
    } catch (error) {
      setSubmitError(error.message)
      setErrors((previous) => ({ ...previous, ...(error.fields || {}) }))
      setSaving(false)
    }
  }

  return (
    <>
      <Topbar
        backTo="/patients"
        crumbs={[{ label: 'Pacientes', to: '/patients' }, { label: 'Cadastrar Paciente' }]}
      />
      <form className="page" onSubmit={handleSubmit} noValidate>
        <PageTitle
          icon={UserPlusIcon}
          title="Cadastrar Paciente"
          subtitle="Preencha as informações do novo paciente."
        />

        <div className="form-layout">
          <section className="card form-card">
            {submitError && (
              <div className="alert alert--error" role="alert">
                <AlertIcon size={20} />
                {submitError}
              </div>
            )}

            <h2 className="section-bar">
              <UsersIcon size={20} /> Informações Pessoais
            </h2>
            <div className="field">
              <span className="field__label">Foto de perfil</span>
              <ProfilePhotoPicker name={form.name} kind="patient" file={photoFile} onChange={setPhotoFile} />
            </div>

            <Field label="Nome completo" error={errors.name}>
              <span className="input">
                <UserIcon size={18} />
                <input
                  type="text"
                  placeholder="Ex.: João Pedro da Silva"
                  value={form.name}
                  maxLength={100}
                  onChange={(event) => setField('name', event.target.value)}
                />
              </span>
            </Field>

            <div className="form-row form-row--3">
              <Field label="Data de nascimento" error={errors.birth_date}>
                <span className="input">
                  <CalendarIcon size={18} />
                  <input
                    type="date"
                    value={form.birth_date}
                    min="1900-01-01"
                    max={today}
                    onChange={(event) => setField('birth_date', event.target.value)}
                  />
                </span>
              </Field>

              <Field label="Idade" required={false}>
                <span className="input input--readonly">
                  <CalendarIcon size={18} />
                  <input
                    type="text"
                    readOnly
                    tabIndex={-1}
                    value={age === null ? '-- anos' : `${age} anos`}
                  />
                </span>
              </Field>

              <div className="field">
                <span className="field__label">
                  Sexo <span className="field__required">*</span>
                </span>
                <Segmented
                  name="sex"
                  label="Sexo"
                  options={SEX_OPTIONS}
                  value={form.sex}
                  onChange={(value) => setField('sex', value)}
                />
              </div>
            </div>

            <div className="form-row">
              <Field label="CPF" error={errors.cpf}>
                <span className="input">
                  <IdCardIcon size={18} />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={form.cpf}
                    onChange={(event) => setField('cpf', maskCpf(event.target.value))}
                  />
                </span>
              </Field>
            </div>

            <h2 className="section-bar">
              <StethoscopeIcon size={20} /> Informações Clínicas
            </h2>

            <div className="form-row">
              <Field label="Médico responsável" error={errors.doctor_id}>
                <span className="input">
                  <StethoscopeIcon size={18} />
                  <select
                    value={form.doctor_id}
                    disabled={doctors.loading || Boolean(doctors.error)}
                    onChange={(event) => setField('doctor_id', event.target.value)}
                  >
                    <option value="">
                      {doctors.loading ? 'Carregando médicos…' : 'Selecione um médico...'}
                    </option>
                    {(doctors.data ?? []).map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctorLabel(doctor)} ({doctor.credential})
                      </option>
                    ))}
                  </select>
                </span>
                {doctors.error && <span className="field__error">{doctors.error}</span>}
                {!doctors.loading && !doctors.error && doctors.data?.length === 0 && (
                  <span className="field__hint">
                    Nenhum médico cadastrado. <Link to="/doctors/new">Cadastrar médico</Link>
                  </span>
                )}
              </Field>

              <Field label="Histórico / Observações" required={false}>
                <span className="input input--textarea">
                  <NoteIcon size={18} />
                  <textarea
                    rows={4}
                    placeholder="Ex.: Comorbidades, sintomas, histórico relevante..."
                    maxLength={MAX_HISTORY}
                    value={form.history}
                    onChange={(event) => setField('history', event.target.value)}
                  />
                </span>
                <span className="field__counter">
                  {form.history.length} / {MAX_HISTORY}
                </span>
              </Field>
            </div>
          </section>

          <aside className="card info-panel">
            <div className="info-panel__hero">
              <ClipboardIcon size={64} />
              <h3>Novo Paciente</h3>
              <p>
                O paciente será adicionado ao sistema e ficará disponível para registro de análises.
              </p>
            </div>
            <ul className="check-list">
              {['Dados pessoais', 'Médico responsável', 'Histórico clínico'].map((item) => (
                <li key={item}>
                  <CheckCircleIcon size={20} />
                  {item}
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <div className="form-actions">
          <Link to="/patients" className="button button--large">
            <ArrowLeftIcon size={18} />
            Cancelar
          </Link>
          <button type="submit" className="button button--primary button--large" disabled={saving}>
            <SaveIcon size={18} />
            {saving ? 'Salvando…' : 'Cadastrar Paciente'}
          </button>
        </div>
      </form>
    </>
  )
}

