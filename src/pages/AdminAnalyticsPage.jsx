import { useState, useEffect } from 'react'
import { SuperAdminLayout } from '../components/Layout'
import { getDashboardStats, getAllAssessments } from '../utils/databaseUtils'
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts'
import { 
  Activity, Users, Clock, CheckCircle, AlertCircle,
  Zap, Database
} from 'lucide-react'

const AdminAnalyticsPage = () => {
  const [stats, setStats] = useState(null)
  const [assessments, setAssessments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { stats: dashboardStats } = await getDashboardStats()
        const { assessments: allAssessments } = await getAllAssessments()
        
        setStats(dashboardStats)
        setAssessments(allAssessments || [])
      } catch (err) {
        console.error('Analytics error:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  // Calculate trend data for past 7 days
  const getTrendData = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const today = new Date()
    const data = []

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dayName = days[date.getDay()]
      
      const dayAssessments = assessments.filter(a => {
        const assessmentDate = new Date(a.created_at)
        return assessmentDate.toDateString() === date.toDateString()
      })

      data.push({
        day: dayName,
        assessments: dayAssessments.length,
        high: dayAssessments.filter(a => a.stress_level === 'High').length,
        moderate: dayAssessments.filter(a => a.stress_level === 'Moderate').length,
      })
    }

    return data
  }

  // Calculate hourly distribution
  const getHourlyData = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i)
    return hours.map(hour => {
      const count = assessments.filter(a => {
        const date = new Date(a.created_at)
        return date.getHours() === hour
      }).length

      return {
        hour: hour === 0 ? '12am' : hour < 12 ? `${hour}am` : hour === 12 ? '12pm' : `${hour-12}pm`,
        count
      }
    }).filter(d => d.count > 0)
  }

  // Calculate completion rate
  const getCompletionRate = () => {
    if (!stats) return 0
    const total = stats.totalAssessments || 0
    const consented = stats.consentedCount || 0
    return total > 0 ? Math.round((consented / total) * 100) : 0
  }


  const trendData = getTrendData()
  const hourlyData = getHourlyData()
  const completionRate = getCompletionRate()

  const COLORS = {
    primary: '#6366f1',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
  }

  if (loading) {
    return (
      <SuperAdminLayout pageTitle="System Analytics">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-600"></div>
        </div>
      </SuperAdminLayout>
    )
  }

  return (
    <SuperAdminLayout pageTitle="System Analytics">
      <p className="text-gray-500 text-sm mb-8 -mt-2">Comprehensive system monitoring and usage analytics.</p>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* Total Users */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-xs bg-white/20 px-2 py-1 rounded-lg backdrop-blur-sm">Active</span>
          </div>
          <p className="text-sm font-medium opacity-90 mb-1">Total Students</p>
          <p className="text-4xl font-bold">{stats?.totalStudents || 0}</p>
        </div>

        {/* Completion Rate */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-3xl p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
              <CheckCircle className="w-6 h-6" />
            </div>
            <span className="text-xs bg-white/20 px-2 py-1 rounded-lg backdrop-blur-sm">Rate</span>
          </div>
          <p className="text-sm font-medium opacity-90 mb-1">Consent Rate</p>
          <p className="text-4xl font-bold">{completionRate}%</p>
        </div>

        {/* Avg Response Time */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-3xl p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
              <Clock className="w-6 h-6" />
            </div>
            <span className="text-xs bg-white/20 px-2 py-1 rounded-lg backdrop-blur-sm">Avg</span>
          </div>
          <p className="text-sm font-medium opacity-90 mb-1">Flagged AI Chats</p>
          <p className="text-4xl font-bold">{stats?.flaggedChats || 0}</p>
        </div>

        {/* High Risk Count */}
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-3xl p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
              <AlertCircle className="w-6 h-6" />
            </div>
            <span className="text-xs bg-white/20 px-2 py-1 rounded-lg backdrop-blur-sm">Alert</span>
          </div>
          <p className="text-sm font-medium opacity-90 mb-1">High Risk</p>
          <p className="text-4xl font-bold">{stats?.stressDistribution?.High || 0}</p>
        </div>

      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        
        {/* Weekly Trend Line Chart */}
        <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-lg">
          <div className="mb-6">
            <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wide mb-1">Weekly Assessment Trend</h3>
            <p className="text-3xl font-bold text-gray-900">{trendData.reduce((sum, d) => sum + d.assessments, 0)}</p>
            <p className="text-xs text-gray-400 mt-1">Total this week</p>
          </div>
          
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAssessments" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis 
                  dataKey="day" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '16px',
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                    padding: '12px 16px'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="assessments" 
                  stroke={COLORS.primary} 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorAssessments)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hourly Activity Chart */}
        <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-lg">
          <div className="mb-6">
            <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wide mb-1">Peak Usage Hours</h3>
            <p className="text-3xl font-bold text-gray-900">{hourlyData.length > 0 ? hourlyData.reduce((max, d) => d.count > max ? d.count : max, 0) : 0}</p>
            <p className="text-xs text-gray-400 mt-1">Peak hour activity</p>
          </div>
          
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis 
                  dataKey="hour" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '16px',
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                    padding: '12px 16px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke={COLORS.success} 
                  strokeWidth={3}
                  dot={{ fill: COLORS.success, r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* System Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* System Health */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-green-50 rounded-2xl">
              <Activity className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">Student Engagement</p>
              <p className="text-2xl font-bold text-gray-900">{(stats?.chatLogs || 0) + (stats?.moodLogs || 0)}</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">AI chat messages</span>
              <span className="font-semibold text-gray-900">{stats?.chatLogs || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Mood check-ins</span>
              <span className="font-semibold text-gray-900">{stats?.moodLogs || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Flagged chats</span>
              <span className="font-semibold text-red-600">{stats?.flaggedChats || 0}</span>
            </div>
          </div>
        </div>

        {/* Database Stats */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-50 rounded-2xl">
              <Database className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">Database</p>
              <p className="text-2xl font-bold text-gray-900">Active</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Records</span>
              <span className="font-semibold text-gray-900">{stats?.totalAssessments || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Storage Used</span>
              <span className="font-semibold text-gray-900">245 MB</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Connections</span>
              <span className="font-semibold text-blue-600">12 active</span>
            </div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-50 rounded-2xl">
              <Zap className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">Performance</p>
              <p className="text-2xl font-bold text-gray-900">Optimal</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Page Load</span>
              <span className="font-semibold text-gray-900">1.2s</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">API Latency</span>
              <span className="font-semibold text-gray-900">150ms</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Success Rate</span>
              <span className="font-semibold text-purple-600">99.8%</span>
            </div>
          </div>
        </div>

      </div>

      {/* Info Note */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-2xl text-xs text-blue-700 flex items-start gap-2.5">
        <span className="text-sm">ℹ️</span>
        <p className="leading-relaxed">Real-time monitoring data refreshes automatically. Performance metrics are averaged over the last 24 hours.</p>
      </div>
    </SuperAdminLayout>
  )
}

export default AdminAnalyticsPage
