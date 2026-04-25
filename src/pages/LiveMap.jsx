import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api/axios'

// Fix default marker icons for Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Custom colored markers
const createIcon = (color) => L.divIcon({
  className: '',
  html: `<div style="
    width:20px;height:20px;border-radius:50%;
    background:${color};border:3px solid white;
    box-shadow:0 2px 6px rgba(0,0,0,0.4);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  popupAnchor: [0, -12]
})

const icons = {
  online:  createIcon('#10b981'),
  offline: createIcon('#6b7280'),
  alert:   createIcon('#ef4444')
}

// Hardcoded GPS coords matching seed locations
const locationCoords = {
  'New York, USA':      [40.7128, -74.0060],
  'Los Angeles, USA':   [34.0522, -118.2437],
  'Chicago, USA':       [41.8781, -87.6298],
  'Houston, USA':       [29.7604, -95.3698],
  'Phoenix, USA':       [33.4484, -112.0740],
  'Philadelphia, USA':  [39.9526, -75.1652],
  'San Antonio, USA':   [29.4241, -98.4936],
  'San Diego, USA':     [32.7157, -117.1611],
  'Dallas, USA':        [32.7767, -96.7970],
  'San Jose, USA':      [37.3382, -121.8863],
}

const LiveMap = () => {
  const [devices, setDevices] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/devices')
      .then(res => setDevices(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const getCoords = (location) =>
    locationCoords[location] || [39.5, -98.35] // default USA center

  const statusCounts = {
    online:  devices.filter(d => d.status === 'online').length,
    offline: devices.filter(d => d.status === 'offline').length,
    alert:   devices.filter(d => d.status === 'alert').length,
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-500 text-lg">Loading map...</div>
    </div>
  )

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Live Device Map</h1>

      {/* Status summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Online',  count: statusCounts.online,  color: 'bg-green-100 text-green-700',  dot: 'bg-green-500'  },
          { label: 'Offline', count: statusCounts.offline, color: 'bg-gray-100 text-gray-700',    dot: 'bg-gray-500'   },
          { label: 'Alert',   count: statusCounts.alert,   color: 'bg-red-100 text-red-700',      dot: 'bg-red-500'    },
        ].map(s => (
          <div key={s.label} className={`flex items-center gap-3 p-4 rounded-xl ${s.color}`}>
            <div className={`w-3 h-3 rounded-full ${s.dot}`} />
            <span className="font-semibold">{s.count} {s.label}</span>
          </div>
        ))}
      </div>

      {/* Map */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden" style={{ height: '520px' }}>
        <MapContainer
          center={[39.5, -98.35]}
          zoom={4}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {devices.map(device => {
            const coords = getCoords(device.location)
            return (
              <Marker
                key={device._id}
                position={coords}
                icon={icons[device.status] || icons.offline}
                eventHandlers={{ click: () => setSelected(device) }}
              >
                <Popup>
                  <div className="min-w-[180px]">
                    <p className="font-bold text-base mb-1">{device.name}</p>
                    <p className="text-sm text-gray-600">{device.os}</p>
                    <div className="mt-2 space-y-1 text-sm">
                      <p>📍 {device.location}</p>
                      <p>🔋 Battery: {device.battery}%</p>
                      <p>🛡️ Score: {device.securityScore}%</p>
                      <p>
                        Status:{' '}
                        <span className={`font-semibold ${
                          device.status === 'online'  ? 'text-green-600' :
                          device.status === 'alert'   ? 'text-red-600'   : 'text-gray-500'
                        }`}>{device.status}</span>
                      </p>
                    </div>
                  </div>
                </Popup>

                {/* Pulse ring for alert devices */}
                {device.status === 'alert' && (
                  <Circle
                    center={coords}
                    radius={80000}
                    pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.08, weight: 1 }}
                  />
                )}
              </Marker>
            )
          })}
        </MapContainer>
      </div>

      {/* Device list below map */}
      <div className="mt-6 bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Device Locations</h2>
        </div>
        <div className="divide-y">
          {devices.map(device => (
            <div
              key={device._id}
              className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 cursor-pointer"
              onClick={() => setSelected(device)}
            >
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  device.status === 'online'  ? 'bg-green-500' :
                  device.status === 'alert'   ? 'bg-red-500'   : 'bg-gray-400'
                }`} />
                <div>
                  <p className="font-medium">{device.name}</p>
                  <p className="text-sm text-gray-500">{device.location}</p>
                </div>
              </div>
              <div className="text-right text-sm text-gray-500">
                <p>Battery: {device.battery}%</p>
                <p>Score: {device.securityScore}%</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default LiveMap
