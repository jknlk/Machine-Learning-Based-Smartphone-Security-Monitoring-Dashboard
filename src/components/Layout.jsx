import { Outlet, Link, useLocation } from 'react-router-dom'
import { Home, Smartphone, AlertTriangle, FileText, BarChart3, Map, Brain, Camera, MapPin, Shield, LogOut } from 'lucide-react'

const Layout = ({ onLogout }) => {
  const location = useLocation()

  const navItems = [
    { path: '/',          icon: Home,          label: 'Dashboard'         },
    { path: '/devices',   icon: Smartphone,    label: 'Devices'           },
    { path: '/alerts',    icon: AlertTriangle, label: 'Alerts'            },
    { path: '/logs',      icon: FileText,      label: 'Activity Logs'     },
    { path: '/analytics', icon: BarChart3,     label: 'Analytics'         },
    { path: '/map',       icon: Map,           label: 'Live Map'          },
    { path: '/ml',        icon: Brain,         label: 'ML Analyzer'       },
    { path: '/face',      icon: Camera,        label: 'Face Detection'    },
    { path: '/geofence',  icon: MapPin,        label: 'Geofencing'        },
    { path: '/evidence',  icon: Shield,        label: 'Intruder Evidence' },
  ]

  return (
    <div className="flex h-screen bg-gray-100">
      <aside className="w-64 bg-white shadow-lg flex flex-col">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-primary">SecurePhone</h1>
          <p className="text-sm text-gray-500">Security Monitor</p>
        </div>

        <nav className="p-4 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link key={item.path} to={item.path}
                className={`flex items-center gap-3 px-4 py-3 mb-1 rounded-lg transition-colors ${
                  isActive ? 'bg-primary text-white' : 'text-gray-700 hover:bg-gray-100'
                }`}>
                <Icon size={20} />
                <span className="text-sm">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t">
          <button onClick={onLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <LogOut size={20} />
            <span className="text-sm">Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default Layout
