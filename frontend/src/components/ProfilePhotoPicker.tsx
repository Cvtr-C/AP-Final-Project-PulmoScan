import { useEffect, useState } from 'react'
import Avatar from './Avatar'
import { getPhotoUrl } from '../services/api'

const MAX_PHOTO_SIZE = 10 * 1024 * 1024

interface ProfilePhotoPickerProps {
  name: string
  kind?: 'patient' | 'doctor'
  file: File | null
  onChange: (file: File | null) => void
  photoPath?: string | null
  onRemovePhoto?: () => void
}

export default function ProfilePhotoPicker({
  name,
  kind = 'patient',
  file,
  onChange,
  photoPath,
  onRemovePhoto,
}: ProfilePhotoPickerProps) {
  const [preview, setPreview] = useState('')
  const existingUrl = getPhotoUrl(photoPath)

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function handleFile(event) {
    const selected = event.target.files?.[0] ?? null
    if (!selected) return

    if (!['image/jpeg', 'image/png'].includes(selected.type)) {
      window.alert('Formato inválido. Selecione uma imagem JPG ou PNG.')
      event.target.value = ''
      return
    }
    if (selected.size > MAX_PHOTO_SIZE) {
      window.alert('A imagem ultrapassa o limite de 10 MB.')
      event.target.value = ''
      return
    }

    onChange(selected)
    event.target.value = ''
  }

  return (
    <div className="profile-photo-picker">
      {preview ? (
        <img className="profile-photo-picker__preview" src={preview} alt={`Prévia da foto de ${name || 'perfil'}`} />
      ) : existingUrl ? (
        <img className="profile-photo-picker__preview" src={existingUrl} alt={`Foto de ${name || 'perfil'}`} />
      ) : (
        <Avatar name={name || 'Perfil'} size="xl" kind={kind} />
      )}

      <div className="profile-photo-picker__body">
        <label className="button button--outline button--small">
          {photoPath || file ? 'Trocar imagem' : 'Escolher foto'}
          <input type="file" accept="image/png,image/jpeg" onChange={handleFile} />
        </label>
        <span className="field__hint">JPG ou PNG • até 10 MB • enquadramento central automático</span>
        {file && (
          <button
            type="button"
            className="plain-link profile-photo-picker__remove"
            onClick={() => onChange(null)}
          >
            Cancelar nova imagem
          </button>
        )}
        {photoPath && onRemovePhoto && (
          <button
            type="button"
            className="plain-link profile-photo-picker__remove"
            onClick={onRemovePhoto}
          >
            Excluir foto atual
          </button>
        )}
      </div>
    </div>
  )
}
