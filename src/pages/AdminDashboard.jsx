import { useState, useEffect } from 'react'
import { CounselorLayout } from '../components/Layout'
import { getDashboardStats, getAllAssessments } from '../utils/databaseUtils'
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts'
import { FileText, AlertTriangle, TrendingUp, Users, Eye, EyeOff } from 'lucide-react'

const AdminDashboard = () => {
  const [stats, setStats] = useState(null)
  const [recentSubmissions, setRecentSubmissions] = useState([])
  const [allAssessments, setAllAssessments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { stats: dashboardStats, error: statsError } = await getDashboardStats()

        if (statsError) {
          setError(statsError)
          setStats(null)
        } else {
          setStats(dashboardStats)
        }

        // All submissions (non-consented ones come back anonymised)
        const { assessments } = await getAllAssessments()
        setAllAssessments(assessments || [])
        setRecentSubmissions((assessments || []).slice(0, 5))
      } catch (err) {
        console.error('Dashboard error:', err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  const pieData = stats
    ? [
        { name: 'Low', value: stats.stressDistribution.Low || 0 },
        { name: 'Mild', value: stats.stressDistribution.Mild || 0 },
        { name: 'Moderate', value: stats.stressDistribution.Moderate || 0 },
        { name: 'High', value: stats.stressDistribution.High || 0 },
      ].filter((item) => item.value > 0)
    : []

  // Assessments per day for the last 7 days, by stress level
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    const sameDay = allAssessments.filter((a) => new Date(a.created_at).toDateString() === date.toDateString())
    const count = (level) => sameDay.filter((a) => a.stress_level === level).length
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      Low: count('Low'), Mild: count('Mild'), Moderate: count('Moderate'), High: count('High'),
    }
  })

  // Sakto sa kulay ng dinala mong UI dashboard screenshot
  const COLORS = {
    Low: '#10b981',      // Green
    Mild: '#eab308',     // Yellow/Orange
    Moderate: '#f97316', // Orange Dark
    High: '#ef4444',     // Red
  }

  // Soft background pills para sa listahan sa kanan
  const getStressColor = (level) => {
    const colorMap = {
      Low: 'bg-green-50 text-green-500 border-green-100',
      Mild: 'bg-yellow-50 text-yellow-600 border-yellow-100',
      Moderate: 'bg-orange-50 text-orange-500 border-orange-100',
      High: 'bg-red-50 text-red-400 border-red-100'
    }
    return colorMap[level] || 'bg-gray-50 text-gray-500 border-gray-100'
  }

  if (error) {
    return (
      <CounselorLayout pageTitle="Counselor Dashboard">
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
          <p className="font-semibold">Error loading dashboard:</p>
          <p className="text-sm">{error}</p>
        </div>
      </CounselorLayout>
    )
  }

  return (
    <CounselorLayout pageTitle="Counselor Dashboard">
      <p className="text-gray-500 text-sm mb-8 -mt-2">Overview of student mental health assessment data.</p>

      {/* Modern Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        
        {/* Total Assessments */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mb-3 shadow-lg">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm text-gray-500 font-medium mb-1">Total Assessments</p>
          <p className="text-3xl font-bold text-gray-900">{loading ? '-' : stats?.totalAssessments || 0}</p>
        </div>

        {/* Students at Risk */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="w-11 h-11 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl flex items-center justify-center mb-3 shadow-lg">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm text-gray-500 font-medium mb-1">Students at Risk</p>
          <p className="text-3xl font-bold text-gray-900">{loading ? '-' : stats?.stressDistribution?.High || 0}</p>
        </div>

        {/* Low Stress */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center mb-3 shadow-lg">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm text-gray-500 font-medium mb-1">Low Stress</p>
          <p className="text-3xl font-bold text-gray-900">{loading ? '-' : stats?.stressDistribution?.Low || 0}</p>
        </div>

        {/* Consented */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
          <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center mb-3 shadow-lg">
            <Users className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm text-gray-500 font-medium mb-1">Consented</p>
          <p className="text-3xl font-bold text-gray-900">{loading ? '-' : stats?.consentedCount || 0}</p>
        </div>

      </div>

      {/* Main Charts Section - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        
        {/* Left: Weekly Bar Chart */}
        <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-lg">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wide mb-2">Total Assessments</h3>
              <p className="text-5xl font-bold text-gray-900">{loading ? '-' : stats?.totalAssessments || 0}</p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={weeklyData}
                  margin={{ top: 10, right: 0, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9ca3af', fontSize: 13, fontWeight: 500 }}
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
                    cursor={{ fill: 'rgba(99, 102, 241, 0.05)', radius: 8 }}
                  />
                  <Bar dataKey="High" stackId="a" fill={COLORS.High} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Moderate" stackId="a" fill={COLORS.Moderate} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Mild" stackId="a" fill={COLORS.Mild} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Low" stackId="a" fill={COLORS.Low} radius={[12, 12, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              
              {/* Custom Legend Below Chart */}
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS.High }}></div>
                  <span className="text-xs text-gray-600 font-medium">High Risk</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS.Moderate }}></div>
                  <span className="text-xs text-gray-600 font-medium">Moderate</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS.Mild }}></div>
                  <span className="text-xs text-gray-600 font-medium">Mild</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS.Low }}></div>
                  <span className="text-xs text-gray-600 font-medium">Low</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Donut Chart Distribution */}
        <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-lg">
          <div className="mb-6">
            <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wide mb-2">Stress Distribution</h3>
            <p className="text-5xl font-bold text-gray-900">{loading ? '-' : stats?.totalAssessments || 0}</p>
            <p className="text-xs text-gray-400 mt-2">Total Assessments</p>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-32">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
          ) : pieData.length > 0 ? (
            <div className="flex items-center justify-between gap-8">
              {/* Left: Donut Chart */}
              <div className="flex-shrink-0 w-64 h-64 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="#ffffff"
                      strokeWidth={4}
                    >
                      {pieData.map((entry) => (
                        <Cell key={`cell-${entry.name}`} fill={COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'white',
                        border: 'none',
                        borderRadius: '16px',
                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                        padding: '12px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Right: Legend with Values */}
              <div className="flex-1 space-y-4">
                {[
                  { name: 'High Risk', key: 'High', color: COLORS.High },
                  { name: 'Moderate', key: 'Moderate', color: COLORS.Moderate },
                  { name: 'Mild Stress', key: 'Mild', color: COLORS.Mild },
                  { name: 'Low Stress', key: 'Low', color: COLORS.Low },
                ].map((item) => {
                  const value = stats?.stressDistribution?.[item.key] || 0
                  const total = stats?.totalAssessments || 1
                  const percentage = Math.round((value / total) * 100)
                  
                  return (
                    <div key={item.key}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }}></div>
                          <span className="text-sm text-gray-600 font-medium">{item.name}</span>
                        </div>
                        <span className="text-lg font-bold text-gray-900">{percentage}%</span>
                      </div>
                      <div className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="text-gray-400 text-center py-32 text-sm">No assessment records found</p>
          )}
        </div>
      </div>

      {/* Recent Submissions - Full Width Below */}
      <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-lg">
        <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wide mb-6">Recent Submissions</h3>
        
        {loading ? (
          <p className="text-gray-400 text-center py-12 text-sm">Loading Submissions...</p>
        ) : recentSubmissions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentSubmissions.map((submission, index) => {
              const stressLevel = submission.stress_level
              const percentage = submission.percentage || 0
              const colorClass = getStressColor(stressLevel)
              const isAnonymous = submission.consent_status !== true
              
              const displayStudentName = isAnonymous 
                ? 'Anonymous' 
                : (submission.student_name || 'Unknown Student')

              return (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all">
                  <div className="flex items-center gap-3">
                    {isAnonymous ? (
                      <div className="p-2.5 bg-gray-100 rounded-xl flex-shrink-0">
                        <EyeOff className="w-5 h-5 text-gray-400" />
                      </div>
                    ) : (
                      <div className="p-2.5 bg-emerald-50 rounded-xl flex-shrink-0">
                        <Eye className="w-5 h-5 text-emerald-500" />
                      </div>
                    )}
                    <div>
                      <p className={`text-sm font-bold ${isAnonymous ? 'text-gray-400 italic' : 'text-gray-800'}`}>
                        {displayStudentName}
                      </p>
                      <p className="text-xs text-gray-400 mt-1 font-medium">
                        {new Date(submission.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    <span className="text-sm font-bold text-gray-600">{percentage}%</span>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border capitalize ${colorClass}`}>
                      {stressLevel.toLowerCase()}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-gray-400 text-center py-12 text-sm">No student submissions available</p>
        )}
      </div>

      {/* Static bottom layout information note disclaimer */}
      <div className="mt-6 p-4 bg-[#f8fafc] border border-gray-100 rounded-xl text-xs text-gray-400 flex items-start gap-2.5 shadow-sm">
        <span className="text-sm -mt-0.5">ℹ️</span>
        <p className="leading-relaxed">This dashboard is a support tool only. Assessment results are for reference in face-to-face consultations. Final assessment and intervention must be done by a qualified counselor.</p>
      </div>
    </CounselorLayout>
  )
}

export default AdminDashboard