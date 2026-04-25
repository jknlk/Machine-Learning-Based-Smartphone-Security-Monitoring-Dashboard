import mongoose from 'mongoose'

const intruderSchema = new mongoose.Schema({
  device:       { type: mongoose.Schema.Types.ObjectId, ref: 'Device' },
  deviceName:   { type: String },
  imageUrl:     { type: String, required: true },
  faceDetected: { type: Boolean, default: false },
  faceMatch:    { type: Boolean, default: false },
  confidence:   { type: Number, default: 0 },
  location:     { type: String, default: 'Unknown' },
  latitude:     { type: Number },
  longitude:    { type: Number },
  status:       { type: String, enum: ['intruder', 'owner', 'unknown'], default: 'unknown' },
  timestamp:    { type: Date, default: Date.now }
})

export default mongoose.model('Intruder', intruderSchema)
