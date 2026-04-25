import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import DeviceMonitor from './pages/DeviceMonitor'
import SecurityAlerts from './pages/SecurityAlerts'
import ActivityLogs from './pages/ActivityLogs'
import Analytics from './pages/Analytics'
import LiveMap from './pages/LiveMap'
import MLAnalyzer from './pages/MLAnalyzer'
import FaceDetection from './pages/FaceDetection'
import Geofencing from './pages/Geofencing'
import IntruderEvidence from './pages/IntruderEvidence'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'))

  const handleLogin = (token) => {
    localStorage.setItem('token', token)
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setIsAuthenticated(false)
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={
          isAuthenticated ? <Navigate to="/" /> : <Login onLogin={handleLogin} />
        } />

        <Route path="/" element={
          isAuthenticated ? <Layout onLogout={handleLogout} /> : <Navigate to="/login" />
        }>
          <Route index          element={<Dashboard />}        />
          <Route path="devices"   element={<DeviceMonitor />}    />
          <Route path="alerts"    element={<SecurityAlerts />}   />
          <Route path="logs"      element={<ActivityLogs />}     />
          <Route path="analytics" element={<Analytics />}        />
          <Route path="map"       element={<LiveMap />}          />
          <Route path="ml"        element={<MLAnalyzer />}       />
          <Route path="face"      element={<FaceDetection />}    />
          <Route path="geofence"  element={<Geofencing />}       />
          <Route path="evidence"  element={<IntruderEvidence />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
