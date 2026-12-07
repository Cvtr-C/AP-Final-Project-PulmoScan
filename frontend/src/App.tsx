import { useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Patients from './pages/Patients'
import Dashboard from './pages/Dashboard'
import PatientNew from './pages/PatientNew'
import PatientDetail from './pages/PatientDetail'
import PatientEdit from './pages/PatientEdit'
import Doctors from './pages/Doctors'
import DoctorNew from './pages/DoctorNew'
import DoctorEdit from './pages/DoctorEdit'
import { useRoute } from './router'


function renderPage(parts) {
  const [section, second] = parts

  if (!section || section === 'dashboard') return <Dashboard />

  if (section === 'patients' && second === 'new') return <PatientNew />
  if (section === 'patients' && second === 'edit' && parts[2]) return <PatientEdit patientId={parts[2]} />
  if (section === 'patients' && second) return <PatientDetail key={second} patientId={second} />
  if (section === 'doctors' && second === 'new') return <DoctorNew />
  if (section === 'doctors' && second === 'edit' && parts[2]) return <DoctorEdit doctorId={parts[2]} />
  if (section === 'doctors') return <Doctors selectedId={second} />
  return <Patients />
}

export default function App() {
  const path = useRoute()
  const parts = path.split('/').filter(Boolean)
  const section = parts[0] === 'doctors' ? 'doctors' : parts[0] === 'patients' ? 'patients' : 'dashboard'

  
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [section, parts[1] === 'new', parts[1] && parts[1] !== 'new' && section === 'patients'])

  return (
    <div className="app-layout">
      <Sidebar section={section} />
      <main className="app-main">{renderPage(parts)}</main>
    </div>
  )
}
