import express from 'express'
import Geofence from '../models/Geofence.js'
import Alert from '../models/Alert.js'
import Log from '../models/Log.js'
import protect from '../middleware/auth.js'

const router = express.Router()

// GET /api/geofence
router.get('/', protect, async (req, res) => {
  try {
    const zones = await Geofence.find().sort({ createdAt: -1 })
    res.json(zones)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/geofence — create safe zone
router.post('/', protect, async (req, res) => {
  try {
    const zone = await Geofence.create(req.body)
    res.status(201).json(zone)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PUT /api/geofence/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const zone = await Geofence.findByIdAndUpdate(req.params.id, req.body, { new: true })
    res.json(zone)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/geofence/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    await Geofence.findByIdAndDelete(req.params.id)
    res.json({ message: 'Zone removed' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/geofence/check — check if device is inside any safe zone
router.post('/check', protect, async (req, res) => {
  try {
    const { deviceId, deviceName, latitude, longitude } = req.body
    const zones = await Geofence.find({ active: true })

    const getDistance = (lat1, lon1, lat2, lon2) => {
      const R = 6371000
      const dLat = (lat2 - lat1) * Math.PI / 180
      const dLon = (lon2 - lon1) * Math.PI / 180
      const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    }

    let insideZone = null
    for (const zone of zones) {
      const dist = getDistance(latitude, longitude, zone.latitude, zone.longitude)
      if (dist <= zone.radius) { insideZone = zone; break }
    }

    const isOutside = !insideZone

    if (isOutside && zones.length > 0) {
      // Device left safe zone — create alert
      await Alert.create({
        type: 'Unusual Behavior',
        severity: 'high',
        device: deviceId,
        deviceName,
        description: `Device moved outside all safe zones. Current location: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        confidence: 92,
        location: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        status: 'active'
      })

      await Log.create({
        device: deviceId,
        deviceName,
        event: 'Geofence Breach',
        type: 'security',
        details: `Device exited all safe zones. Coordinates: ${latitude}, ${longitude}`,
        user: 'Geofence Monitor',
        status: 'critical'
      })
    }

    res.json({
      isOutside,
      insideZone: insideZone?.name || null,
      latitude,
      longitude,
      zonesChecked: zones.length
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
