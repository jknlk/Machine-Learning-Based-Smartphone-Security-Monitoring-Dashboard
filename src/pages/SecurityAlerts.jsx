import { useEffect, useState } from 'react'
import { AlertTriangle, Camera, MapPin, Clock, X, FileText } from 'lucide-react'
import api from '../api/axios'

const SecurityAlerts = () => {
  const [alerts, setAlerts]         = useState([])
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [reportAlert, setReportAlert]     = useState(null)
  const [reportLogs, setReportLogs]       = useState([])
  const [filter, setFilter]         = useState('all')
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    const params = filter !== 'all' ? { severity: filter } : {}
    api.get('/alerts', { params })
      .then(res => setAlerts(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [filter])

  const handleStatusChange = async (id, status) => {
    await api.put(`/alerts/${id}`, { status })
    setAlerts(prev => prev.map(a => a._id === id ? { ...a, status } : a))
  }

  const openReport = async (alert) => {
    setReportAlert(alert)
    try {
      const { data } = await api.get('/logs', { params: { device: alert.deviceName } })
      setReportLogs(data.slice(0, 6))
    } catch { setReportLogs([]) }
  }

  const printReport = () => window.print()

  const getSeverityColor = (s) => ({
    high:   'bg-red-100 text-red-700 border-red-200',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    low:    'bg-blue-100 text-blue-700 border-blue-200'
  }[s] || 'bg-gray-100 text-gray-700')

  const formatTime = (d) => new Date(d).toLocaleString()

  const recommendations = {
    'Unauthorized Access':   ['Lock device remotely immediately', 'Capture additional camera evidence', 'Notify emergency contacts', 'Track device GPS location'],
    'SIM Card Change':       ['Block old SIM with carrier', 'Lock device remotely', 'Change account passwords', 'Report to authorities'],
    'Failed Authentication': ['Enable stricter biometric lock', 'Review recent access logs', 'Check for brute-force patterns', 'Increase ML sensitivity'],
    'Unusual Behavior':      ['Monitor device for 24 hours', 'Review behavioral baseline', 'Retrain ML model if needed', 'Check app usage patterns'],
    'Power Off Attempt':     ['Stealth mode is active', 'Continue background monitoring', 'Alert emergency contacts', 'Prepare for device recovery'],
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-500 text-lg">Loading alerts...</div>
    </div>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Security Alerts</h1>
        <div className="flex gap-2">
          {['all', 'high', 'medium', 'low'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg capitalize transition-colors ${
                filter === f ? 'bg-primary text-white' : 'border border-gray-300 hover:bg-gray-50'
              }`}>{f}</button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {alerts.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center text-gray-500">No alerts found</div>
        )}

        {alerts.map((alert) => (
          <div key={alert._id} className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className={`h-1 ${alert.severity === 'high' ? 'bg-red-500' : alert.severity === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'}`} />
            <div className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className={`p-3 rounded-lg flex-shrink-0 ${alert.severity === 'high' ? 'bg-red-100' : alert.severity === 'medium' ? 'bg-yellow-100' : 'bg-blue-100'}`}>
                  <AlertTriangle className={alert.severity === 'high' ? 'text-red-600' : alert.severity === 'medium' ? 'text-yellow-600' : 'text-blue-600'} size={24} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="text-xl font-semibold">{alert.type}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getSeverityColor(alert.severity)}`}>{alert.severity.toUpperCase()}</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${alert.status === 'active' ? 'bg-red-50 text-red-600' : alert.status === 'resolved' ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-600'}`}>{alert.status}</span>
                  </div>
                  <p className="text-gray-600 mb-3">{alert.description}</p>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1"><Clock size={16} /><span>{formatTime(alert.timestamp)}</span></div>
                    <div className="flex items-center gap-1"><MapPin size={16} /><span>{alert.location}</span></div>
                    <span className="font-medium">Device: {alert.deviceName}</span>
                    <span className="font-medium text-primary">ML Confidence: {alert.confidence}%</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 flex-wrap">
                {alert.imageUrl && (
                  <button onClick={() => setSelectedAlert(alert)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                    <Camera size={18} /> View Evidence
                  </button>
                )}
                <button onClick={() => openReport(alert)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
                  <FileText size={18} /> Incident Report
                </button>
                {alert.status === 'active' && (
                  <>
                    <button onClick={() => handleStatusChange(alert._id, 'resolved')}
                      className="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors">Resolve</button>
                    <button onClick={() => handleStatusChange(alert._id, 'dismissed')}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">Dismiss</button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Evidence Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold">Evidence — {selectedAlert.type}</h2>
                <button onClick={() => setSelectedAlert(null)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={24} /></button>
              </div>
              <img src={selectedAlert.imageUrl} alt="Evidence" className="w-full rounded-lg mb-4" />
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Device:</span> {selectedAlert.deviceName}</p>
                <p><span className="font-medium">Time:</span> {formatTime(selectedAlert.timestamp)}</p>
                <p><span className="font-medium">Location:</span> {selectedAlert.location}</p>
                <p><span className="font-medium">ML Confidence:</span> {selectedAlert.confidence}%</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Incident Report Modal */}
      {reportAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-auto" id="incident-report">
            <div className="p-8">
              {/* Report Header */}
              <div className="flex justify-between items-start mb-6 pb-4 border-b-2 border-gray-200">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Incident Report</h2>
                  <p className="text-gray-500 text-sm mt-1">SecurePhone Security Monitor — Auto Generated</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={printReport}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 text-sm font-medium">
                    🖨️ Print / Save PDF
                  </button>
                  <button onClick={() => setReportAlert(null)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={24} /></button>
                </div>
              </div>

              {/* Alert Details */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-3 text-gray-800">Alert Details</h3>
                <div className="bg-gray-50 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Type:</span> <span className="font-medium">{reportAlert.type}</span></div>
                  <div><span className="text-gray-500">Severity:</span> <span className={`font-semibold ${reportAlert.severity === 'high' ? 'text-red-600' : reportAlert.severity === 'medium' ? 'text-yellow-600' : 'text-blue-600'}`}>{reportAlert.severity.toUpperCase()}</span></div>
                  <div><span className="text-gray-500">Status:</span> <span className="font-medium capitalize">{reportAlert.status}</span></div>
                  <div><span className="text-gray-500">ML Confidence:</span> <span className="font-medium">{reportAlert.confidence}%</span></div>
                  <div><span className="text-gray-500">Location:</span> <span className="font-medium">{reportAlert.location}</span></div>
                  <div><span className="text-gray-500">Timestamp:</span> <span className="font-medium">{formatTime(reportAlert.timestamp)}</span></div>
                  <div className="col-span-2"><span className="text-gray-500">Description:</span> <span className="font-medium">{reportAlert.description}</span></div>
                </div>
              </div>

              {/* Device Info */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-3 text-gray-800">Device Information</h3>
                <div className="bg-gray-50 rounded-lg p-4 text-sm">
                  <p><span className="text-gray-500">Device Name:</span> <span className="font-medium">{reportAlert.deviceName}</span></p>
                </div>
              </div>

              {/* Evidence */}
              {reportAlert.imageUrl && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3 text-gray-800">Captured Evidence</h3>
                  <img src={reportAlert.imageUrl} alt="Evidence" className="w-full max-h-48 object-cover rounded-lg border" />
                </div>
              )}

              {/* Related Logs Timeline */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-3 text-gray-800">Event Timeline</h3>
                <div className="space-y-2">
                  {reportLogs.length === 0 && <p className="text-gray-400 text-sm">No related logs found</p>}
                  {reportLogs.map((log, i) => (
                    <div key={i} className="flex gap-3 items-start text-sm">
                      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${log.status === 'critical' ? 'bg-red-500' : log.status === 'warning' ? 'bg-yellow-500' : 'bg-blue-400'}`} />
                      <div>
                        <span className="font-medium">{log.event}</span>
                        <span className="text-gray-400 ml-2">{formatTime(log.timestamp)}</span>
                        <p className="text-gray-500">{log.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommendations */}
              <div className="mb-4">
                <h3 className="text-lg font-semibold mb-3 text-gray-800">Recommended Actions</h3>
                <ul className="space-y-2">
                  {(recommendations[reportAlert.type] || ['Monitor device', 'Review logs', 'Contact support']).map((r, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <span className="text-primary font-bold">{i + 1}.</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t pt-4 text-xs text-gray-400 text-center">
                Report generated on {new Date().toLocaleString()} — SecurePhone Security Monitor
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SecurityAlerts
