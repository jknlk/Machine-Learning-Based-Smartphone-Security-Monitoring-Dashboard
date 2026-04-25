import express from 'express'
import protect from '../middleware/auth.js'
import Alert from '../models/Alert.js'
import Log from '../models/Log.js'
import Device from '../models/Device.js'
import { sendAlertEmail } from '../utils/email.js'

const router = express.Router()
const ML_URL = process.env.ML_API_URL || 'http://localhost:5001'

// POST /api/ml/predict — call Python ML service
router.post('/predict', protect, async (req, res) => {
  try {
    const response = await fetch(`${ML_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    })
    const result = await response.json()
    res.json(result)
  } catch (err) {
    res.status(503).json({ message: 'ML service unavailable', error: err.message })
  }
})

// POST /api/ml/analyze — analyze sensor data, auto-create alert if anomaly
router.post('/analyze', protect, async (req, res) => {
  try {
    const { deviceId, sensorData } = req.body

    // Call Python ML service
    const mlResponse = await fetch(`${ML_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sensorData)
    })
    const mlResult = await mlResponse.json()

    // Update device security score
    await Device.findByIdAndUpdate(deviceId, {
      securityScore: mlResult.confidence
    })

    // Log the ML analysis
    const device = await Device.findById(deviceId)
    await Log.create({
      device: deviceId,
      deviceName: device?.name || 'Unknown',
      event: 'ML Behavioral Analysis',
      type: 'ml',
      details: `Confidence: ${mlResult.confidence}% | Anomaly: ${mlResult.is_anomaly} | Threat: ${mlResult.threat_level}`,
      user: 'ML Engine',
      status: mlResult.is_anomaly ? 'warning' : 'success'
    })

    // Auto-create alert if anomaly detected
    if (mlResult.is_anomaly) {
      const alert = await Alert.create({
        type: 'Unusual Behavior',
        severity: mlResult.threat_level,
        device: deviceId,
        deviceName: device?.name || 'Unknown',
        description: `ML anomaly detected. Confidence score: ${mlResult.confidence}%. Behavioral pattern deviates from normal usage.`,
        confidence: mlResult.confidence,
        location: device?.location || 'Unknown',
        status: 'active'
      })

      // Send email for high severity
      if (mlResult.threat_level === 'high' && device?.owner) {
        const owner = await (await import('../models/User.js')).default.findById(device.owner)
        if (owner?.email) {
          try { await sendAlertEmail(owner.email, alert, device.name) } catch {}
        }
      }
    }

    res.json({ ...mlResult, deviceId })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/ml/health — check if ML service is up
router.get('/health', protect, async (req, res) => {
  try {
    const response = await fetch(`${ML_URL}/`)
    const data = await response.json()
    res.json({ ml_service: 'online', ...data })
  } catch {
    res.json({ ml_service: 'offline', message: 'Python ML service not running' })
  }
})

export default router
