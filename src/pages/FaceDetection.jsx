import { useEffect, useRef, useState } from 'react'
import * as faceapi from 'face-api.js'
import api from '../api/axios'

const FaceDetection = () => {
  const videoRef    = useRef(null)
  const canvasRef   = useRef(null)
  const [modelsLoaded,    setModelsLoaded]    = useState(false)
  const [cameraOn,        setCameraOn]        = useState(false)
  const [detecting,       setDetecting]       = useState(false)
  const [result,          setResult]          = useState(null)
  const [captures,        setCaptures]        = useState([])
  const [devices,         setDevices]         = useState([])
  const [selectedDevice,  setSelectedDevice]  = useState('')
  const [stats,           setStats]           = useState({})
  const [ownerDescriptor, setOwnerDescriptor] = useState(null)
  const [ownerRegistered, setOwnerRegistered] = useState(false)
  const [registering,     setRegistering]     = useState(false)
  const streamRef = useRef(null)

  useEffect(() => {
    loadModels()
    api.get('/intruder').then(r => setCaptures(r.data)).catch(() => {})
    api.get('/intruder/stats').then(r => setStats(r.data)).catch(() => {})
    api.get('/devices').then(r => setDevices(r.data)).catch(() => {})

    // Load saved owner descriptor from localStorage
    const saved = localStorage.getItem('ownerFaceDescriptor')
    if (saved) {
      setOwnerDescriptor(new Float32Array(JSON.parse(saved)))
      setOwnerRegistered(true)
    }
  }, [])

  const loadModels = async () => {
    const MODEL_URL = '/models'
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
        faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL),
      ])
      setModelsLoaded(true)
    } catch (err) {
      console.error('Model load failed:', err)
    }
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      videoRef.current.srcObject = stream
      streamRef.current = stream
      setCameraOn(true)
    } catch {
      alert('Camera access denied.')
    }
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    setCameraOn(false)
    setDetecting(false)
    setResult(null)
  }

  // ── Register owner face ──────────────────────────────────────
  const registerOwner = async () => {
    if (!modelsLoaded || !videoRef.current) return
    setRegistering(true)

    const detection = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor()

    if (!detection) {
      alert('No face detected. Look directly at the camera and try again.')
      setRegistering(false)
      return
    }

    // Save descriptor to localStorage
    const descriptor = detection.descriptor
    localStorage.setItem('ownerFaceDescriptor', JSON.stringify(Array.from(descriptor)))
    setOwnerDescriptor(descriptor)
    setOwnerRegistered(true)
    setRegistering(false)
    alert('✅ Your face has been registered as the owner!')
  }

  // ── Detect and compare face ──────────────────────────────────
  const detectFace = async () => {
    if (!modelsLoaded || !videoRef.current) return
    setDetecting(true)
    setResult(null)

    const detection = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor()
      .withFaceExpressions()
      .withAgeAndGender()

    if (!detection) {
      setResult({ faceDetected: false, status: 'unknown', message: 'No face detected. Look directly at the camera.' })
      setDetecting(false)
      return
    }

    // Draw on canvas
    const canvas  = canvasRef.current
    const dims    = faceapi.matchDimensions(canvas, videoRef.current, true)
    const resized = faceapi.resizeResults(detection, dims)
    const ctx     = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    faceapi.draw.drawDetections(canvas, resized)
    faceapi.draw.drawFaceLandmarks(canvas, resized)
    faceapi.draw.drawFaceExpressions(canvas, resized)

    // ── Real face comparison using Euclidean distance ──────────
    let isOwner   = false
    let confidence = 0
    let matchNote  = ''

    if (ownerDescriptor) {
      // Euclidean distance: 0 = perfect match, >0.6 = different person
      const distance = faceapi.euclideanDistance(ownerDescriptor, detection.descriptor)
      // Convert distance to confidence: distance 0 = 100%, distance 0.6 = 0%
      confidence = Math.max(0, Math.round((1 - distance / 0.6) * 100))
      isOwner    = distance < 0.5   // threshold: <0.5 = same person
      matchNote  = `Face distance: ${distance.toFixed(3)} (${distance < 0.5 ? 'match' : 'no match'})`
    } else {
      // No owner registered — mark as unknown
      confidence = Math.round(detection.detection.score * 100)
      isOwner    = false
      matchNote  = 'No owner face registered yet'
    }

    const status = !ownerDescriptor ? 'unknown' : isOwner ? 'owner' : 'intruder'

    // Capture image
    const captureCanvas = document.createElement('canvas')
    captureCanvas.width  = videoRef.current.videoWidth
    captureCanvas.height = videoRef.current.videoHeight
    captureCanvas.getContext('2d').drawImage(videoRef.current, 0, 0)
    const imageUrl = captureCanvas.toDataURL('image/jpeg', 0.7)

    const resultData = {
      faceDetected: true,
      status,
      confidence,
      isOwner,
      matchNote,
      imageUrl,
      message: !ownerDescriptor
        ? '⚠️ No owner registered. Click "Register My Face" first.'
        : isOwner
          ? `✅ Owner verified — ${confidence}% match`
          : `🚨 Intruder detected — only ${confidence}% match`
    }

    setResult(resultData)

    // Save to backend
    if (selectedDevice) {
      try {
        const saved = await api.post('/intruder', {
          device:       selectedDevice,
          deviceName:   devices.find(d => d._id === selectedDevice)?.name || 'Unknown',
          imageUrl,
          faceDetected: true,
          faceMatch:    isOwner,
          confidence,
          location:     'Live Camera Capture',
          status
        })
        setCaptures(prev => [saved.data, ...prev])
        api.get('/intruder/stats').then(r => setStats(r.data))
      } catch {}
    }

    setDetecting(false)
  }

  const clearOwner = () => {
    localStorage.removeItem('ownerFaceDescriptor')
    setOwnerDescriptor(null)
    setOwnerRegistered(false)
  }

  const getStatusColor = (s) => ({
    intruder: 'bg-red-100 text-red-700',
    owner:    'bg-green-100 text-green-700',
    unknown:  'bg-gray-100 text-gray-600'
  }[s] || 'bg-gray-100 text-gray-600')

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Face Recognition — Intruder Detection</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Captures', value: stats.total    || 0, color: 'bg-blue-50 text-blue-700'   },
          { label: 'Intruders',      value: stats.intruders || 0, color: 'bg-red-50 text-red-700'    },
          { label: 'Owner Verified', value: stats.owners   || 0, color: 'bg-green-50 text-green-700' },
        ].map((s, i) => (
          <div key={i} className={`p-4 rounded-xl ${s.color} text-center`}>
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera Panel */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4">Live Camera Detection</h2>

          {/* Model status */}
          {!modelsLoaded
            ? <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-sm text-blue-700">⏳ Loading face recognition models...</div>
            : <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 text-sm text-green-700">✅ Models loaded — ready to detect faces</div>
          }

          {/* Owner registration status */}
          <div className={`rounded-lg p-3 mb-4 text-sm flex items-center justify-between ${ownerRegistered ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-yellow-50 border border-yellow-200 text-yellow-700'}`}>
            <span>{ownerRegistered ? '✅ Your face is registered as owner' : '⚠️ No owner face registered yet'}</span>
            {ownerRegistered && (
              <button onClick={clearOwner} className="text-xs text-red-500 hover:underline ml-2">Clear</button>
            )}
          </div>

          {/* Camera view */}
          <div className="relative bg-black rounded-lg overflow-hidden mb-4" style={{ height: 280 }}>
            <video ref={videoRef} autoPlay muted className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
            {!cameraOn && (
              <div className="absolute inset-0 flex items-center justify-center text-white text-lg">📷 Camera Off</div>
            )}
          </div>

          {/* Device selector */}
          <select value={selectedDevice} onChange={e => setSelectedDevice(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary mb-3">
            <option value="">Select device (optional)</option>
            {devices.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2 mb-2">
            {!cameraOn
              ? <button onClick={startCamera} className="col-span-2 bg-primary text-white py-2 rounded-lg hover:bg-blue-600">Start Camera</button>
              : <button onClick={stopCamera}  className="bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600">Stop Camera</button>
            }
            {cameraOn && (
              <button onClick={detectFace} disabled={!modelsLoaded || detecting}
                className="bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50">
                {detecting ? 'Detecting...' : '🔍 Detect Face'}
              </button>
            )}
          </div>

          {/* Register owner button */}
          {cameraOn && (
            <button onClick={registerOwner} disabled={!modelsLoaded || registering}
              className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium">
              {registering ? 'Registering...' : ownerRegistered ? '🔄 Re-register My Face' : '📸 Register My Face as Owner'}
            </button>
          )}

          {/* Result */}
          {result && (
            <div className={`mt-4 p-4 rounded-lg border ${
              result.status === 'intruder' ? 'bg-red-50 border-red-200' :
              result.status === 'owner'    ? 'bg-green-50 border-green-200' :
              'bg-gray-50 border-gray-200'
            }`}>
              <p className="font-bold text-lg mb-2">{result.message}</p>
              {result.faceDetected && (
                <div className="text-sm space-y-1 text-gray-600">
                  <p>Match confidence: <strong>{result.confidence}%</strong></p>
                  <p className="text-xs text-gray-400">{result.matchNote}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Capture History */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-2">Capture History</h2>
          <p className="text-sm text-gray-500 mb-4">
            How it works: Click "Register My Face as Owner" once to store your face. 
            After that, Detect Face compares anyone in the camera to your stored face using 
            Euclidean distance on 128-point face descriptors.
          </p>
          <div className="space-y-3 max-h-[420px] overflow-y-auto">
            {captures.length === 0 && <p className="text-gray-400 text-center py-8">No captures yet</p>}
            {captures.map((c, i) => (
              <div key={i} className="flex gap-3 items-center p-3 border rounded-lg hover:bg-gray-50">
                <img src={c.imageUrl} alt="capture"
                  className="w-16 h-12 object-cover rounded-lg flex-shrink-0 bg-gray-200" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(c.status)}`}>
                      {c.status.toUpperCase()}
                    </span>
                    <span className="text-xs text-gray-500">{c.confidence}%</span>
                  </div>
                  <p className="text-sm font-medium truncate">{c.deviceName}</p>
                  <p className="text-xs text-gray-400">{new Date(c.timestamp).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FaceDetection
