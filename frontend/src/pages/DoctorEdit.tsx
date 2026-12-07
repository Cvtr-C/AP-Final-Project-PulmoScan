import { useState } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import ProfilePhotoPicker from '../components/ProfilePhotoPicker'
import StateMessage from '../components/StateMessage'
import Segmented from '../components/Segmented'
import useFetch from '../hooks/useFetch'
import { Link, navigate } from '../router'
import { getDoctor, updateDoctor, uploadDoctorPhoto, deleteDoctorPhoto } from '../services/api'
import { UserIcon, CalendarIcon, SaveIcon, AlertIcon } from '../components/Icons'

const TITLES = [{value:'Dr.',label:'Dr.'},{value:'Dra.',label:'Dra.'}]
export default function DoctorEdit({ doctorId }) {
  const { data: doctor, loading, error, reload } = useFetch(signal => getDoctor(doctorId, signal), [doctorId])
  const [form, setForm] = useState<any>(null)
  const [photo, setPhoto] = useState<any>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  if (loading) return <div className="page"><StateMessage kind="loading">Carregando médico…</StateMessage></div>
  if (error) return <div className="page"><StateMessage kind="error" onRetry={reload}>{error}</StateMessage></div>
  if (!doctor) return null
  const values = form || { name: doctor.name, age: String(doctor.age), title: doctor.title, specialty: doctor.specialization || '', bio: doctor.presentation || '' }
  const set = (key: string, value: string) => setForm(old => ({...(old || values),[key]:value}))
  async function submit(e) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (values.name.trim().length < 2) found.name = 'Nome inválido: informe pelo menos 2 caracteres.'
    if (values.specialty.trim().length < 2) found.specialty = 'Informe uma especialidade com pelo menos 2 caracteres.'
    const age = Number(values.age)
    if (!Number.isInteger(age) || age < 21 || age > 99) found.age = 'Idade inválida: deve estar entre 21 e 99 anos.'
    setErrors(found); setMessage('')
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      await updateDoctor(doctorId, {
        name: values.name.trim(),
        age,
        title: values.title,
        specialization: values.specialty.trim(),
        presentation: values.bio.trim() || null,
      })
      if (photo) await uploadDoctorPhoto(doctorId,photo)
      else if (removePhoto) await deleteDoctorPhoto(doctorId)
      navigate(`/doctors/${doctorId}`)
    } catch(err) { setMessage(err.message); setErrors(err.fields || {}); setSaving(false) }
  }
  return <>
    <Topbar backTo={`/doctors/${doctorId}`} crumbs={[{label:'Médicos',to:'/doctors'},{label:doctor.name,to:`/doctors/${doctorId}`},{label:'Atualizar'}]} />
    <form className="page" onSubmit={submit} noValidate>
      <PageTitle icon={UserIcon} title="Atualizar médico" subtitle="Edite os dados e gerencie a foto de perfil."/>
      <section className="card form-card">
        {message && <div className="alert alert--error" role="alert"><AlertIcon size={18}/>{message}</div>}
        <div className="field"><span className="field__label">Foto de perfil</span>
          <ProfilePhotoPicker name={values.name} kind="doctor" file={photo} onChange={f=>{setPhoto(f);setRemovePhoto(false)}} photoPath={removePhoto ? null : doctor.photo_path} onRemovePhoto={()=>{setRemovePhoto(true);setPhoto(null)}}/>
          {removePhoto && <span className="field__hint">A foto atual será excluída ao salvar.</span>}
        </div>
        <div className="field"><label className="field__label">Nome completo<input className="plain-input" value={values.name} onChange={e=>set('name',e.target.value)}/></label>{errors.name && <span className="field__error">{errors.name}</span>}</div>
        <div className="form-row">
          <div className="field"><span className="field__label">Título</span><Segmented name="title" label="Título" options={TITLES} value={values.title} onChange={v=>set('title',v)}/></div>
          <div className="field"><label className="field__label">Idade<input className="plain-input" type="number" min="21" max="99" value={values.age} onChange={e=>set('age',e.target.value)}/></label>{errors.age && <span className="field__error">{errors.age}</span>}</div>
        </div>
        <div className={`field${errors.specialty ? ' field--error' : ''}`}><label className="field__label">Especialidade médica <span className="field__required">*</span><input className="plain-input" type="text" maxLength={200} placeholder="Ex.: Radiologia e diagnóstico por imagem" value={values.specialty || ''} onChange={e=>set('specialty',e.target.value)}/></label>{errors.specialty && <span className="field__error">{errors.specialty}</span>}</div>
        <div className="field"><label className="field__label">Breve apresentação profissional<textarea className="plain-input doctor-bio-input" rows={4} maxLength={1500} placeholder="Descreva brevemente a atuação e experiência profissional." value={values.bio || ''} onChange={e=>set('bio',e.target.value)}/></label><span className="field__counter">{(values.bio || '').length}/1500 caracteres</span></div>
        <p className="field__hint">A credencial continua sendo gerada e mantida automaticamente pelo sistema.</p>
      </section>
      <div className="form-actions"><Link className="button" to={`/doctors/${doctorId}`}>Cancelar</Link><button className="button button--primary" disabled={saving}><SaveIcon size={18}/>{saving?'Salvando…':'Salvar alterações'}</button></div>
    </form>
  </>
}
