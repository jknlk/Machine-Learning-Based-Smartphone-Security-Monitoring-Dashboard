import { useEffect, useState } from 'react'
import { Search, Download } from 'lucide-react'
import api from '../api/axios'

const ActivityLogs = () => {
  const [logs, setLogs] = useState([])
  const [search, setSearch] = useState('')
  const [filterDevice, setFilterDevice] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = {}
    if (search) params.search = search
    if (filterDevice !== 'all') params.device = filterDevice

    api.get('/logs', { params })
      .then(res => setLogs(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [search, filterDevice])

  const devices = ['all', ...new Set(logs.map(l => l.deviceName).filter(Boolean))]

  const getStatusColor = (status) => {
    switch (status) {
      case 'critical': return 'bg-red-100 text-red-700'
      case 'warning': return 'bg-yellow-100 text-yellow-700'
      case 'success': return 'bg-green-100 text-green-700'
      default: return 'bg-blue-100 text-blue-700'
    }
  }

  const getTypeIcon = (type) => ({
    security: '🔒', evidence: '📸', ml: '🤖',
    system: '⚙️', data: '📊', location: '📍', network: '🌐'
  }[type] || '📝')

  const handleExport = () => {
    const csv = [
      ['Timestamp', 'Device', 'Event', 'Details', 'Type', 'Status'],
      ...logs.map(l => [
        new Date(l.timestamp).toLocaleString(),
        l.deviceName, l.event, l.details, l.type, l.status
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'activity_logs.csv'
    a.click()
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-500 text-lg">Loading logs...</div>
    </div>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Activity Logs</h1>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600"
        >
          <Download size={18} />
          Export CSV
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-md mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <select
            value={filterDevice}
            onChange={(e) => setFilterDevice(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {devices.map(d => (
              <option key={d} value={d}>{d === 'all' ? 'All Devices' : d}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Time', 'Device', 'Event', 'Details', 'Type', 'Status'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-gray-700">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">{log.deviceName}</td>
                  <td className="px-6 py-4 text-sm font-medium">
                    <span className="mr-2">{getTypeIcon(log.type)}</span>{log.event}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">{log.details}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium">{log.type}</span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(log.status)}`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {logs.length === 0 && (
          <div className="text-center py-12 text-gray-500">No logs found</div>
        )}
      </div>

      <div className="mt-4 text-sm text-gray-500">Showing {logs.length} logs</div>
    </div>
  )
}

export default ActivityLogs
