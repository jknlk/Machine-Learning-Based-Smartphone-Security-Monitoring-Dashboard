import express from 'express'
import Device from '../models/Device.js'
import protect from '../middleware/auth.js'

const router = express.Router()

// GET /api/devices
router.get('/', protect, async (req, res) => {
  try {
    const devices = await Device.find().sort({ lastSeen: -1 })
    res.json(devices)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/devices/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const device = await Device.findById(req.params.id)
    if (!device) return res.status(404).json({ message: 'Device not found' })
    res.json(device)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/devices
router.post('/', protect, async (req, res) => {
  try {
    const device = await Device.create({ ...req.body, owner: req.user._id })
    res.status(201).json(device)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PUT /api/devices/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const device = await Device.findByIdAndUpdate(req.params.id, req.body, { new: true })
    res.json(device)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/devices/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    await Device.findByIdAndDelete(req.params.id)
    res.json({ message: 'Device removed' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/devices/stats/summary
router.get('/stats/summary', protect, async (req, res) => {
  try {
    const total = await Device.countDocuments()
    const online = await Device.countDocuments({ status: 'online' })
    const offline = await Device.countDocuments({ status: 'offline' })
    const alert = await Device.countDocuments({ status: 'alert' })
    res.json({ total, online, offline, alert })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
