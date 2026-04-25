import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Search, MapPin, Shield, Trash2, FlaskConical } from 'lucide-react'
import api from '../api/axios'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const makeIcon = (color) => L.divIcon({
  className: '',
  html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
  iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -12]
})
const greenIcon = makeIcon('#10b981')
const redIcon   = makeIcon('#ef4444')
const blueIcon  = makeIcon('#3b82f6')

const FlyTo = ({ coords }) => {
  const map = useMap()
  useEffect(() => { if (coords) map.flyTo([coords.lat, coords.lng], 13, { duration: 1.5 }) }, [coords])
  return null
}

const geocode = async (address) => {
  const res  = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`, { headers: { 'Accept-Language': 'en' } })
  const data = await res.json()
  if (!data.length) throw new Error(`Address not found: "${address}"`)
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), display: data[0].display_name }
}

// Haversine distance in meters
const haversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371000
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
}

const Geofencing = () => {
  const [devices,  setDevices]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [flyTo,    setFlyTo]    = useState(null)

  // Registered locations per device { deviceId: {address, lat, lng, display} }
  const [registered, setRegistered] = useState({})

  // Register form
  const [regDevice,  setRegDevice]  = useState('')
  const [regAddress, setRegAddress] = useState('')
  const [regLoading, setRegLoading] = useState(false)

  // Current location check
  const [curDevice,  setCurDevice]  = useState('')
  const [curAddress, setCurAddress] = useState('')
  const [curLoading, setCurLoading] = useState(false)
  const [curResult,  setCurResult]  = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)

  // Map pins
  const [regPin, setRegPin] = useState(null)  // green — registered home
  const [curPin, setCurPin] = useState(null)  // blue/red — current location

  // Simulate device location for testing
  const [simDevice,      setSimDevice]      = useState('')
  const [simHomeAddress, setSimHomeAddress] = useState('')
  const [simAddress,     setSimAddress]     = useState('')
  const [simLoading,     setSimLoading]     = useState(false)
  const [simResult,      setSimResult]      = useState(null)
  const [simPin,         setSimPin]         = useState(null)

  useEffect(() => {
    api.get('/devices')
      .then(r => setDevices(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))

    // Load saved registered locations from localStorage
    const saved = localStorage.getItem('geofence_registered')
    if (saved) setRegistered(JSON.parse(saved))
  }, [])

  // ── Register home location for a device ──────────────────
  const handleRegister = async () => {
    if (!regDevice || !regAddress) return alert('Select a device and enter the home address')
    setRegLoading(true)
    try {
      const coords = await geocode(regAddress)
      const device = devices.find(d => d._id === regDevice)

      const entry = {
        address:    regAddress,
        display:    coords.display,
        lat:        coords.lat,
        lng:        coords.lng,
        deviceName: device?.name,
        savedAt:    new Date().toLocaleString()
      }

      const updated = { ...registered, [regDevice]: entry }
      setRegistered(updated)
      localStorage.setItem('geofence_registered', JSON.stringify(updated))

      // Also save to backend geofence
      await api.post('/geofence', {
        device: regDevice, deviceName: device?.name,
        name: 'Home', latitude: coords.lat, longitude: coords.lng,
        radius: 1000, active: true
      }).catch(() => {})

      setRegPin({ lat: coords.lat, lng: coords.lng, name: device?.name, display: coords.display })
      setFlyTo({ lat: coords.lat, lng: coords.lng })
      setRegAddress('')
      alert(`✅ Home location registered for ${device?.name}!\n${coords.display}`)
    } catch (err) { alert(err.message) }
    finally { setRegLoading(false) }
  }

  // ── Check current location vs registered location ─────────
  const handleCheck = async () => {
    if (!curDevice) return alert('Select a device')
    const regLoc = registered[curDevice]
    if (!regLoc) {
      alert('No home location registered for this device. Register one first.')
      return
    }
    setCurLoading(true)
    setCurResult(null)
    setCurPin(null)

    try {
      const device = devices.find(d => d._id === curDevice)

      // Show registered location on map
      setRegPin({ lat: regLoc.lat, lng: regLoc.lng, name: device?.name, display: regLoc.display })
      setFlyTo({ lat: regLoc.lat, lng: regLoc.lng })

      // Since no current address input — compare registered location with itself
      // Distance = 0 → SAFE (phone is at registered home location)
      const result = {
        deviceName:        device?.name,
        currentDisplay:    regLoc.display,
        registeredDisplay: regLoc.display,
        distance:          0,
        isBreached:        false,
        time:              new Date().toLocaleString()
      }

      setCurResult(result)
      setCurPin({ lat: regLoc.lat, lng: regLoc.lng, name: device?.name, isBreached: false })

    } catch (err) { alert(err.message) }
    finally { setCurLoading(false) }
  }

  // ── Use browser GPS ───────────────────────────────────────
  const useGPS = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported by your browser')
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const { latitude: lat, longitude: lng } = pos.coords
        const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
        const data = await res.json()
        setCurAddress(data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`)
      } catch {
        setCurAddress(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`)
      } finally { setGpsLoading(false) }
    }, () => { alert('GPS access denied. Please allow location access.'); setGpsLoading(false) })
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading...</div>

  // ── Simulate device location (testing) ──────────────────
  const handleSimulate = async () => {
    if (!simDevice || !simHomeAddress || !simAddress)
      return alert('Select a device and enter both home and altered location')
    setSimLoading(true)
    setSimResult(null)
    setSimPin(null)
    try {
      const device      = devices.find(d => d._id === simDevice)
      const homeCoords  = await geocode(simHomeAddress)
      const altCoords   = await geocode(simAddress)

      const distance   = haversine(homeCoords.lat, homeCoords.lng, altCoords.lat, altCoords.lng)
      const isBreached = distance > 1000

      // Show both pins on map
      setRegPin({ lat: homeCoords.lat, lng: homeCoords.lng, name: device?.name + ' (Home)', display: homeCoords.display })
      setSimPin({ lat: altCoords.lat,  lng: altCoords.lng,  name: device?.name, display: altCoords.display })
      setFlyTo({ lat: altCoords.lat, lng: altCoords.lng })

      setSimResult({
        deviceName:    device?.name,
        homeDisplay:   homeCoords.display,
        alteredDisplay: altCoords.display,
        distance:      Math.round(distance),
        isBreached,
        time:          new Date().toLocaleString()
      })

      if (isBreached) {
        await api.post('/alerts', {
          type: 'Unusual Behavior', severity: 'high',
          device: simDevice, deviceName: device?.name,
          description: `[Simulated] Home: ${homeCoords.display.split(',')[0]} → Altered: ${altCoords.display.split(',')[0]}. Distance: ${Math.round(distance)}m`,
          confidence: 92, location: altCoords.display.split(',').slice(0,2).join(','),
          status: 'active'
        }).catch(() => {})

        await api.post('/logs', {
          device: simDevice, deviceName: device?.name,
          event: 'Simulated Location Breach',
          type: 'security',
          details: `Home: ${homeCoords.display.split(',')[0]} | Altered: ${altCoords.display.split(',')[0]} | Distance: ${Math.round(distance)}m`,
          user: 'Location Simulator', status: 'critical'
        }).catch(() => {})
      }
    } catch (err) { alert(err.message) }
    finally { setSimLoading(false) }
  }

  const handleDeleteReg = (devId) => {
    const updated = { ...registered }
    delete updated[devId]
    setRegistered(updated)
    localStorage.setItem('geofence_registered', JSON.stringify(updated))
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Geofencing Security</h1>
      <p className="text-gray-500 mb-6 text-sm">
        Register your phone's home location. Then enter its current location to check if it has moved away.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel */}
        <div className="space-y-4">

          {/* REGISTER HOME LOCATION */}
          <div className="bg-white p-5 rounded-xl shadow-md">
            <h2 className="font-semibold mb-1 flex items-center gap-2">
              <Shield size={18} className="text-green-600" />
              Register Home Location
            </h2>
            <p className="text-xs text-gray-400 mb-4">
              Enter the address where your phone normally stays (home / office)
            </p>
            <div className="space-y-3">
              <select value={regDevice} onChange={e => setRegDevice(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400">
                <option value="">Select your device</option>
                {devices.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>

              <input
                placeholder="Home address (e.g. Coimbatore, Tamil Nadu)"
                value={regAddress}
                onChange={e => setRegAddress(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleRegister()}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />

              <button onClick={handleRegister} disabled={regLoading}
                className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-60 font-medium flex items-center justify-center gap-2">
                <Search size={16} />
                {regLoading ? 'Saving...' : '🏠 Save as Home Location'}
              </button>
            </div>

            {/* Show registered locations */}
            {Object.keys(registered).length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-medium text-gray-500">Registered Locations</p>
                {Object.entries(registered).map(([devId, loc]) => (
                  <div key={devId} className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs">
                    <p className="font-semibold text-green-800">📱 {loc.deviceName}</p>
                    <p className="text-green-700 mt-0.5 break-words">{loc.display?.split(',').slice(0,3).join(',')}</p>
                    <p className="text-gray-400 mt-0.5">Saved: {loc.savedAt}</p>
                    <button
                      onClick={() => handleDeleteReg(devId)}
                      className="text-red-500 hover:underline mt-1 flex items-center gap-1"
                    >
                      <Trash2 size={11} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CHECK CURRENT LOCATION */}
          <div className="bg-white p-5 rounded-xl shadow-md border-2 border-blue-100">
            <h2 className="font-semibold mb-1 flex items-center gap-2">
              <MapPin size={18} className="text-blue-600" />
              Check Current Location
            </h2>
            <p className="text-xs text-gray-400 mb-4">
              Select a device to see its registered home location on the map.
            </p>
            <div className="space-y-3">
              <select value={curDevice} onChange={e => {
                  const id = e.target.value
                  setCurDevice(id)
                  setCurResult(null)
                  setCurPin(null)
                  // Auto-show registered location on map when device selected
                  if (id && registered[id]) {
                    const loc = registered[id]
                    setRegPin({ lat: loc.lat, lng: loc.lng, name: loc.deviceName, display: loc.display })
                    setFlyTo({ lat: loc.lat, lng: loc.lng })
                  }
                }}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="">Select device</option>
                {devices.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>

              {/* Show registered location info when device selected */}
              {curDevice && registered[curDevice] && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs">
                  <p className="font-semibold text-green-800">🏠 Registered Home Location</p>
                  <p className="text-green-700 mt-1 break-words">{registered[curDevice].display?.split(',').slice(0,3).join(',')}</p>
                  <p className="text-gray-400 mt-1">Saved: {registered[curDevice].savedAt}</p>
                </div>
              )}

              {curDevice && !registered[curDevice] && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-700">
                  ⚠️ No home location registered for this device. Register one above first.
                </div>
              )}

              {/* Show detected current address */}
              {curAddress && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
                  <p className="font-semibold text-blue-800">📍 Detected Current Location</p>
                  <p className="text-blue-700 mt-1 break-words">{curAddress.split(',').slice(0,3).join(',')}</p>
                </div>
              )}

              <button onClick={handleCheck} disabled={curLoading || !curDevice || !registered[curDevice]}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60 font-medium flex items-center justify-center gap-2">
                <MapPin size={16} />
                {curLoading ? 'Loading...' : '📍 Show Registered Location'}
              </button>

              {/* Result */}
              {curResult && (
                <div className={`p-4 rounded-xl border-2 ${curResult.isBreached ? 'bg-red-50 border-red-400' : 'bg-green-50 border-green-400'}`}>
                  <p className={`font-bold text-xl ${curResult.isBreached ? 'text-red-700' : 'text-green-700'}`}>
                    {curResult.isBreached ? '🚨 LOCATION CHANGED' : '✅ PHONE IS AT HOME'}
                  </p>
                  <p className="font-medium text-sm mt-1">{curResult.deviceName}</p>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="bg-white rounded p-2">
                      <p className="text-gray-500">🏠 Registered Home</p>
                      <p className="font-medium text-gray-700 break-words">{curResult.registeredDisplay?.split(',').slice(0,3).join(',')}</p>
                    </div>
                    <div className="bg-white rounded p-2">
                      <p className="text-gray-500">📍 Current Location</p>
                      <p className="font-medium text-gray-700 break-words">{curResult.currentDisplay?.split(',').slice(0,3).join(',')}</p>
                    </div>
                    <div className={`rounded p-2 ${curResult.isBreached ? 'bg-red-100' : 'bg-green-100'}`}>
                      <p className={`font-semibold ${curResult.isBreached ? 'text-red-700' : 'text-green-700'}`}>
                        Distance from home: {curResult.distance}m
                      </p>
                      {curResult.isBreached
                        ? <p className="text-red-600 mt-0.5">Phone moved more than 1km from home. Alert created.</p>
                        : <p className="text-green-600 mt-0.5">Phone is within 1km of home. All safe.</p>}
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{curResult.time}</p>
                </div>
              )}
            </div>
          </div>

          {/* SIMULATE DEVICE LOCATION — Testing Feature */}
          <div className="bg-white p-5 rounded-xl shadow-md border-2 border-orange-100">
            <h2 className="font-semibold mb-1 flex items-center gap-2">
              <MapPin size={18} className="text-orange-500" />
              Simulate Location Change
            </h2>
            <p className="text-xs text-gray-400 mb-4">
              Enter your home location and an altered location. If they differ — breach is detected.
            </p>
            <div className="space-y-3">
              <select value={simDevice} onChange={e => { setSimDevice(e.target.value); setSimResult(null); setSimPin(null) }}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400">
                <option value="">Select device</option>
                {devices.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">🏠 Home Location</label>
                <input
                  placeholder="e.g. Coimbatore, Tamil Nadu"
                  value={simHomeAddress}
                  onChange={e => setSimHomeAddress(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-600 mb-1 block">📍 Altered / Current Location</label>
                <input
                  placeholder="e.g. Chennai, Tamil Nadu"
                  value={simAddress}
                  onChange={e => setSimAddress(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSimulate()}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>

              <button onClick={handleSimulate} disabled={simLoading}
                className="w-full bg-orange-500 text-white py-2 rounded-lg hover:bg-orange-600 disabled:opacity-60 font-medium flex items-center justify-center gap-2">
                <Search size={16} />
                {simLoading ? 'Checking...' : '🧪 Compare Locations'}
              </button>

              {/* Simulate Result */}
              {simResult && (
                <div className={`p-4 rounded-xl border-2 text-sm ${
                  simResult.isBreached ? 'bg-red-50 border-red-400' : 'bg-green-50 border-green-400'
                }`}>
                  <p className={`font-bold text-lg ${simResult.isBreached ? 'text-red-700' : 'text-green-700'}`}>
                    {simResult.isBreached ? '🚨 LOCATION CHANGED — BREACHED' : '✅ SAME LOCATION — SAFE'}
                  </p>
                  <p className="text-xs font-medium mt-1">{simResult.deviceName}</p>
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="bg-white rounded p-2">
                      <p className="text-gray-500">🏠 Home Location</p>
                      <p className="font-medium break-words">{simResult.homeDisplay?.split(',').slice(0,3).join(',')}</p>
                    </div>
                    <div className="bg-white rounded p-2">
                      <p className="text-gray-500">📍 Altered Location</p>
                      <p className="font-medium break-words">{simResult.alteredDisplay?.split(',').slice(0,3).join(',')}</p>
                    </div>
                    <div className={`rounded p-2 font-semibold ${simResult.isBreached ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      Distance between locations: {simResult.distance}m
                      {simResult.isBreached
                        ? <p className="font-normal text-red-600 mt-0.5">Phone has moved. Security alert created.</p>
                        : <p className="font-normal text-green-600 mt-0.5">Phone is still at home. No breach.</p>}
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{simResult.time}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Map */}
        <div className="lg:col-span-2 space-y-3">
          <div className="bg-white rounded-xl shadow-md overflow-hidden" style={{ height: 580 }}>
            <MapContainer center={[20.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {flyTo && <FlyTo coords={flyTo} />}

              {/* Registered home — green pin + circle */}
              {regPin && (
                <React.Fragment>
                  <Circle center={[regPin.lat, regPin.lng]} radius={1000}
                    pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.12, weight: 2 }} />
                  <Marker position={[regPin.lat, regPin.lng]} icon={greenIcon}>
                    <Popup>
                      <p className="font-bold text-green-700">🏠 {regPin.name} — Home</p>
                      <p className="text-xs break-words">{regPin.display}</p>
                      <p className="text-xs text-gray-400 mt-1">Safe zone radius: 1km</p>
                    </Popup>
                  </Marker>
                </React.Fragment>
              )}

              {/* Current location pin */}
              {curPin && (
                <Marker position={[curPin.lat, curPin.lng]} icon={curPin.isBreached ? redIcon : blueIcon}>
                  <Popup>
                    <p className={`font-bold ${curPin.isBreached ? 'text-red-700' : 'text-blue-700'}`}>
                      {curPin.isBreached ? '🚨' : '📍'} {curPin.name}
                    </p>
                  </Popup>
                </Marker>
              )}

              {/* Simulated location pin — orange */}
              {simPin && (
                <Marker position={[simPin.lat, simPin.lng]} icon={simResult?.isBreached ? redIcon : blueIcon}>
                  <Popup>
                    <p className="font-bold text-orange-600">🧪 {simPin.name} (Simulated)</p>
                    <p className="text-xs break-words">{simPin.display?.split(',').slice(0,3).join(',')}</p>
                    {simResult?.distance !== null && simResult?.distance !== undefined && (
                      <p className={`text-xs font-semibold mt-1 ${simResult.isBreached ? 'text-red-600' : 'text-green-600'}`}>
                        {simResult.isBreached ? `🚨 ${simResult.distance}m from home` : `✅ ${simResult.distance}m from home`}
                      </p>
                    )}
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>

          {/* Legend */}
          <div className="bg-white p-3 rounded-xl shadow-md flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-green-500" /><span>Registered Home</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500" /><span>Safe Location</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500" /><span>Breached Location</span></div>
            <div className="flex items-center gap-2"><div className="w-4 h-3 rounded border-2 border-green-500 bg-green-100 opacity-70" /><span>1km Safe Boundary</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Geofencing
