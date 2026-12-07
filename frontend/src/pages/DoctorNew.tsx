import { useState } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import Segmented from '../components/Segmented'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import { Link, navigate } from '../router'
import { createDoctor, uploadDoctorPhoto } from '../services/api'
import {
  StethoscopeIcon,
  UsersIcon,
  UserIcon,
  CalendarIcon,
  SaveIcon,
  AlertIcon,
} from '../components/Icons'


const MIN_AGE = 21
const MAX_AGE = 99

const TITLE_OPTIONS = [
  { value: 'Dr.', label: 'Dr.' },
  { value: 'Dra.', label: 'Dra.' },
]

export default function DoctorNew() {
  const [form, setForm] = useState<{ name: string; title: string; age: string; specialty: string; bio: string }>({ name: '', title: 'Dr.', age: '', specialty: '', bio: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  const setField = (field: string, value: string) => setForm((previous) => ({ ...previous, [field]: value }))

  function validate(): Record<string, string> {
    const found: Record<string, string> = {}
    if (form.name.trim().length < 2) found.name = 'Informe o nome completo.'
    if (form.specialty.trim().length < 2) found.specialty = 'Informe uma especialidade com pelo menos 2 caracteres.'
    const age = Number(form.age)
    if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
      found.age = `A idade deve estar entre ${MIN_AGE} e ${MAX_AGE} anos.`
    }
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    setSubmitError(null)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      
      const created = await createDoctor({
        name: form.name.trim(),
        title: form.title,
        specialization: form.specialty.trim(),
        presentation: form.bio.trim() || null,
        age: Number(form.age),
      })
      if (photoFile) {
        try { await uploadDoctorPhoto(created.id, photoFile) }
        catch (photoError) { window.alert(`Médico cadastrado, mas a foto não foi enviada: ${photoError.message}`) }
      }
      navigate(`/doctors/${created.id}`)
    } catch (error) {
      setSubmitError(error.message)
      setErrors((previous) => ({ ...previous, ...(error.fields || {}) }))
      setSaving(false)
    }
  }

  return (
    <>
      <Topbar
        backTo="/doctors"
        crumbs={[{ label: 'Médicos', to: '/doctors' }, { label: 'Cadastrar Médico' }]}
      />
      <form className="page" onSubmit={handleSubmit} noValidate>
        <PageTitle
          icon={StethoscopeIcon}
          title="Cadastrar Médico"
          subtitle="Adicione um novo médico ao sistema para gerenciar análises e pacientes."
        />

        <div className="form-layout form-layout--single">
          <section className="card form-card">
            {submitError && (
              <div className="alert alert--error" role="alert">
                <AlertIcon size={20} />
                {submitError}
              </div>
            )}

            <h2 className="card-heading card-heading--divider">
              <UsersIcon size={22} /> Dados do Médico
            </h2>
            <div className="field">
              <span className="field__label">Foto de perfil</span>
              <ProfilePhotoPicker name={form.name} kind="doctor" file={photoFile} onChange={setPhotoFile} />
            </div>

            <div className={`field${errors.name ? ' field--error' : ''}`}>
              <label className="field__label">
                <span>
                  Nome completo <span className="field__required">*</span>
                </span>
                <span className="input">
                  <UserIcon size={18} />
                  <input
                    type="text"
                    placeholder="Ex.: Juliana Oliveira Santos"
                    maxLength={200}
                    value={form.name}
                    onChange={(event) => setField('name', event.target.value)}
                  />
                </span>
              </label>
              {errors.name && <span className="field__error">{errors.name}</span>}
            </div>

            <div className="form-row">
              <div className="field">
                <span className="field__label">
                  Título <span className="field__required">*</span>
                </span>
                <Segmented
                  name="title"
                  label="Título"
                  options={TITLE_OPTIONS}
                  value={form.title}
                  onChange={(value) => setField('title', value)}
                />
              </div>

              <div className={`field${errors.age ? ' field--error' : ''}`}>
                <label className="field__label">
                  <span>
                    Idade <span className="field__required">*</span>
                  </span>
                  <span className="input">
                    <CalendarIcon size={18} />
                    <input
                      type="number"
                      inputMode="numeric"
                      min={MIN_AGE}
                      max={MAX_AGE}
                      placeholder={`${MIN_AGE} a ${MAX_AGE}`}
                      value={form.age}
                      onChange={(event) => setField('age', event.target.value)}
                    />
                  </span>
                </label>
                {errors.age && <span className="field__error">{errors.age}</span>}
              </div>
            </div>

            <div className={`field${errors.specialty ? ' field--error' : ''}`}>
              <label className="field__label">Especialidade médica <span className="field__required">*</span>
                <input className="plain-input" type="text" maxLength={200} placeholder="Ex.: Radiologia e diagnóstico por imagem" value={form.specialty} onChange={event => setField('specialty', event.target.value)} />
              </label>
              {errors.specialty && <span className="field__error">{errors.specialty}</span>}
              <span className="field__hint">Informe a área de atuação ou especialização do médico.</span>
            </div>

            <div className="field">
              <label className="field__label">Breve apresentação profissional
                <textarea className="plain-input doctor-bio-input" maxLength={1500} rows={4} placeholder="Ex.: Atua na avaliação de exames de tomografia torácica, com foco em diagnóstico por imagem e acompanhamento pulmonar." value={form.bio} onChange={event => setField('bio', event.target.value)} />
              </label>
              <span className="field__counter">{form.bio.length}/1500 caracteres</span>
            </div>
          </section>
        </div>

        <div className="form-actions">
          <Link to="/doctors" className="button button--large">
            Cancelar
          </Link>
          <button type="submit" className="button button--primary button--large" disabled={saving}>
            <SaveIcon size={18} />
            {saving ? 'Salvando…' : 'Cadastrar Médico'}
          </button>
        </div>
      </form>
    </>
  )
}
