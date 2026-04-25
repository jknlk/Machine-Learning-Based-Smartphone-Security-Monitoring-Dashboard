import express from 'express'
import Alert from '../models/Alert.js'
import Device from '../models/Device.js'
import User from '../models/User.js'
import protect from '../middleware/auth.js'
import { sendAlertEmail } from '../utils/email.js'

const router = express.Router()

// GET /api/alerts
router.get('/', protect, async (req, res) => {
  try {
    const { severity, status, device } = req.query
    const filter = {}
    if (severity) filter.severity = severity
    if (status)   filter.status   = status
    if (device)   filter.device   = device
    const alerts = await Alert.find(filter)
      .populate('device', 'name model')
      .sort({ timestamp: -1 })
    res.json(alerts)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/alerts/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const total    = await Alert.countDocuments()
    const active   = await Alert.countDocuments({ status: 'active' })
    const high     = await Alert.countDocuments({ severity: 'high' })
    const medium   = await Alert.countDocuments({ severity: 'medium' })
    const low      = await Alert.countDocuments({ severity: 'low' })
    res.json({ total, active, high, medium, low })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/alerts — create alert + send email if high severity
router.post('/', protect, async (req, res) => {
  try {
    const alert = await Alert.create(req.body)

    // Send email notification for high severity alerts
    if (alert.severity === 'high') {
      try {
        const device = await Device.findById(alert.device).populate('owner')
        if (device?.owner?.email) {
          await sendAlertEmail(device.owner.email, alert, device.name)
        }
      } catch (emailErr) {
        console.warn('Email notification failed:', emailErr.message)
      }
    }

    res.status(201).json(alert)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PUT /api/alerts/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, req.body, { new: true })
    res.json(alert)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/alerts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    await Alert.findByIdAndDelete(req.params.id)
    res.json({ message: 'Alert removed' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
