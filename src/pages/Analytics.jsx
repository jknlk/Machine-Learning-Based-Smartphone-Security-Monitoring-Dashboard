import { useEffect, useState } from 'react'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, BarElement, ArcElement,
  Title, Tooltip, Legend,
} from 'chart.js'
import api from '../api/axios'

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend
)

const Analytics = () => {
  const [confidenceChart, setConfidenceChart] = useState(null)
  const [alertTypesChart, setAlertTypesChart] = useState(null)
  const [weeklyChart, setWeeklyChart] = useState(null)
  const [deviceStatusChart, setDeviceStatusChart] = useState(null)
  const [alertStats, setAlertStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [confRes, alertTypesRes, weeklyRes, deviceStatusRes, alertStatsRes] = await Promise.all([
          api.get('/analytics/confidence'),
          api.get('/analytics/alert-types'),
          api.get('/analytics/weekly-events'),
          api.get('/analytics/device-status'),
          api.get('/alerts/stats')
        ])

        // Confidence chart
        const raw = confRes.data
        const deviceNames = [...new Set(raw.map(r => r.deviceName))]
        const weeks = [...new Set(raw.map(r => r.week))]
        const colors = [
          { border: 'rgb(59,130,246)', bg: 'rgba(59,130,246,0.1)' },
          { border: 'rgb(139,92,246)', bg: 'rgba(139,92,246,0.1)' },
          { border: 'rgb(16,185,129)', bg: 'rgba(16,185,129,0.1)' }
        ]
        setConfidenceChart({
          labels: weeks,
          datasets: deviceNames.map((name, i) => ({
            label: name,
            data: weeks.map(w => raw.find(r => r.deviceName === name && r.week === w)?.confidenceScore ?? null),
            borderColor: colors[i % colors.length].border,
            backgroundColor: colors[i % colors.length].bg,
            tension: 0.4
          }))
        })

        // Alert types chart
        const types = alertTypesRes.data
        setAlertTypesChart({
          labels: types.map(t => t._id),
          datasets: [{
            label: 'Alerts',
            data: types.map(t => t.count),
            backgroundColor: [
              'rgba(239,68,68,0.8)', 'rgba(245,158,11,0.8)',
              'rgba(139,92,246,0.8)', 'rgba(59,130,246,0.8)', 'rgba(16,185,129,0.8)'
            ]
          }]
        })

        // Weekly events chart
        const { days, data: wData } = weeklyRes.data
        setWeeklyChart({
          labels: days,
          datasets: [
            {
              label: 'Security Events',
              data: wData.map(d => d.securityEvents),
              backgroundColor: 'rgba(239,68,68,0.8)'
            },
            {
              label: 'Normal Events',
              data: wData.map(d => d.normalEvents),
              backgroundColor: 'rgba(16,185,129,0.8)'
            }
          ]
        })

        // Device status doughnut
        const ds = deviceStatusRes.data
        setDeviceStatusChart({
          labels: ['Secure', 'Warning', 'Critical'],
          datasets: [{
            data: [ds.secure, ds.warning, ds.critical],
            backgroundColor: [
              'rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)', 'rgba(239,68,68,0.8)'
            ]
          }]
        })

        setAlertStats(alertStatsRes.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const lineOptions = {
    responsive: true,
    plugins: { legend: { position: 'top' } },
    scales: { y: { beginAtZero: false, min: 75, max: 100 } }
  }
  const barOptions = { responsive: true, plugins: { legend: { position: 'top' } } }
  const doughnutOptions = { responsive: true, plugins: { legend: { position: 'bottom' } } }

  const metricCards = [
    { label: 'Total Alerts', value: alertStats.total ?? 0 },
    { label: 'Active Alerts', value: alertStats.active ?? 0 },
    { label: 'High Severity', value: alertStats.high ?? 0 },
    { label: 'Resolved', value: (alertStats.total ?? 0) - (alertStats.active ?? 0) }
  ]

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-500 text-lg">Loading analytics...</div>
    </div>
  )

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Analytics & Reports</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {metricCards.map((m, i) => (
          <div key={i} className="bg-white p-6 rounded-xl shadow-md">
            <p className="text-gray-500 text-sm mb-1">{m.label}</p>
            <p className="text-3xl font-bold">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-semibold mb-4">ML Confidence Score Trend</h2>
          {confidenceChart
            ? <Line data={confidenceChart} options={lineOptions} />
            : <p className="text-gray-400 text-center py-8">No data</p>}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-semibold mb-4">Alert Type Distribution</h2>
          {alertTypesChart
            ? <Bar data={alertTypesChart} options={barOptions} />
            : <p className="text-gray-400 text-center py-8">No data</p>}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-semibold mb-4">Weekly Event Activity</h2>
          {weeklyChart
            ? <Bar data={weeklyChart} options={barOptions} />
            : <p className="text-gray-400 text-center py-8">No data</p>}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-semibold mb-4">Device Security Status</h2>
          {deviceStatusChart
            ? <div className="flex justify-center"><div className="w-64"><Doughnut data={deviceStatusChart} options={doughnutOptions} /></div></div>
            : <p className="text-gray-400 text-center py-8">No data</p>}
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h2 className="text-xl font-semibold mb-4">Key Insights</h2>
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-green-50 rounded-lg">
            <span className="text-2xl">✅</span>
            <div>
              <p className="font-semibold text-green-900">Improved Detection Accuracy</p>
              <p className="text-sm text-green-700">ML model confidence has increased over the past weeks, indicating better behavioral pattern recognition.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
            <span className="text-2xl">📊</span>
            <div>
              <p className="font-semibold text-blue-900">Peak Activity Hours</p>
              <p className="text-sm text-blue-700">Most security events occur between 2 PM – 6 PM. Consider increasing monitoring sensitivity during these hours.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 bg-yellow-50 rounded-lg">
            <span className="text-2xl">⚠️</span>
            <div>
              <p className="font-semibold text-yellow-900">Active Alerts Require Attention</p>
              <p className="text-sm text-yellow-700">{alertStats.active} active alerts detected. Review and resolve them to maintain device security.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Analytics
