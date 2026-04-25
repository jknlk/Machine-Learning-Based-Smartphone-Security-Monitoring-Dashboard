import { useEffect, useState } from 'react'
import { Smartphone, Battery, MapPin, Clock } from 'lucide-react'
import api from '../api/axios'

const DeviceMonitor = () => {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/devices')
      .then(res => setDevices(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const timeAgo = (date) => {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000)
    if (diff < 60) return 'Just now'
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
    return `${Math.floor(diff / 3600)} hours ago`
  }

  const handleAction = async (id, action) => {
    if (action === 'lock') {
      await api.put(`/devices/${id}`, { status: 'alert' })
      setDevices(prev => prev.map(d => d._id === id ? { ...d, status: 'alert' } : d))
      alert('Device locked remotely!')
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-500 text-lg">Loading devices...</div>
    </div>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Device Monitor</h1>
        <button className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors">
          + Add Device
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {devices.map((device) => (
          <div key={device._id} className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className={`h-2 ${
              device.status === 'online' ? 'bg-green-500' :
              device.status === 'alert' ? 'bg-red-500' : 'bg-gray-400'
            }`} />

            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-primary p-3 rounded-lg">
                    <Smartphone className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{device.name}</h3>
                    <p className="text-sm text-gray-500">{device.os}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  device.status === 'online' ? 'bg-green-100 text-green-700' :
                  device.status === 'alert' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {device.status}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2 text-gray-600">
                  <Battery size={18} />
                  <span className="text-sm">Battery: {device.battery}%</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2 ml-2">
                    <div
                      className={`h-2 rounded-full ${device.battery > 50 ? 'bg-green-500' : device.battery > 20 ? 'bg-yellow-500' : 'bg-red-500'}`}
                      style={{ width: `${device.battery}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin size={18} />
                  <span className="text-sm">{device.location}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock size={18} />
                  <span className="text-sm">Last seen: {timeAgo(device.lastSeen)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500">Security Score</span>
                <span className={`font-bold text-lg ${
                  device.securityScore >= 80 ? 'text-green-600' :
                  device.securityScore >= 60 ? 'text-yellow-600' : 'text-red-600'
                }`}>{device.securityScore}%</span>
              </div>

              {device.alerts > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <p className="text-red-700 text-sm font-medium">
                    {device.alerts} active alert{device.alerts > 1 ? 's' : ''}
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                <button className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium">
                  View Details
                </button>
                <button
                  onClick={() => handleAction(device._id, 'lock')}
                  className="flex-1 bg-primary text-white py-2 rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                >
                  Remote Lock
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DeviceMonitor
