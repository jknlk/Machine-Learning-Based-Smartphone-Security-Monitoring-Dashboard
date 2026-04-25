import { useEffect, useState } from 'react'
import { Shield, AlertTriangle, Activity, CheckCircle } from 'lucide-react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Title, Tooltip, Legend,
} from 'chart.js'
import api from '../api/axios'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

const Dashboard = () => {
  const [summary, setSummary] = useState({ totalDevices: 0, activeAlerts: 0, eventsToday: 0, avgConfidence: 0 })
  const [recentLogs, setRecentLogs] = useState([])
  const [confidenceData, setConfidenceData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, logsRes, confRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get('/logs'),
          api.get('/analytics/confidence')
        ])
        setSummary(summaryRes.data)
        setRecentLogs(logsRes.data.slice(0, 5))

        // Build chart data grouped by device
        const raw = confRes.data
        const deviceNames = [...new Set(raw.map(r => r.deviceName))]
        const weeks = [...new Set(raw.map(r => r.week))]
        const colors = [
          { border: 'rgb(59,130,246)', bg: 'rgba(59,130,246,0.1)' },
          { border: 'rgb(139,92,246)', bg: 'rgba(139,92,246,0.1)' },
          { border: 'rgb(16,185,129)', bg: 'rgba(16,185,129,0.1)' }
        ]

        setConfidenceData({
          labels: weeks,
          datasets: deviceNames.map((name, i) => ({
            label: name,
            data: weeks.map(w => {
              const entry = raw.find(r => r.deviceName === name && r.week === w)
              return entry ? entry.confidenceScore : null
            }),
            borderColor: colors[i % colors.length].border,
            backgroundColor: colors[i % colors.length].bg,
            tension: 0.4
          }))
        })
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const stats = [
    { label: 'Active Devices', value: summary.totalDevices, icon: Shield, color: 'bg-blue-500' },
    { label: 'Active Alerts', value: summary.activeAlerts, icon: AlertTriangle, color: 'bg-red-500' },
    { label: 'Events Today', value: summary.eventsToday, icon: Activity, color: 'bg-purple-500' },
    { label: 'Avg ML Confidence', value: `${summary.avgConfidence}%`, icon: CheckCircle, color: 'bg-green-500' },
  ]

  const chartOptions = {
    responsive: true,
    plugins: { legend: { position: 'top' } },
    scales: { y: { beginAtZero: false, min: 75, max: 100 } }
  }

  const getSeverityDot = (status) => {
    if (status === 'critical') return 'bg-red-500'
    if (status === 'warning') return 'bg-yellow-500'
    if (status === 'success') return 'bg-green-500'
    return 'bg-blue-400'
  }

  const timeAgo = (date) => {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000)
    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return `${Math.floor(diff / 3600)}h ago`
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-500 text-lg">Loading dashboard...</div>
    </div>
  )

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon
          return (
            <div key={i} className="bg-white p-6 rounded-xl shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-semibold mb-4">ML Confidence Trend</h2>
          {confidenceData
            ? <Line data={confidenceData} options={chartOptions} />
            : <p className="text-gray-400 text-center py-8">No data available</p>
          }
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-semibold mb-4">Recent Events</h2>
          <div className="space-y-4">
            {recentLogs.map((log) => (
              <div key={log._id} className="flex items-start gap-3 pb-4 border-b last:border-b-0">
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${getSeverityDot(log.status)}`} />
                <div className="flex-1">
                  <p className="font-medium">{log.event}</p>
                  <p className="text-sm text-gray-500">{log.deviceName} • {timeAgo(log.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
