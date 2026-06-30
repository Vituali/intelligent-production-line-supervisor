import { useMetricsStore } from '../../store/metrics-store'
import { Card } from '../ui/Card'
import { Gauge } from 'lucide-react'

export function OEEIndicator() {
  const oee = useMetricsStore(s => s.current.oee)

  const getColor = (val: number) => {
    if (val >= 85) return { stroke: '#059669', label: 'Mundo Classe', glow: 'rgba(5,150,105,0.15)' }
    if (val >= 60) return { stroke: '#d97706', label: 'Aceitável', glow: 'rgba(217,119,6,0.15)' }
    return { stroke: '#dc2626', label: 'Crítico', glow: 'rgba(220,38,38,0.15)' }
  }

  const config = getColor(oee)
  const radius = 54
  const stroke = 6
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (oee / 100) * circumference

  return (
    <Card className="flex flex-col items-center justify-center" icon={<Gauge size={14} />}>
      <div className="relative">
        <svg width={130} height={130} viewBox="0 0 130 130">
          <defs>
            <filter id="oee-glow">
              <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor={config.stroke} floodOpacity="0.3" />
            </filter>
          </defs>
          <circle cx="65" cy="65" r={radius} fill="none" stroke="#18181b" strokeWidth={stroke} />
          <circle
            cx="65" cy="65" r={radius}
            fill="none" stroke={config.stroke}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 65 65)"
            className="transition-all duration-700 ease-out"
            style={{ filter: `drop-shadow(0 0 6px ${config.glow})` }}
          />
          <text x="65" y="58" textAnchor="middle" fill="white" fontSize="28" fontFamily="Fira Code, monospace" fontWeight="700" className="tabular-nums">{oee}%</text>
          <text x="65" y="78" textAnchor="middle" fill={config.stroke} fontSize="10" fontFamily="Fira Sans, sans-serif" fontWeight="500" letterSpacing="2">{config.label}</text>
        </svg>
      </div>
    </Card>
  )
}
