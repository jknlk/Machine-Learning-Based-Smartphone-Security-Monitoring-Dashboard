import { useEffect, useState } from 'react'
import { X, Download, Trash2, AlertTriangle } from 'lucide-react'
import api from '../api/axios'

const IntruderEvidence = () => {
  const [captures,  setCaptures]  = useState([])
  const [selected,  setSelected]  = useState(null)
  const [filter,    setFilter]    = useState('all')
  const [loading,   setLoading]   = useState(true)
  const [stats,     setStats]     = useState({})

  useEffect(() => {
    Promise.all([api.get('/intruder'), api.get('/intruder/stats')])
      .then(([c, s]) => { setCaptures(c.data); setStats(s.data) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'all' ? captures : captures.filter(c => c.status === filter)

  const handleDelete = async (id) => {
    await api.delete(`/intruder/${id}`)
    setCaptures(prev => prev.filter(c => c._id !== id))
    if (selected?._id === id) setSelected(null)
    api.get('/intruder/stats').then(r => setStats(r.data))
  }

  const handleDownload = (imageUrl, name) => {
    const a = document.createElement('a')
    a.href = imageUrl
    a.download = `intruder_${name}_${Date.now()}.jpg`
    a.click()
  }

  const getStatusStyle = (s) => ({
    intruder: { bg: 'bg-red-100 text-red-700',   border: 'border-red-300',   icon: '🚨' },
    owner:    { bg: 'bg-green-100 text-green-700', border: 'border-green-300', icon: '✅' },
    unknown:  { bg: 'bg-gray-100 text-gray-600',  border: 'border-gray-300',  icon: '❓' }
  }[s] || { bg: 'bg-gray-100 text-gray-600', border: 'border-gray-300', icon: '❓' })

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading evidence...</div>

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Intruder Photo Evidence</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Captures', value: stats.total    || 0, color: 'bg-blue-50  text-blue-700'  },
          { label: 'Intruders',      value: stats.intruders || 0, color: 'bg-red-50   text-red-700'   },
          { label: 'Owner Verified', value: stats.owners   || 0, color: 'bg-green-50 text-green-700' },
          { label: 'Unknown',        value: stats.unknown  || 0, color: 'bg-gray-50  text-gray-700'  },
        ].map((s, i) => (
          <div key={i} className={`p-4 rounded-xl text-center ${s.color}`}>
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
        {['all', 'intruder', 'owner', 'unknown'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg capitalize transition-colors ${
              filter === f ? 'bg-primary text-white' : 'border border-gray-300 hover:bg-gray-50'
            }`}>{f === 'all' ? `All (${captures.length})` : f}</button>
        ))}
      </div>

      {/* Evidence Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center text-gray-400">
          <p className="text-5xl mb-4">📷</p>
          <p>No captures found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((capture) => {
            const style = getStatusStyle(capture.status)
            return (
              <div key={capture._id}
                className={`bg-white rounded-xl shadow-md overflow-hidden border-2 ${style.border} cursor-pointer hover:shadow-lg transition-shadow`}
                onClick={() => setSelected(capture)}>
                <div className="relative">
                  <img src={capture.imageUrl} alt="capture"
                    className="w-full h-44 object-cover bg-gray-200" />
                  <div className="absolute top-2 left-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${style.bg}`}>
                      {style.icon} {capture.status.toUpperCase()}
                    </span>
                  </div>
                  {capture.confidence > 0 && (
                    <div className="absolute top-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded-full">
                      {capture.confidence}%
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="font-medium text-sm truncate">{capture.deviceName}</p>
                  <p className="text-xs text-gray-500 mt-1">{new Date(capture.timestamp).toLocaleString()}</p>
                  <p className="text-xs text-gray-400 truncate">{capture.location}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold">Evidence Detail</h2>
                  <span className={`inline-block mt-1 px-3 py-1 rounded-full text-sm font-semibold ${getStatusStyle(selected.status).bg}`}>
                    {getStatusStyle(selected.status).icon} {selected.status.toUpperCase()}
                  </span>
                </div>
                <button onClick={() => setSelected(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                  <X size={24} />
                </button>
              </div>

              {/* Image */}
              <img src={selected.imageUrl} alt="Evidence"
                className="w-full rounded-xl mb-4 border" />

              {/* Details */}
              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                {[
                  { label: 'Device',        value: selected.deviceName },
                  { label: 'Confidence',    value: `${selected.confidence}%` },
                  { label: 'Face Detected', value: selected.faceDetected ? 'Yes' : 'No' },
                  { label: 'Face Match',    value: selected.faceMatch ? 'Owner ✅' : 'Unknown ❌' },
                  { label: 'Location',      value: selected.location },
                  { label: 'Timestamp',     value: new Date(selected.timestamp).toLocaleString() },
                ].map((item, i) => (
                  <div key={i} className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-gray-500 text-xs mb-1">{item.label}</p>
                    <p className="font-medium">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* GPS if available */}
              {selected.latitude && (
                <div className="bg-blue-50 p-3 rounded-lg text-sm mb-4">
                  <p className="text-blue-700 font-medium">📍 GPS Coordinates</p>
                  <p className="text-blue-600">{selected.latitude}, {selected.longitude}</p>
                </div>
              )}

              {/* Intruder warning */}
              {selected.status === 'intruder' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex gap-3">
                  <AlertTriangle className="text-red-500 flex-shrink-0" size={20} />
                  <div>
                    <p className="font-semibold text-red-800">Intruder Alert</p>
                    <p className="text-sm text-red-600">This person was not recognized as the device owner. A security alert has been triggered and the owner has been notified.</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button onClick={() => handleDownload(selected.imageUrl, selected.deviceName)}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-white py-2 rounded-lg hover:bg-blue-600">
                  <Download size={18} /> Download
                </button>
                <button onClick={() => handleDelete(selected._id)}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200">
                  <Trash2 size={18} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default IntruderEvidence
