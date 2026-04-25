import mongoose from 'mongoose'

const alertSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Unauthorized Access', 'SIM Card Change', 'Failed Authentication', 'Unusual Behavior', 'Power Off Attempt'],
    required: true
  },
  severity: { type: String, enum: ['high', 'medium', 'low'], required: true },
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
  deviceName: { type: String },
  description: { type: String, required: true },
  confidence: { type: Number, required: true },
  location: { type: String, default: 'Unknown' },
  imageUrl: { type: String, default: null },
  status: { type: String, enum: ['active', 'resolved', 'dismissed'], default: 'active' },
  timestamp: { type: Date, default: Date.now }
})

export default mongoose.model('Alert', alertSchema)
