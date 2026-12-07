


export function parseDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}


export function formatDate(isoDate) {
  if (!isoDate) return '—'
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}


export function calculateAge(isoDate, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || '')) return null
  const birth = parseDate(isoDate)
  if (Number.isNaN(birth.getTime()) || birth > today) return null

  let age = today.getFullYear() - birth.getFullYear()
  const hadBirthday =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate())
  if (!hadBirthday) age -= 1
  return age
}


export function formatDateTime(isoDateTime) {
  if (!isoDateTime) return '—'
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(isoDateTime)
  const date = new Date(hasZone ? isoDateTime : `${isoDateTime}Z`)
  if (Number.isNaN(date.getTime())) return '—'

  const day = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date)
  return `${day} às ${time}`
}


export function maskCpf(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}


export function formatConfidence(confidence) {
  return `${(confidence * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`
}


export function doctorLabel(doctor) {
  if (!doctor) return '—'
  return `${doctor.title} ${doctor.name}`
}


export function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}
