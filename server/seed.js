import mongoose from 'mongoose'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import User from './models/User.js'
import Device from './models/Device.js'
import Alert from './models/Alert.js'
import Log from './models/Log.js'
import Analytics from './models/Analytics.js'
import Intruder from './models/Intruder.js'
import Geofence from './models/Geofence.js'

dotenv.config()

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI)
  console.log('Connected to MongoDB')

  await Promise.all([
    User.deleteMany(), Device.deleteMany(), Alert.deleteMany(),
    Log.deleteMany(), Analytics.deleteMany(),
    Intruder.deleteMany(), Geofence.deleteMany()
  ])
  console.log('Cleared existing data')

  const pw = await bcrypt.hash('password123', 10)
  const users = await User.insertMany([
    { name: 'John Doe',    email: 'kalaivigneshwari47@gmail.com', password: pw, role: 'admin' },
    { name: 'Jane Smith',  email: 'jane@example.com',             password: pw, role: 'user'  },
    { name: 'Bob Johnson', email: 'bob@example.com',              password: pw, role: 'user'  }
  ])
  console.log('✅ Users: 3')

  const devices = await Device.insertMany([
    { name: 'iPhone 13 Pro',      model: 'iPhone 13 Pro',      os: 'iOS 17.1',   status: 'online',  battery: 87, location: 'New York, USA',     lastSeen: new Date(),                          owner: users[0]._id, alerts: 2, securityScore: 78, simStatus: 'normal'  },
    { name: 'Samsung Galaxy S21', model: 'Samsung Galaxy S21', os: 'Android 14', status: 'online',  battery: 64, location: 'Los Angeles, USA',  lastSeen: new Date(Date.now()-5*60*1000),       owner: users[0]._id, alerts: 0, securityScore: 95, simStatus: 'normal'  },
    { name: 'Google Pixel 6',     model: 'Google Pixel 6',     os: 'Android 14', status: 'offline', battery: 23, location: 'Chicago, USA',       lastSeen: new Date(Date.now()-2*60*60*1000),   owner: users[1]._id, alerts: 1, securityScore: 62, simStatus: 'changed' },
    { name: 'OnePlus 11',         model: 'OnePlus 11',         os: 'Android 13', status: 'online',  battery: 91, location: 'Houston, USA',       lastSeen: new Date(Date.now()-10*60*1000),      owner: users[1]._id, alerts: 0, securityScore: 98, simStatus: 'normal'  },
    { name: 'iPhone 14',          model: 'iPhone 14',          os: 'iOS 16.5',   status: 'alert',   battery: 45, location: 'Phoenix, USA',       lastSeen: new Date(Date.now()-30*60*1000),      owner: users[2]._id, alerts: 3, securityScore: 41, simStatus: 'removed' },
    { name: 'Xiaomi 13 Pro',      model: 'Xiaomi 13 Pro',      os: 'Android 13', status: 'online',  battery: 72, location: 'Philadelphia, USA',  lastSeen: new Date(Date.now()-15*60*1000),      owner: users[0]._id, alerts: 1, securityScore: 83, simStatus: 'normal'  },
    { name: 'Samsung Galaxy A54', model: 'Samsung Galaxy A54', os: 'Android 13', status: 'offline', battery: 12, location: 'San Antonio, USA',   lastSeen: new Date(Date.now()-5*60*60*1000),   owner: users[2]._id, alerts: 0, securityScore: 70, simStatus: 'normal'  },
    { name: 'iPhone 12 Mini',     model: 'iPhone 12 Mini',     os: 'iOS 15.8',   status: 'online',  battery: 55, location: 'San Diego, USA',     lastSeen: new Date(Date.now()-3*60*1000),       owner: users[1]._id, alerts: 0, securityScore: 90, simStatus: 'normal'  },
    { name: 'Oppo Reno 10',       model: 'Oppo Reno 10',       os: 'Android 13', status: 'online',  battery: 80, location: 'Dallas, USA',        lastSeen: new Date(Date.now()-20*60*1000),      owner: users[2]._id, alerts: 1, securityScore: 76, simStatus: 'normal'  },
    { name: 'Google Pixel 7a',    model: 'Google Pixel 7a',    os: 'Android 14', status: 'alert',   battery: 33, location: 'San Jose, USA',      lastSeen: new Date(Date.now()-45*60*1000),      owner: users[0]._id, alerts: 4, securityScore: 35, simStatus: 'changed' }
  ])
  console.log('✅ Devices: 10')

  await Alert.insertMany([
    { type: 'Unauthorized Access',   severity: 'high',   device: devices[0]._id, deviceName: devices[0].name, description: 'Unusual motion pattern detected.',                         confidence: 94, location: 'New York, USA',     imageUrl: 'https://placehold.co/400x300/ef4444/ffffff?text=Captured', status: 'active',    timestamp: new Date(Date.now()-2*60*1000)    },
    { type: 'SIM Card Change',       severity: 'high',   device: devices[2]._id, deviceName: devices[2].name, description: 'SIM card removed or replaced.',                            confidence: 98, location: 'Chicago, USA',       imageUrl: 'https://placehold.co/400x300/f59e0b/ffffff?text=SIM',      status: 'active',    timestamp: new Date(Date.now()-30*60*1000)   },
    { type: 'Failed Authentication', severity: 'medium', device: devices[1]._id, deviceName: devices[1].name, description: 'Multiple failed unlock attempts — 5 in 2 minutes.',        confidence: 87, location: 'Los Angeles, USA',  imageUrl: 'https://placehold.co/400x300/8b5cf6/ffffff?text=Face',      status: 'active',    timestamp: new Date(Date.now()-60*60*1000)   },
    { type: 'Unusual Behavior',      severity: 'low',    device: devices[0]._id, deviceName: devices[0].name, description: 'Touch pattern differs from normal usage.',                 confidence: 72, location: 'New York, USA',     imageUrl: null,                                                        status: 'resolved',  timestamp: new Date(Date.now()-3*60*60*1000) },
    { type: 'Power Off Attempt',     severity: 'high',   device: devices[4]._id, deviceName: devices[4].name, description: 'Unauthorized power-off. Fake shutdown triggered.',         confidence: 99, location: 'Phoenix, USA',       imageUrl: 'https://placehold.co/400x300/dc2626/ffffff?text=PowerOff',  status: 'active',    timestamp: new Date(Date.now()-5*60*60*1000) },
    { type: 'SIM Card Change',       severity: 'high',   device: devices[9]._id, deviceName: devices[9].name, description: 'SIM card swapped on Pixel 7a.',                            confidence: 96, location: 'San Jose, USA',      imageUrl: 'https://placehold.co/400x300/b91c1c/ffffff?text=SIMSwap',  status: 'active',    timestamp: new Date(Date.now()-45*60*1000)   },
    { type: 'Unauthorized Access',   severity: 'high',   device: devices[4]._id, deviceName: devices[4].name, description: 'Device accessed from unknown location.',                   confidence: 91, location: 'Phoenix, USA',       imageUrl: 'https://placehold.co/400x300/7c3aed/ffffff?text=Access',   status: 'active',    timestamp: new Date(Date.now()-2*60*60*1000) },
    { type: 'Failed Authentication', severity: 'medium', device: devices[5]._id, deviceName: devices[5].name, description: 'Fingerprint authentication failed 3 times.',               confidence: 80, location: 'Philadelphia, USA',  imageUrl: 'https://placehold.co/400x300/d97706/ffffff?text=Auth',      status: 'active',    timestamp: new Date(Date.now()-90*60*1000)   },
    { type: 'Unusual Behavior',      severity: 'medium', device: devices[8]._id, deviceName: devices[8].name, description: 'Unusual apps accessed at odd hours.',                      confidence: 76, location: 'Dallas, USA',        imageUrl: null,                                                        status: 'active',    timestamp: new Date(Date.now()-4*60*60*1000) },
    { type: 'Power Off Attempt',     severity: 'high',   device: devices[9]._id, deviceName: devices[9].name, description: 'Second power-off attempt. Stealth mode activated.',        confidence: 97, location: 'San Jose, USA',      imageUrl: 'https://placehold.co/400x300/991b1b/ffffff?text=Stealth',  status: 'active',    timestamp: new Date(Date.now()-20*60*1000)   },
    { type: 'Unusual Behavior',      severity: 'low',    device: devices[3]._id, deviceName: devices[3].name, description: 'Minor deviation in typing rhythm.',                        confidence: 65, location: 'Houston, USA',       imageUrl: null,                                                        status: 'dismissed', timestamp: new Date(Date.now()-6*60*60*1000) },
    { type: 'Failed Authentication', severity: 'low',    device: devices[7]._id, deviceName: devices[7].name, description: 'Single failed PIN attempt. Likely user error.',            confidence: 55, location: 'San Diego, USA',     imageUrl: null,                                                        status: 'resolved',  timestamp: new Date(Date.now()-8*60*60*1000) }
  ])
  console.log('✅ Alerts: 12')

  await Log.insertMany([
    { device: devices[0]._id, deviceName: devices[0].name, event: 'Anomaly Detected',      type: 'security', details: 'Unusual motion pattern detected by ML engine',                        user: 'System',    status: 'critical', timestamp: new Date(Date.now()-2*60*1000)    },
    { device: devices[0]._id, deviceName: devices[0].name, event: 'Image Captured',         type: 'evidence', details: 'Front camera image captured automatically on anomaly trigger',         user: 'System',    status: 'info',     timestamp: new Date(Date.now()-3*60*1000)    },
    { device: devices[1]._id, deviceName: devices[1].name, event: 'Behavioral Analysis',    type: 'ml',       details: 'ML confidence score: 94% — User verified as legitimate',               user: 'ML Engine', status: 'success',  timestamp: new Date(Date.now()-15*60*1000)   },
    { device: devices[2]._id, deviceName: devices[2].name, event: 'SIM Card Changed',       type: 'security', details: 'New SIM card detected. Previous SIM removed.',                        user: 'System',    status: 'critical', timestamp: new Date(Date.now()-30*60*1000)   },
    { device: devices[3]._id, deviceName: devices[3].name, event: 'Device Check-in',        type: 'system',   details: 'Regular status update received from OnePlus 11',                      user: 'System',    status: 'info',     timestamp: new Date(Date.now()-10*60*1000)   },
    { device: devices[4]._id, deviceName: devices[4].name, event: 'Power Off Attempt',      type: 'security', details: 'Unauthorized power-off detected. Fake shutdown activated.',            user: 'System',    status: 'critical', timestamp: new Date(Date.now()-5*60*60*1000) },
    { device: devices[4]._id, deviceName: devices[4].name, event: 'Stealth Mode Activated', type: 'security', details: 'Device appears powered off but background monitoring continues.',     user: 'System',    status: 'warning',  timestamp: new Date(Date.now()-5*60*60*1000) },
    { device: devices[5]._id, deviceName: devices[5].name, event: 'Failed Unlock Attempt',  type: 'security', details: 'Fingerprint authentication failed 3 times on Xiaomi 13 Pro.',         user: 'Unknown',   status: 'warning',  timestamp: new Date(Date.now()-90*60*1000)   },
    { device: devices[6]._id, deviceName: devices[6].name, event: 'Battery Critical',       type: 'system',   details: 'Battery level dropped to 12%. Device may go offline soon.',           user: 'System',    status: 'warning',  timestamp: new Date(Date.now()-4*60*60*1000) },
    { device: devices[7]._id, deviceName: devices[7].name, event: 'Sensor Data Sync',       type: 'data',     details: 'Accelerometer and gyroscope data uploaded from iPhone 12 Mini.',      user: 'System',    status: 'info',     timestamp: new Date(Date.now()-3*60*1000)    },
    { device: devices[8]._id, deviceName: devices[8].name, event: 'Unusual App Usage',      type: 'ml',       details: 'ML flagged unusual app access pattern. Score: 76%.',                  user: 'ML Engine', status: 'warning',  timestamp: new Date(Date.now()-4*60*60*1000) },
    { device: devices[9]._id, deviceName: devices[9].name, event: 'SIM Card Changed',       type: 'security', details: 'SIM swap detected on Pixel 7a. Alert triggered.',                    user: 'System',    status: 'critical', timestamp: new Date(Date.now()-45*60*1000)   },
    { device: devices[9]._id, deviceName: devices[9].name, event: 'Image Captured',         type: 'evidence', details: 'Rear camera image captured after SIM swap detection.',                user: 'System',    status: 'info',     timestamp: new Date(Date.now()-44*60*1000)   },
    { device: devices[1]._id, deviceName: devices[1].name, event: 'Location Update',        type: 'location', details: 'GPS coordinates updated: 34.0522 N, 118.2437 W — Los Angeles.',     user: 'System',    status: 'info',     timestamp: new Date(Date.now()-20*60*1000)   },
    { device: devices[3]._id, deviceName: devices[3].name, event: 'Network Change',         type: 'network',  details: 'OnePlus 11 connected to new WiFi: Office_Network_5G.',                user: 'System',    status: 'info',     timestamp: new Date(Date.now()-60*60*1000)   }
  ])
  console.log('✅ Logs: 15')

  const weeks = ['Week 1','Week 2','Week 3','Week 4','Week 5','Week 6','Week 7','Week 8','Week 9','Week 10']
  const sc = { [devices[0].name]:[85,88,86,91,89,94,92,96,93,97], [devices[1].name]:[82,85,87,84,90,88,91,89,93,95], [devices[2].name]:[78,80,82,79,84,83,86,85,88,90] }
  const ev = [{s:40,n:110},{s:45,n:120},{s:52,n:135},{s:38,n:128},{s:65,n:142},{s:48,n:138},{s:55,n:150},{s:32,n:95},{s:60,n:160},{s:42,n:130}]
  const ad = []
  for (let i = 0; i < weeks.length; i++) {
    for (const d of [devices[0],devices[1],devices[2]]) {
      ad.push({ device:d._id, deviceName:d.name, week:weeks[i], confidenceScore:sc[d.name][i], securityEvents:ev[i].s, normalEvents:ev[i].n, totalEvents:ev[i].s+ev[i].n, alertCount:Math.floor(Math.random()*8)+1, recordedAt:new Date(Date.now()-(9-i)*7*24*60*60*1000) })
    }
  }
  await Analytics.insertMany(ad)
  console.log(`✅ Analytics: ${ad.length}`)

  await Intruder.insertMany([
    { device:devices[0]._id, deviceName:devices[0].name, imageUrl:'https://placehold.co/400x300/ef4444/ffffff?text=Intruder+Captured', faceDetected:true,  faceMatch:false, confidence:94, location:'New York, USA',     latitude:40.7128, longitude:-74.0060,  status:'intruder', timestamp:new Date(Date.now()-10*60*1000)   },
    { device:devices[4]._id, deviceName:devices[4].name, imageUrl:'https://placehold.co/400x300/dc2626/ffffff?text=Unknown+Face',      faceDetected:true,  faceMatch:false, confidence:88, location:'Phoenix, USA',       latitude:33.4484, longitude:-112.0740, status:'intruder', timestamp:new Date(Date.now()-35*60*1000)   },
    { device:devices[1]._id, deviceName:devices[1].name, imageUrl:'https://placehold.co/400x300/10b981/ffffff?text=Owner+Verified',    faceDetected:true,  faceMatch:true,  confidence:98, location:'Los Angeles, USA',   latitude:34.0522, longitude:-118.2437, status:'owner',    timestamp:new Date(Date.now()-60*60*1000)   },
    { device:devices[9]._id, deviceName:devices[9].name, imageUrl:'https://placehold.co/400x300/7c3aed/ffffff?text=Intruder+Alert',    faceDetected:true,  faceMatch:false, confidence:91, location:'San Jose, USA',      latitude:37.3382, longitude:-121.8863, status:'intruder', timestamp:new Date(Date.now()-2*60*60*1000) },
    { device:devices[2]._id, deviceName:devices[2].name, imageUrl:'https://placehold.co/400x300/6b7280/ffffff?text=No+Face+Detected',  faceDetected:false, faceMatch:false, confidence:0,  location:'Chicago, USA',        latitude:41.8781, longitude:-87.6298,  status:'unknown',  timestamp:new Date(Date.now()-3*60*60*1000) },
    { device:devices[5]._id, deviceName:devices[5].name, imageUrl:'https://placehold.co/400x300/b91c1c/ffffff?text=Intruder+Photo',    faceDetected:true,  faceMatch:false, confidence:85, location:'Philadelphia, USA',   latitude:39.9526, longitude:-75.1652,  status:'intruder', timestamp:new Date(Date.now()-4*60*60*1000) }
  ])
  console.log('✅ Intruders: 6')

  await Geofence.insertMany([
    { device:devices[0]._id, deviceName:devices[0].name, name:'Home',   latitude:40.7128, longitude:-74.0060,  radius:500,  active:true  },
    { device:devices[0]._id, deviceName:devices[0].name, name:'Office', latitude:40.7580, longitude:-73.9855,  radius:300,  active:true  },
    { device:devices[1]._id, deviceName:devices[1].name, name:'Home',   latitude:34.0522, longitude:-118.2437, radius:600,  active:true  },
    { device:devices[3]._id, deviceName:devices[3].name, name:'Campus', latitude:29.7604, longitude:-95.3698,  radius:1000, active:true  },
    { device:devices[9]._id, deviceName:devices[9].name, name:'Home',   latitude:37.3382, longitude:-121.8863, radius:400,  active:false }
  ])
  console.log('✅ Geofences: 5')

  console.log('\n🎉 All done!')
  console.log('Login: kalaivigneshwari47@gmail.com / password123')

  await mongoose.disconnect()
  process.exit(0)
}

seed().catch(err => { console.error(err); process.exit(1) })
