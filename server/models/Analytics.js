import mongoose from 'mongoose'

const analyticsSchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device' },
  deviceName: { type: String },
  week: { type: String },
  confidenceScore: { type: Number },
  totalEvents: { type: Number, default: 0 },
  securityEvents: { type: Number, default: 0 },
  normalEvents: { type: Number, default: 0 },
  alertCount: { type: Number, default: 0 },
  recordedAt: { type: Date, default: Date.now }
})

export default mongoose.model('Analytics', analyticsSchema)
