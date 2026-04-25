import { useState, useEffect } from 'react'
import api from '../api/axios'

const defaultInput = {
  motion_intensity: 2.0,
  touch_frequency: 45.0,
  usage_hours: 4.5,
  unlock_attempts: 1.0,
  app_switches: 12.0,
  typing_speed: 55.0,
}

const fields = [
  { key: 'motion_intensity',  label: 'Motion Intensity',   min: 0,  max: 15,  step: 0.1, hint: 'Low=normal, High=suspicious' },
  { key: 'touch_frequency',   label: 'Touch Frequency',    min: 0,  max: 100, step: 1,   hint: 'Taps per minute' },
  { key: 'usage_hours',       label: 'Usage Hours/Day',    min: 0,  max: 24,  step: 0.5, hint: 'Daily screen time' },
  { key: 'unlock_attempts',   label: 'Unlock Attempts/hr', min: 0,  max: 20,  step: 0.5, hint: 'Failed unlock count' },
  { key: 'app_switches',      label: 'App Switches/hr',    min: 0,  max: 80,  step: 1,   hint: 'Rapid switching = suspicious' },
  { key: 'typing_speed',      label: 'Typing Speed',       min: 0,  max: 150, step: 1,   hint: 'Chars per minute' },
]

const MLAnalyzer = () => {
  const [inputs, setInputs] = useState(defaultInput)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [mlStatus, setMlStatus] = useState(null)
  const [devices, setDevices] = useState([])
  const [selectedDevice, setSelectedDevice] = useState('')

  useEffect(() => {
    api.get('/ml/health').then(r => setMlStatus(r.data)).catch(() => setMlStatus({ ml_service: 'offline' }))
    api.get('/devices').then(r => setDevices(r.data)).catch(() => {})
  }, [])

  const handlePreset = (type) => {
    if (type === 'normal') setInputs({ motion_intensity: 2.0, touch_frequency: 45, usage_hours: 4.5, unlock_attempts: 1, app_switches: 12, typing_speed: 55 })
    if (type === 'suspicious') setInputs({ motion_intensity: 9.0, touch_frequency: 12, usage_hours: 0.3, unlock_attempts: 7, app_switches: 38, typing_speed: 18 })
    if (type === 'theft') setInputs({ motion_intensity: 12.0, touch_frequency: 8, usage_hours: 0.1, unlock_attempts: 10, app_switches: 45, typing_speed: 10 })
  }

  const handlePredict = async () => {
    setLoading(true)
    setResult(null)
    try {
      const { data } = await api.post('/ml/predict', inputs)
      setResult(data)
    } catch (err) {
      setResult({ error: err.response?.data?.message || 'ML service offline. Start Python server.' })
    } finally {
      setLoading(false)
    }
  }

  const handleAnalyze = async () => {
    if (!selectedDevice) return alert('Select a device first')
    setLoading(true)
    try {
      const { data } = await api.post('/ml/analyze', { deviceId: selectedDevice, sensorData: inputs })
      setResult(data)
    } catch (err) {
      setResult({ error: err.response?.data?.message || 'Analysis failed' })
    } finally {
      setLoading(false)
    }
  }

  const getConfidenceColor = (score) => {
    if (score >= 75) return 'text-green-600'
    if (score >= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">ML Behavioral Analyzer</h1>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
          mlStatus?.ml_service === 'online' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          <div className={`w-2 h-2 rounded-full ${mlStatus?.ml_service === 'online' ? 'bg-green-500' : 'bg-red-500'}`} />
          ML Service: {mlStatus?.ml_service || 'checking...'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4">Sensor Input Features</h2>

          {/* Presets */}
          <div className="flex gap-2 mb-6">
            <button onClick={() => handlePreset('normal')}    className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200">Normal User</button>
            <button onClick={() => handlePreset('suspicious')} className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm hover:bg-yellow-200">Suspicious</button>
            <button onClick={() => handlePreset('theft')}     className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200">Theft Scenario</button>
          </div>

          <div className="space-y-5">
            {fields.map(f => (
              <div key={f.key}>
                <div className="flex justify-between mb-1">
                  <label className="text-sm font-medium text-gray-700">{f.label}</label>
                  <span className="text-sm font-bold text-primary">{inputs[f.key]}</span>
                </div>
                <input
                  type="range"
                  min={f.min} max={f.max} step={f.step}
                  value={inputs[f.key]}
                  onChange={e => setInputs(prev => ({ ...prev, [f.key]: parseFloat(e.target.value) }))}
                  className="w-full accent-blue-500"
                />
                <p className="text-xs text-gray-400 mt-1">{f.hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-3">
            <button
              onClick={handlePredict}
              disabled={loading}
              className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-60"
            >
              {loading ? 'Analyzing...' : '🤖 Run ML Prediction'}
            </button>

            <div className="flex gap-2">
              <select
                value={selectedDevice}
                onChange={e => setSelectedDevice(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Select device to analyze...</option>
                {devices.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
              <button
                onClick={handleAnalyze}
                disabled={loading || !selectedDevice}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-60 text-sm font-medium"
              >
                Analyze & Save
              </button>
            </div>
          </div>
        </div>

        {/* Result Panel */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4">Prediction Result</h2>

          {!result && !loading && (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <span className="text-6xl mb-4">🤖</span>
              <p>Adjust sliders and click Run ML Prediction</p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
              <p>Running Isolation Forest model...</p>
            </div>
          )}

          {result?.error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
              <p className="font-medium">Error</p>
              <p className="text-sm mt-1">{result.error}</p>
              <p className="text-xs mt-2 text-red-500">Make sure Python ML server is running: <code>python ml/app.py</code></p>
            </div>
          )}

          {result && !result.error && (
            <div className="space-y-4">
              {/* Main verdict */}
              <div className={`p-6 rounded-xl text-center ${result.is_anomaly ? 'bg-red-50 border-2 border-red-300' : 'bg-green-50 border-2 border-green-300'}`}>
                <div className="text-5xl mb-2">{result.is_anomaly ? '🚨' : '✅'}</div>
                <p className={`text-2xl font-bold ${result.is_anomaly ? 'text-red-700' : 'text-green-700'}`}>
                  {result.is_anomaly ? 'ANOMALY DETECTED' : 'NORMAL BEHAVIOR'}
                </p>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500 mb-1">Confidence Score</p>
                  <p className={`text-3xl font-bold ${getConfidenceColor(result.confidence)}`}>
                    {result.confidence}%
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500 mb-1">Threat Level</p>
                  <p className={`text-2xl font-bold capitalize ${
                    result.threat_level === 'high'   ? 'text-red-600' :
                    result.threat_level === 'medium' ? 'text-yellow-600' : 'text-green-600'
                  }`}>{result.threat_level}</p>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500 mb-1">Anomaly Score (raw)</p>
                <p className="font-mono text-sm">{result.anomaly_score}</p>
                <p className="text-xs text-gray-400 mt-1">Negative = anomalous, Positive = normal</p>
              </div>

              {result.is_anomaly && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="font-medium text-yellow-800 mb-1">Recommended Actions</p>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>• Capture device camera image</li>
                    <li>• Log security event immediately</li>
                    <li>• Notify device owner via email</li>
                    {result.threat_level === 'high' && <li>• Consider remote device lock</li>}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default MLAnalyzer
