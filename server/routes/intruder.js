import express from 'express'
import Intruder from '../models/Intruder.js'
import Alert from '../models/Alert.js'
import Log from '../models/Log.js'
import protect from '../middleware/auth.js'
import { sendAlertEmail } from '../utils/email.js'
import Device from '../models/Device.js'
import User from '../models/User.js'

const router = express.Router()

// GET /api/intruder — all intruder captures
router.get('/', protect, async (req, res) => {
  try {
    const records = await Intruder.find().sort({ timestamp: -1 })
    res.json(records)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/intruder/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const total    = await Intruder.countDocuments()
    const intruders = await Intruder.countDocuments({ status: 'intruder' })
    const owners   = await Intruder.countDocuments({ status: 'owner' })
    const unknown  = await Intruder.countDocuments({ status: 'unknown' })
    res.json({ total, intruders, owners, unknown })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/intruder — save intruder capture + trigger alert
router.post('/', protect, async (req, res) => {
  try {
    const record = await Intruder.create(req.body)

    // If intruder detected, create security alert
    if (record.status === 'intruder') {
      const alert = await Alert.create({
        type: 'Unauthorized Access',
        severity: 'high',
        device: record.device,
        deviceName: record.deviceName,
        description: `Face recognition detected an intruder. Unknown face captured with ${record.confidence}% confidence.`,
        confidence: record.confidence,
        location: record.location,
        imageUrl: record.imageUrl,
        status: 'active'
      })

      await Log.create({
        device: record.device,
        deviceName: record.deviceName,
        event: 'Intruder Face Detected',
        type: 'security',
        details: `Unknown face captured. Match confidence: ${record.confidence}%. Location: ${record.location}`,
        user: 'Face Recognition',
        status: 'critical'
      })

      // Send email alert
      try {
        const device = await Device.findById(record.device).populate('owner')
        if (device?.owner?.email) {
          await sendAlertEmail(device.owner.email, alert, device.name)
        }
      } catch {}
    }

    res.status(201).json(record)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/intruder/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    await Intruder.findByIdAndDelete(req.params.id)
    res.json({ message: 'Record deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
