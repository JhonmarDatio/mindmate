import { useState, useEffect } from 'react'
import { CounselorLayout } from '../components/Layout'
import { getHighRiskStudents, getHighRiskMessages } from '../utils/databaseUtils'
import { AlertCircle, Users, MessageSquare } from 'lucide-react'

const stressLevelColor = {
  Moderate: 'bg-orange-50 text-orange-500 border-orange-100',
  High:     'bg-red-50 text-red-400 border-red-100',
}

const AdminRiskMonitoringPage = () => {
  const [highRiskAssessments, setHighRiskAssessments] = useState([])
  const [flaggedChats, setFlaggedChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    const fetchHighRiskData = async () => {
      setLoading(true)
      // Latest assessment per student only — a student who has since improved drops off the list.
      // Non-consented students come back as Anonymous (no name/email).
      const [students, chats] = await Promise.all([getHighRiskStudents(), getHighRiskMessages(30)])

      if (students.error || chats.error) setLoadError(students.error || chats.error)
      // High first, then newest
      const order = { High: 0, Moderate: 1 }
      setHighRiskAssessments(
        (students.highRiskStudents || []).sort(
          (a, b) => order[a.stress_level] - order[b.stress_level] || new Date(b.created_at) - new Date(a.created_at)
        )
      )
      setFlaggedChats(chats.riskMessages || [])
      setLoading(false)
    }

    fetchHighRiskData()
  }, [])

  return (
    <CounselorLayout pageTitle={
      <span className="flex items-center gap-2">
        <AlertCircle className="h-6 w-6 shrink-0 text-red-600" />
        <span>High-Risk Indicators</span>
      </span>
    }>
      <p className="text-gray-500 text-sm mb-6 -mt-2">
        Students with Moderate or High stress levels that may need face-to-face consultation.
      </p>

      {/* Warning Banner */}
      <div className="mb-6 p-4 bg-amber-50/60 border border-amber-200/80 rounded-xl">
        <p className="text-amber-800 text-xs leading-relaxed font-medium">
          <strong className="text-amber-900 font-bold">Important:</strong> These flags are used ONLY as
          reference for face-to-face consultations. This system does NOT automatically diagnose or label
          students. Final assessment must be done by a qualified counselor.
        </p>
      </div>

      {loadError && (
        <div className="mb-4 p-3 rounded-xl text-sm border bg-red-50 border-red-200 text-red-700">
          Could not load all risk data: {loadError}
        </div>
      )}

      {/* Flagged chat messages */}
      {!loading && flaggedChats.length > 0 && (
        <div className="mb-6">
          <h2 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
            <MessageSquare className="w-4 h-4 text-red-500" />
            AI Chat Messages Flagged for Risk
            <span className="bg-red-100 text-red-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{flaggedChats.length}</span>
          </h2>
          <div className="space-y-2">
            {flaggedChats.map((chat) => (
              <div key={chat.id} className="bg-white border border-red-100 rounded-2xl p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <p className="text-sm font-bold text-gray-800">
                    {chat.student_name}
                    {chat.student_email && <span className="ml-2 text-xs font-medium text-gray-500">{chat.student_email}</span>}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(chat.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <p className="text-sm text-gray-700 line-clamp-3">&ldquo;{chat.message}&rdquo;</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
        <Users className="w-4 h-4 text-orange-500" />
        Students Whose Latest Assessment Is Moderate or High
      </h2>

      {/* List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 p-6 sm:p-12 text-center text-sm text-gray-600">
          Loading high-risk indicator records...
        </div>
      ) : highRiskAssessments.length === 0 ? (
        <div className="bg-emerald-50/40 border border-emerald-100 rounded-xl p-6 sm:p-12 text-center">
          <div className="text-3xl mb-2">✅</div>
          <p className="text-emerald-900 font-bold text-sm">No High-Risk Cases Detected</p>
          <p className="text-emerald-700 text-xs mt-1">
            All student submissions are currently at normal or safe stress thresholds.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {highRiskAssessments.map((assessment, index) => {
            const studentName = assessment.consent_status
              ? (assessment.student_name || 'Unknown Student')
              : 'Anonymous (no consent)'
            const stressLevel = assessment.stress_level || 'Moderate'

            return (
              <div
                key={assessment.id || index}
                className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between hover:border-gray-200 transition-all"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 bg-orange-50 border-orange-100 text-orange-400">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 break-words">
                    <h4 className="text-sm font-bold text-gray-800">{studentName}</h4>
                    {assessment.student_email && (
                      <p className="text-xs text-gray-600 mt-0.5">{assessment.student_email}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 mt-0.5 text-gray-600 text-xs font-medium">
                      <span>
                        {new Date(assessment.created_at).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric',
                        })}
                      </span>
                      <span>•</span>
                      <span>
                        {new Date(assessment.created_at).toLocaleTimeString([], {
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3 sm:shrink-0 sm:border-0 sm:pt-0">
                  <span className="text-sm font-bold text-gray-800 tracking-tight">
                    <span className="font-medium text-gray-600">Score </span>{assessment.percentage || 0}%
                  </span>
                  <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border min-w-[85px] text-center capitalize ${stressLevelColor[stressLevel]}`}>
                    {stressLevel.toLowerCase()}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="mt-6 p-4 bg-gray-50 border border-gray-100 rounded-xl text-[11px] text-gray-600 leading-relaxed shadow-inner">
        <p className="font-bold text-gray-500 mb-1">Recommended Response Protocol:</p>
        <ul className="list-disc list-inside space-y-0.5 pl-1">
          <li><strong className="text-gray-500 font-semibold">HIGH Risk:</strong> Prioritize for urgent counseling.</li>
          <li><strong className="text-gray-500 font-semibold">MODERATE Risk:</strong> Schedule standard check-in and provide self-care materials.</li>
          <li>Always coordinate with school administrative workflows before initiating emergency escalations.</li>
        </ul>
      </div>
    </CounselorLayout>
  )
}

export default AdminRiskMonitoringPage
