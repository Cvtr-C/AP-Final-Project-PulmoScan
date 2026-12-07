import type { ExamResult } from '../types'

import { CheckCircleIcon, VirusIcon } from './Icons'
import { formatConfidence } from '../utils/format'


export default function ResultBadge({ result, confidence }: { result: ExamResult; confidence: number }) {
  const positive = result === 'COVID-19'
  const ResultIcon = positive ? VirusIcon : CheckCircleIcon

  return (
    <div className={`result-badge ${positive ? 'result-badge--positive' : 'result-badge--negative'}`}>
      <strong>
        <ResultIcon size={22} />
        {result}
      </strong>
      <span>
        Confiança: <b>{formatConfidence(confidence)}</b>
      </span>
    </div>
  )
}
