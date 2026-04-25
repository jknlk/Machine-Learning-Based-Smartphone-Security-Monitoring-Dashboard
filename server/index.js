import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { Server } from 'socket.io'
import mongoose from 'mongoose'

import authRoutes from './routes/auth.js'
import deviceRoutes from './routes/devices.js'
import alertRoutes from './routes/alerts.js'
import logRoutes from './routes/logs.js'
import analyticsRoutes from './routes/analytics.js'
import mlRoutes from './routes/ml.js'
import geofenceRoutes from './routes/geofence.js'
import intruderRoutes from './routes/intruder.js'

dotenv.config()

const app = express()
const httpServer = createServer(app)

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
})

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }))
app.use(express.json())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/devices', deviceRoutes)
app.use('/api/alerts', alertRoutes)
app.use('/api/logs', logRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/ml', mlRoutes)
app.use('/api/geofence', geofenceRoutes)
app.use('/api/intruder', intruderRoutes)
app.use('/api/intruder', intruderRoutes)
app.use('/api/geofence', geofenceRoutes)

app.get('/', (req, res) => res.json({ message: 'Smartphone Security API running' }))

// Socket.io - real-time events
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// Simulate real-time events every 10 seconds
setInterval(async () => {
  try {
    const Alert = (await import('./models/Alert.js')).default
    const latest = await Alert.findOne({ status: 'active' }).sort({ timestamp: -1 })
    if (latest) {
      io.emit('new_alert', latest)
    }
  } catch {}
}, 10000)

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected')
    httpServer.listen(process.env.PORT || 5000, () => {
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    })
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message)
    process.exit(1)
  })

export { io }
