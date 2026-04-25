# Smartphone Security Monitoring Dashboard

A modern web application for monitoring smartphone security using ML-based behavioral analysis and anomaly detection.

## Features

- **Dashboard** - Real-time overview of device status and security metrics
- **Device Monitor** - Track multiple devices with live status updates
- **Security Alerts** - View and manage security incidents with captured evidence
- **Activity Logs** - Comprehensive event logging with search and filtering
- **Analytics** - Visualize ML confidence scores and security trends

## Tech Stack

- React 18
- React Router v6
- Chart.js for data visualization
- Tailwind CSS for styling
- Vite for fast development
- Lucide React for icons

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The application will open at `http://localhost:3000`

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Demo Login

Use any email and password to login to the demo application.

## Project Structure

```
src/
├── components/
│   └── Layout.jsx          # Main layout with sidebar navigation
├── pages/
│   ├── Login.jsx           # Authentication page
│   ├── Dashboard.jsx       # Main dashboard with stats and charts
│   ├── DeviceMonitor.jsx   # Device management and monitoring
│   ├── SecurityAlerts.jsx  # Security alerts with evidence viewer
│   ├── ActivityLogs.jsx    # Searchable activity log table
│   └── Analytics.jsx       # Analytics and reporting charts
├── App.jsx                 # Main app with routing
├── main.jsx               # Application entry point
└── index.css              # Global styles
```

## Features Overview

### Dashboard
- Real-time device statistics
- Security score tracking
- Recent events timeline
- ML confidence trend chart

### Device Monitor
- Multiple device management
- Battery and location tracking
- Online/offline status
- Remote actions (lock, alarm)

### Security Alerts
- Alert severity levels (high, medium, low)
- Captured evidence viewer
- ML confidence scores
- Quick action buttons

### Activity Logs
- Searchable event history
- Device filtering
- Event type categorization
- Export functionality

### Analytics
- ML confidence trends
- Alert distribution charts
- Weekly activity patterns
- Device status overview
- Key insights and recommendations

## Next Steps

To connect this frontend to a backend:

1. Create Express.js API server
2. Set up MongoDB database
3. Implement Socket.io for real-time updates
4. Add authentication with JWT
5. Integrate ML model for anomaly detection
6. Build React Native mobile app for data collection

## License

MIT
