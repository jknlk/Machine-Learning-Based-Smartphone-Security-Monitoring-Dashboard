import express from 'express'
import Analytics from '../models/Analytics.js'
import Alert from '../models/Alert.js'
import Log from '../models/Log.js'
import Device from '../models/Device.js'
import protect from '../middleware/auth.js'

const router = express.Router()

// GET /api/analytics/summary
router.get('/summary', protect, async (req, res) => {
  try {
    const totalDevices = await Device.countDocuments()
    const activeAlerts = await Alert.countDocuments({ status: 'active' })
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
    const eventsToday = await Log.countDocuments({ timestamp: { $gte: todayStart } })

    const allAnalytics = await Analytics.find()
    const avgConfidence = allAnalytics.length
      ? (allAnalytics.reduce((sum, a) => sum + a.confidenceScore, 0) / allAnalytics.length).toFixed(1)
      : 0

    res.json({ totalDevices, activeAlerts, eventsToday, avgConfidence })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/analytics/confidence
router.get('/confidence', protect, async (req, res) => {
  try {
    const data = await Analytics.find().sort({ recordedAt: 1 })
    res.json(data)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/analytics/alert-types
router.get('/alert-types', protect, async (req, res) => {
  try {
    const types = await Alert.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ])
    res.json(types)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/analytics/weekly-events
router.get('/weekly-events', protect, async (req, res) => {
  try {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const data = await Analytics.find().sort({ recordedAt: 1 }).limit(7)
    res.json({ days, data })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/analytics/device-status
router.get('/device-status', protect, async (req, res) => {
  try {
    const secure = await Device.countDocuments({ status: 'online', alerts: 0 })
    const warning = await Device.countDocuments({ status: 'online', alerts: { $gt: 0 } })
    const critical = await Device.countDocuments({ status: 'alert' })
    res.json({ secure, warning, critical })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
