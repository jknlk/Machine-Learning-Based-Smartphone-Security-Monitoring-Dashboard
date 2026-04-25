import mongoose from 'mongoose'

const logSchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device' },
  deviceName: { type: String },
  event: { type: String, required: true },
  type: {
    type: String,
    enum: ['security', 'evidence', 'ml', 'system', 'data', 'location', 'network'],
    default: 'system'
  },
  details: { type: String },
  user: { type: String, default: 'System' },
  status: { type: String, enum: ['critical', 'warning', 'success', 'info'], default: 'info' },
  timestamp: { type: Date, default: Date.now }
})

export default mongoose.model('Log', logSchema)
