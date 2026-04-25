import { useState } from 'react'
import { Shield, Mail } from 'lucide-react'
import api from '../api/axios'

const Login = ({ onLogin }) => {
  const [step, setStep]         = useState('login')   // 'login' | 'otp'
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp]           = useState('')
  const [demoOtp, setDemoOtp]   = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email, password })
      if (data.requireOTP) {
        setStep('otp')
        if (data.demoOTP) setDemoOtp(data.demoOTP)  // show OTP if email not configured
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/verify-otp', { email, otp })
      onLogin(data.token)
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex justify-center mb-6">
          <div className="bg-primary p-4 rounded-full">
            {step === 'login' ? <Shield size={40} className="text-white" /> : <Mail size={40} className="text-white" />}
          </div>
        </div>

        {step === 'login' ? (
          <>
            <h2 className="text-3xl font-bold text-center mb-2">Welcome Back</h2>
            <p className="text-gray-500 text-center mb-8">Sign in to your security dashboard</p>

            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

            <form onSubmit={handleLogin}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="john@example.com" required />
              </div>
              <div className="mb-6">
                <label className="block text-gray-700 mb-2">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="••••••••" required />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-60">
                {loading ? 'Sending OTP...' : 'Continue'}
              </button>
            </form>

            <div className="mt-6 p-3 bg-gray-50 rounded-lg text-center text-sm text-gray-500">
              <p className="font-medium mb-1">Demo Credentials</p>
              <p>Email: john@example.com</p>
              <p>Password: password123</p>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-3xl font-bold text-center mb-2">Verify OTP</h2>
            <p className="text-gray-500 text-center mb-2">Enter the 6-digit code sent to</p>
            <p className="text-primary font-medium text-center mb-8">{email}</p>

            {demoOtp && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-center">
                <p className="text-sm text-blue-600 font-medium">Demo OTP (email not configured)</p>
                <p className="text-2xl font-bold text-blue-700 tracking-widest mt-1">{demoOtp}</p>
              </div>
            )}

            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

            <form onSubmit={handleVerifyOtp}>
              <div className="mb-6">
                <label className="block text-gray-700 mb-2">6-Digit OTP</label>
                <input
                  type="text" value={otp} onChange={e => setOtp(e.target.value)}
                  maxLength={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-center text-2xl tracking-widest font-bold"
                  placeholder="000000" required
                />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-60">
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>
            </form>

            <button onClick={() => { setStep('login'); setError(''); setDemoOtp('') }}
              className="w-full mt-3 text-gray-500 hover:text-gray-700 text-sm">
              ← Back to login
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default Login
