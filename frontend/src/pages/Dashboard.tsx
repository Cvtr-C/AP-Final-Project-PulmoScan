import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import Topbar from '../components/Topbar'
import PageTitle from '../components/PageTitle'
import StatCard from '../components/StatCard'
import StateMessage from '../components/StateMessage'
import { getAllExams } from '../services/api'
import { CheckCircleIcon, ExamIcon, LungsIcon, VirusIcon, AlertIcon } from '../components/Icons'
import '../styles/dashboard.css'

const MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.']
const isPositive = (result) => result === 'COVID-19'
const isNegative = (result) => result === 'Não COVID-19'
const formatNumber = (value) => value.toLocaleString('pt-BR')

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function DonutChart({ positive, negative, total }) {
  const positivePercent = total ? (positive / total) * 100 : 0
  return (
    <div className="dashboard-donut-wrap">
      <div
        className="dashboard-donut"
        style={{ '--positive-share': `${positivePercent}%` } as CSSProperties}
        role="img"
        aria-label={`${positive} exames com confirmação de COVID-19 e ${negative} sem confirmação`}
      >
        <div className="dashboard-donut__center">
          <strong>{formatNumber(total)}</strong>
          <span>exames</span>
        </div>
      </div>
      <div className="dashboard-legend">
        <div><i className="dashboard-legend__dot dashboard-legend__dot--positive" /><span>COVID-19</span><strong>{formatNumber(positive)}</strong></div>
        <div><i className="dashboard-legend__dot dashboard-legend__dot--negative" /><span>Não COVID-19</span><strong>{formatNumber(negative)}</strong></div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [selectedPeriod, setSelectedPeriod] = useState('current')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    getAllExams(controller.signal)
      .then(setExams)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Não foi possível carregar os indicadores.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload])

  const now = new Date()
  const currentMonth = monthKey(now)
  const availableMonths = useMemo(() => {
    const keys = new Set(exams.map((exam) => {
      if (!exam.created_at) return null
      const date = new Date(exam.created_at)
      return Number.isNaN(date.getTime()) ? null : monthKey(date)
    }).filter(Boolean))
    keys.add(currentMonth)
    return [...keys].sort((a, b) => b.localeCompare(a))
  }, [exams, currentMonth])

  const monthExams = useMemo(() => {
    if (selectedPeriod === 'all') return exams
    const targetMonth = selectedPeriod === 'current' ? currentMonth : selectedPeriod
    return exams.filter((exam) => {
      if (!exam.created_at) return false
      const date = new Date(exam.created_at)
      return !Number.isNaN(date.getTime()) && monthKey(date) === targetMonth
    })
  }, [exams, selectedPeriod, currentMonth])

  const positive = monthExams.filter((exam) => isPositive(exam.result)).length
  const negative = monthExams.filter((exam) => isNegative(exam.result)).length
  const classified = positive + negative
  const other = monthExams.length - classified
  const positiveRate = classified ? (positive / classified) * 100 : 0

  const monthlyTrend = useMemo(() => {
    const keys = selectedPeriod === 'all'
      ? availableMonths.slice().sort((a, b) => a.localeCompare(b))
      : Array.from({ length: 6 }, (_, index) => {
          const target = selectedPeriod === 'current' ? now : new Date(`${selectedPeriod}-01T12:00:00`)
          const date = new Date(target.getFullYear(), target.getMonth() - (5 - index), 1)
          return monthKey(date)
        })

    return keys.map((key) => {
      const [year, month] = key.split('-').map(Number)
      const date = new Date(year, month - 1, 1)
      const items = exams.filter((exam) => {
        if (!exam.created_at) return false
        const created = new Date(exam.created_at)
        return !Number.isNaN(created.getTime()) && monthKey(created) === key
      })
      return {
        key,
        label: selectedPeriod === 'all' ? `${MONTHS[date.getMonth()]} ${String(year).slice(-2)}` : MONTHS[date.getMonth()],
        total: items.length,
        positive: items.filter((exam) => isPositive(exam.result)).length,
        negative: items.filter((exam) => isNegative(exam.result)).length,
      }
    })
  }, [exams, selectedPeriod, availableMonths])
  const maxTrend = Math.max(1, ...monthlyTrend.map((item) => item.total))
  const selectedMonthKey = selectedPeriod === 'current' ? currentMonth : selectedPeriod
  const monthLabel = selectedPeriod === 'all'
    ? 'todo o período'
    : new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(`${selectedMonthKey}-01T12:00:00`))
  const periodLabel = selectedPeriod === 'all' ? 'Todos os períodos' : monthLabel

  return (
    <>
      <Topbar crumbs={[{ label: 'Visão geral' }]} />
      <div className="page dashboard-page">
        <PageTitle
          icon={LungsIcon}
          title="Visão geral"
          subtitle="Painel gerencial de exames e resultados do PulmoScan"
        />

        <div className="dashboard-period-row">
          <div className="dashboard-period"><span className="dashboard-period__dot" />Resumo de <strong>{periodLabel}</strong></div>
          <label className="dashboard-period-select-label" htmlFor="dashboard-period-select">Período</label>
          <select
            id="dashboard-period-select"
            className="dashboard-period-select"
            value={selectedPeriod}
            onChange={(event) => setSelectedPeriod(event.target.value)}
          >
            <option value="current">Mês atual</option>
            <option value="all">Todos os períodos</option>
            {availableMonths.filter((key) => key !== currentMonth).map((key) => {
              const [year, month] = key.split('-').map(Number)
              const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
              return <option key={key} value={key}>{label}</option>
            })}
          </select>
        </div>

        {error ? (
          <StateMessage kind="error" onRetry={() => setReload((value) => value + 1)}>{error}</StateMessage>
        ) : loading ? (
          <StateMessage kind="loading">Carregando indicadores dos exames…</StateMessage>
        ) : (
          <>
            <section className="stats-grid dashboard-stats" aria-label="Indicadores do mês">
              <StatCard label="Exames realizados no mês" value={formatNumber(monthExams.length)} icon={ExamIcon} tone="blue" />
              <StatCard label="Com confirmação de COVID-19" value={formatNumber(positive)} icon={VirusIcon} tone="teal" />
              <StatCard label="Sem confirmação de COVID-19" value={formatNumber(negative)} icon={CheckCircleIcon} tone="green" />
            </section>

            <section className="dashboard-grid">
              <article className="card dashboard-panel">
                <div className="dashboard-panel__heading">
                  <div><h2>Distribuição dos resultados</h2><p>Comparativo dos exames realizados neste mês</p></div>
                  <span className="dashboard-panel__tag">Mês atual</span>
                </div>
                {classified ? <DonutChart positive={positive} negative={negative} total={classified} /> : (
                  <div className="dashboard-empty"><ExamIcon size={30} /><strong>Sem resultados neste mês</strong><span>Quando houver exames classificados, a distribuição aparecerá aqui.</span></div>
                )}
                {other > 0 && <p className="dashboard-footnote"><AlertIcon size={15} /> {other} exame(s) sem uma das duas classificações esperadas não entraram no gráfico.</p>}
              </article>

              <article className="card dashboard-panel dashboard-summary">
                <div className="dashboard-panel__heading"><div><h2>Indicadores do mês</h2><p>Visão consolidada da operação</p></div></div>
                <div className="dashboard-summary__metric">
                  <span>Percentual de resultados COVID-19</span>
                  <strong>{positiveRate.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</strong>
                </div>
                <div className="dashboard-progress" aria-label={`${positiveRate.toFixed(1)}% dos resultados classificados são COVID-19`}>
                  <span style={{ width: `${positiveRate}%` }} />
                </div>
                <div className="dashboard-summary__rows">
                  <div><span>Resultados classificados</span><strong>{formatNumber(classified)}</strong></div>
                  <div><span>Total de exames no mês</span><strong>{formatNumber(monthExams.length)}</strong></div>
                  <div><span>Outros / não classificados</span><strong>{formatNumber(other)}</strong></div>
                </div>
                
              </article>
            </section>

            <section className="card dashboard-panel dashboard-trend">
              <div className="dashboard-panel__heading"><div><h2>Volume de exames</h2><p>{selectedPeriod === 'all' ? 'Histórico de todos os períodos cadastrados' : 'Comparativo dos últimos seis meses'}</p></div><span className="dashboard-panel__tag">{selectedPeriod === 'all' ? 'Visão global' : 'Histórico'}</span></div>
              <div className="dashboard-bars" role="img" aria-label="Gráfico de volume mensal de exames">
                {monthlyTrend.map((item, index) => (
                  <div className="dashboard-bars__item" key={`${item.label}-${index}`}>
                    <div className="dashboard-bars__value">{item.total}</div>
                    <div className="dashboard-bars__track"><div className="dashboard-bars__bar" style={{ height: `${item.total ? Math.max(5, (item.total / maxTrend) * 100) : 0}%`, background: item.total ? `linear-gradient(to top, var(--red) 0%, var(--red) ${(item.positive / item.total) * 100}%, var(--green) ${(item.positive / item.total) * 100}%, var(--green) ${((item.positive + item.negative) / item.total) * 100}%, #cbd5e1 ${((item.positive + item.negative) / item.total) * 100}%, #cbd5e1 100%)` : 'transparent' }} /></div>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
              <div className="dashboard-trend__legend"><span><i className="dashboard-legend__dot dashboard-legend__dot--positive" />COVID-19: {formatNumber(monthlyTrend.reduce((sum, item) => sum + item.positive, 0))}</span><span><i className="dashboard-legend__dot dashboard-legend__dot--negative" />Não COVID-19: {formatNumber(monthlyTrend.reduce((sum, item) => sum + item.negative, 0))}</span></div>
            </section>
          </>
        )}
      </div>
    </>
  )
}
