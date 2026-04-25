import express from 'express'
import Log from '../models/Log.js'
import protect from '../middleware/auth.js'

const router = express.Router()

// GET /api/logs
router.get('/', protect, async (req, res) => {
  try {
    const { device, type, status, search } = req.query
    const filter = {}
    if (device && device !== 'all') filter.deviceName = device
    if (type) filter.type = type
    if (status) filter.status = status
    if (search) {
      filter.$or = [
        { event: { $regex: search, $options: 'i' } },
        { details: { $regex: search, $options: 'i' } }
      ]
    }

    const logs = await Log.find(filter).sort({ timestamp: -1 }).limit(100)
    res.json(logs)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/logs
router.post('/', protect, async (req, res) => {
  try {
    const log = await Log.create(req.body)
    res.status(201).json(log)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/logs
router.delete('/', protect, async (req, res) => {
  try {
    await Log.deleteMany({})
    res.json({ message: 'All logs cleared' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
