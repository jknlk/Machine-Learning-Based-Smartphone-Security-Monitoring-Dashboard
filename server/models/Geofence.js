import mongoose from 'mongoose'

const geofenceSchema = new mongoose.Schema({
  device:     { type: mongoose.Schema.Types.ObjectId, ref: 'Device' },
  deviceName: { type: String },
  name:       { type: String, required: true },
  latitude:   { type: Number, required: true },
  longitude:  { type: Number, required: true },
  radius:     { type: Number, default: 500 },
  active:     { type: Boolean, default: true },
  createdAt:  { type: Date, default: Date.now }
})

export default mongoose.model('Geofence', geofenceSchema)
