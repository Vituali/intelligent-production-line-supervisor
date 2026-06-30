import { useRef, useEffect } from 'react'
import { Chart, registerables } from 'chart.js'
import { useMetricsStore } from '../../store/metrics-store'
import { Card } from '../ui/Card'
import { TrendingUp } from 'lucide-react'

Chart.register(...registerables)

export function ProductionChart() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef = useRef<Chart | null>(null)
  const history = useMetricsStore(s => s.history)

  useEffect(() => {
    if (!canvasRef.current) return

    if (chartRef.current) {
      chartRef.current.destroy()
    }

    const ctx = canvasRef.current.getContext('2d')
    if (!ctx) return

    const tooltipEl = document.createElement('div')
    tooltipEl.style.display = 'none'
    document.body.appendChild(tooltipEl)

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: history.map(() => ''),
        datasets: [
          {
            label: 'OEE %',
            data: history.map(h => h.oee),
            borderColor: '#059669',
            backgroundColor: (ctx) => {
              const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 180)
              gradient.addColorStop(0, 'rgba(5, 150, 105, 0.15)')
              gradient.addColorStop(1, 'rgba(5, 150, 105, 0)')
              return gradient
            },
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHitRadius: 20,
            borderWidth: 1.5,
            yAxisID: 'y',
          },
          {
            label: 'Throughput',
            data: history.map(h => h.throughput),
            borderColor: '#d97706',
            backgroundColor: (ctx) => {
              const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 180)
              gradient.addColorStop(0, 'rgba(217, 119, 6, 0.1)')
              gradient.addColorStop(1, 'rgba(217, 119, 6, 0)')
              return gradient
            },
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHitRadius: 20,
            borderWidth: 1.5,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300, easing: 'easeOutQuart' },
        interaction: {
          intersect: false,
          mode: 'index',
        },
        plugins: {
          legend: {
            align: 'end',
            labels: {
              color: '#71717a',
              font: { family: 'Fira Code, monospace', size: 9 },
              boxWidth: 12,
              boxHeight: 2,
              padding: 12,
            },
          },
          tooltip: {
            backgroundColor: '#18181b',
            titleFont: { family: 'Fira Code, monospace', size: 10 },
            bodyFont: { family: 'Fira Code, monospace', size: 10 },
            borderColor: 'rgba(255,255,255,0.06)',
            borderWidth: 1,
            padding: 8,
            cornerRadius: 8,
          },
        },
        scales: {
          x: { display: false },
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: 'rgba(255,255,255,0.03)' },
            border: { display: false },
            ticks: {
              color: '#52525b',
              font: { family: 'Fira Code, monospace', size: 9 },
              padding: 6,
            },
          },
          y1: {
            position: 'right',
            beginAtZero: true,
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: '#52525b',
              font: { family: 'Fira Code, monospace', size: 9 },
              padding: 6,
            },
          },
        },
      },
    })

    return () => {
      chartRef.current?.destroy()
      tooltipEl.remove()
    }
  }, [history])

  return (
    <Card title="Histórico" icon={<TrendingUp size={14} />}>
      <div className="h-44">
        <canvas ref={canvasRef} />
      </div>
    </Card>
  )
}
