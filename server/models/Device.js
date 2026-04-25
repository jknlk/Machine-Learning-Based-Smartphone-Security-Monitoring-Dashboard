import mongoose from 'mongoose'

const deviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  model: { type: String, required: true },
  os: { type: String, required: true },
  status: { type: String, enum: ['online', 'offline', 'alert'], default: 'offline' },
  battery: { type: Number, default: 100 },
  location: { type: String, default: 'Unknown' },
  lastSeen: { type: Date, default: Date.now },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  alerts: { type: Number, default: 0 },
  securityScore: { type: Number, default: 100 },
  simStatus: { type: String, enum: ['normal', 'changed', 'removed'], default: 'normal' },
  registeredAt: { type: Date, default: Date.now }
})

export default mongoose.model('Device', deviceSchema)
