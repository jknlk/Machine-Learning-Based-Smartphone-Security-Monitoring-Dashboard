import express from 'express'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { sendOTPEmail } from '../utils/email.js'

const router = express.Router()

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })

const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString()

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body
    const exists = await User.findOne({ email })
    if (exists) return res.status(400).json({ message: 'User already exists' })
    const user = await User.create({ name, email, password })
    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      token: generateToken(user._id)
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/auth/login — Step 1: validate credentials, send OTP
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid credentials' })

    const otp = generateOTP()
    user.otp       = otp
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000) // 10 min
    await user.save()

    try {
      await sendOTPEmail(user.email, otp, user.name)
      res.json({ message: 'OTP sent to your email', email: user.email, requireOTP: true })
    } catch {
      // If email fails (no SMTP config), skip 2FA for demo
      res.json({
        message: 'Email not configured — OTP bypassed for demo',
        demoOTP: otp,
        email: user.email,
        requireOTP: true
      })
    }
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/auth/verify-otp — Step 2: verify OTP, return JWT
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'User not found' })

    if (user.otp !== otp || new Date() > user.otpExpiry)
      return res.status(401).json({ message: 'Invalid or expired OTP' })

    user.otp       = null
    user.otpExpiry = null
    await user.save()

    res.json({
      _id: user._id, name: user.name, email: user.email,
      token: generateToken(user._id)
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
