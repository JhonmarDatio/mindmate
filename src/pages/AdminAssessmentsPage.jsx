import { useState, useEffect } from 'react'
import { CounselorLayout } from '../components/Layout'
import { getAllAssessments, markInterventionDone } from '../utils/databaseUtils'
import { generateCounselorSuggestions } from '../utils/aiSuggestionsUtils'
import { Search, SlidersHorizontal, Users, X, CheckCircle2, Sparkles, Loader } from 'lucide-react'

const stressLevelColor = {
  Low:      'bg-green-50 text-green-500 border-green-100',
  Mild:     'bg-yellow-50 text-yellow-600 border-yellow-100',
  Moderate: 'bg-orange-50 text-orange-500 border-orange-100',
  High:     'bg-red-50 text-red-400 border-red-100',
}

const getCopingStrategies = (level) => {
  const strategies = {
    Low: [
      'Continue maintaining a healthy sleep schedule of 7-9 hours.',
      'Engage in your favorite hobbies and creative activities during free time.',
      'Practice daily gratitude journaling - write 3 things you\'re thankful for.',
      'Stay connected with friends and family through regular catch-ups.',
      'Keep up with physical exercise - aim for 30 minutes of activity daily.',
      'Maintain a balanced diet with plenty of fruits and vegetables.',
      'Practice mindfulness or meditation for 5-10 minutes daily.',
      'Set healthy boundaries between study time and personal time.',
    ],
    Mild: [
      'Take short 5-10 minute breaks between study sessions to recharge.',
      'Practice deep breathing exercises: inhale for 4, hold for 4, exhale for 4.',
      'Create a weekly schedule to balance academics, leisure, and rest.',
      'Try the Pomodoro Technique: 25 minutes of focus, then 5-minute break.',
      'Stay hydrated - drink at least 8 glasses of water daily.',
      'Limit screen time before bed to improve sleep quality.',
      'Listen to calming music or nature sounds while studying.',
      'Reach out to a friend or classmate when feeling overwhelmed.',
      'Practice progressive muscle relaxation before sleep.',
      'Set realistic daily goals and celebrate small achievements.',
      'Take short walks outdoors to clear your mind and refresh.',
      'Use positive self-talk and affirmations to boost confidence.',
    ],
    Moderate: [
      'Schedule a consultation with the school counselor for additional support.',
      'Try time management techniques like the Eisenhower Matrix (urgent vs important).',
      'Start a journal to express your thoughts, feelings, and concerns freely.',
      'Talk to a trusted friend, family member, or mentor about your workload.',
      'Practice box breathing: inhale 4, hold 4, exhale 4, hold 4.',
      'Break large projects into smaller, manageable tasks with specific deadlines.',
      'Identify and challenge negative thought patterns - reframe them positively.',
      'Establish a consistent sleep routine - same bedtime and wake time daily.',
      'Reduce caffeine intake, especially in the afternoon and evening.',
      'Join a study group or peer support network for academic help.',
      'Practice saying "no" to additional commitments when feeling overwhelmed.',
      'Engage in physical activities like jogging, dancing, or sports.',
      'Try guided meditation apps or videos (Headspace, Calm, Insight Timer).',
      'Create a calm study environment - organized, quiet, and well-lit.',
      'Use a worry journal - write down anxious thoughts then set them aside.',
      'Connect with campus support services or student wellness programs.',
    ],
    High: [
      '🚨 PRIORITY: Schedule a face-to-face consultation with the school counselor immediately.',
      'Practice immediate grounding techniques: 5 things you see, 4 you hear, 3 you touch, 2 you smell, 1 you taste.',
      'Break overwhelming tasks into micro-goals - focus on just the next small step.',
      'Limit caffeine and sugar intake - these can increase anxiety levels.',
      'Prioritize 7-9 hours of quality sleep - create a relaxing bedtime routine.',
      'Reach out to the NCMH Crisis Hotline (1553) if experiencing thoughts of self-harm.',
      'Talk to a trusted adult, counselor, or therapist about your feelings.',
      'Practice deep breathing: 4-7-8 technique (inhale 4, hold 7, exhale 8).',
      'Temporarily reduce commitments - it\'s okay to step back and prioritize your health.',
      'Avoid isolation - spend time with supportive friends or family members.',
      'Consider professional therapy or counseling services on or off campus.',
      'Call Hopeline Philippines (0917-558-4673) for 24/7 support.',
      'Practice self-compassion - you\'re doing your best in a difficult situation.',
      'Engage in physical movement - even a 10-minute walk can help.',
      'Identify one small task you can accomplish today to regain a sense of control.',
      'Remove stressors temporarily - take a break from social media if needed.',
      'Create a safety plan with emergency contacts readily available.',
      'Remember: Asking for help is a sign of strength, not weakness.',
      'Explore on-campus mental health resources and support groups.',
      'Practice radical acceptance - acknowledge difficult emotions without judgment.',
    ],
  }
  return strategies[level] || ['Reflect on your current tasks and take short restorative breaks.']
}

const AdminAssessmentsPage = () => {
  const [assessments, setAssessments]             = useState([])
  const [loading, setLoading]                     = useState(true)
  const [filterStressLevel, setFilterStressLevel] = useState('')
  const [showDone, setShowDone]                   = useState(false)
  const [searchTerm, setSearchTerm]               = useState('')
  const [selectedAssessment, setSelectedAssessment] = useState(null)
  const [markingId, setMarkingId]                 = useState(null)
  const [successMsg, setSuccessMsg]               = useState('')
  const [aiSuggestions, setAiSuggestions]         = useState([])
  const [loadingAI, setLoadingAI]                 = useState(false)
  const [suggestionsFromAI, setSuggestionsFromAI] = useState(true)

  const fetchAssessments = async () => {
    setLoading(true)
    const { assessments: data, error } = await getAllAssessments(filterStressLevel || null)
    if (!error) setAssessments(data || [])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchAssessments() }, [filterStressLevel])

  // Generate (or load cached) AI recommendations when the modal opens
  const selectedId = selectedAssessment?.id
  useEffect(() => {
    if (!selectedId) return
    let cancelled = false
    setAiSuggestions([])
    setLoadingAI(true)
    generateCounselorSuggestions(selectedId, selectedAssessment.stress_level || 'Low')
      .then(({ suggestions, fromAI }) => {
        if (cancelled) return
        setAiSuggestions(suggestions)
        setSuggestionsFromAI(fromAI)
      })
      .finally(() => { if (!cancelled) setLoadingAI(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  const handleMarkDone = async (e, assessment) => {
    e.stopPropagation()
    setMarkingId(assessment.id)
    const { success, error } = await markInterventionDone(assessment.id)
    if (success) {
      // Update local state immediately — Supabase is now the source of truth
      setAssessments((prev) => prev.map((a) =>
        a.id === assessment.id ? { ...a, intervention_done: true } : a
      ))
      setSelectedAssessment(null)
      setSuccessMsg(`Intervention marked as done for ${assessment.student_name || 'student'}.`)
      setTimeout(() => setSuccessMsg(''), 4000)
    } else {
      setSuccessMsg(`Error: ${error}`)
      setTimeout(() => setSuccessMsg(''), 4000)
    }
    setMarkingId(null)
  }

  // Split into active (not done) and completed (done)
  const activeAssessments    = assessments.filter((a) => !a.intervention_done)
  const completedAssessments = assessments.filter((a) => a.intervention_done)
  const displayList          = showDone ? completedAssessments : activeAssessments

  const filteredAssessments = displayList.filter((a) => {
    const q = searchTerm.toLowerCase()
    const name = (a.consent_status ? (a.student_name || '') : 'anonymous').toLowerCase()
    return !searchTerm || name.includes(q) || (a.stress_level || '').toLowerCase().includes(q)
  })

  return (
    <CounselorLayout pageTitle={
      <span className="flex items-center gap-2">
        <Users className="h-6 w-6 shrink-0 text-emerald-700" />
        <span>Student Assessment Records</span>
      </span>
    }>
      <p className="text-gray-500 text-sm mb-6 -mt-2">View, filter, and manage student assessment submissions.</p>

      {/* Success toast */}
      {successMsg && (
        <div className={`mb-4 p-3 rounded-xl text-sm font-medium border ${
          successMsg.startsWith('Error')
            ? 'bg-red-50 border-red-200 text-red-700'
            : 'bg-green-50 border-green-200 text-green-700'
        }`}>
          {successMsg}
        </div>
      )}

      {/* Filters row */}
      <div className="grid gap-3 mb-6 rounded-2xl border border-emerald-900/10 bg-white p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,11rem)] xl:grid-cols-[minmax(0,1fr)_11rem_auto]">
        {/* Search */}
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search student records"
            placeholder="Search by student name or stress level..."
            className="w-full pl-10 pr-4 min-h-11 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-gray-600"
          />
        </div>

        {/* Stress level filter */}
        <div className="relative w-full min-w-0 flex items-center">
          <SlidersHorizontal className="absolute left-3.5 w-4 h-4 text-gray-600 pointer-events-none" />
          <select aria-label="Filter by stress level"
            value={filterStressLevel}
            onChange={(e) => setFilterStressLevel(e.target.value)}
            className="w-full pl-10 pr-8 min-h-11 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none text-gray-700 font-medium cursor-pointer"
          >
            <option value="">All Levels</option>
            <option value="Low">Low</option>
            <option value="Mild">Mild</option>
            <option value="Moderate">Moderate</option>
            <option value="High">High</option>
          </select>
        </div>

        {/* Active / Done toggle */}
        <div className="grid grid-cols-2 gap-1 bg-gray-100 rounded-xl p-1 sm:col-span-2 xl:col-span-1">
          <button
            onClick={() => setShowDone(false)}
            className={`min-h-11 px-2 rounded-lg text-xs font-semibold transition-all ${
              !showDone ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Active
            {activeAssessments.length > 0 && (
              <span className="ml-1.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {activeAssessments.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowDone(true)}
            className={`min-h-11 px-2 rounded-lg text-xs font-semibold transition-all ${
              showDone ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Completed
            {completedAssessments.length > 0 && (
              <span className="ml-1.5 bg-gray-200 text-gray-600 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {completedAssessments.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table role="table" className="block w-full border-collapse text-left xl:table">
            <thead role="rowgroup" className="sr-only xl:not-sr-only xl:table-header-group">
              <tr role="row" className="border-b border-gray-100 bg-white">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600 w-2/5">Student</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600">Date</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600 text-center">Score</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600 text-center">Stress Level</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600 text-center">Consent</th>
                {!showDone && (
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600 text-center">Action</th>
                )}
              </tr>
            </thead>
            <tbody role="rowgroup" className="block divide-y divide-emerald-900/10 xl:table-row-group">
              {loading ? (
                <tr role="row" className="block xl:table-row">
                  <td role="cell" colSpan={showDone ? 5 : 6} className="block px-6 py-12 text-center text-sm text-gray-600 xl:table-cell">
                    Loading student data records...
                  </td>
                </tr>
              ) : filteredAssessments.length === 0 ? (
                <tr role="row" className="block xl:table-row">
                  <td role="cell" colSpan={showDone ? 5 : 6} className="block px-6 py-12 text-center text-sm text-gray-600 xl:table-cell">
                    {showDone ? 'No completed interventions yet.' : 'No active assessments found.'}
                  </td>
                </tr>
              ) : (
                filteredAssessments.map((assessment, index) => {
                  const consented   = assessment.consent_status === true
                  const stressLevel = assessment.stress_level || 'Low'
                  const percentage  = assessment.percentage || 0
                  const studentName = consented ? (assessment.student_name || 'Unknown Student') : 'Anonymous'
                  const isDone      = assessment.intervention_done === true

                  return (
                    <tr
                      role="row"
                      key={assessment.id || index}
                      onClick={() => setSelectedAssessment(assessment)}
                      className={`group grid grid-cols-2 gap-x-4 gap-y-3 p-4 transition-colors cursor-pointer sm:grid-cols-4 xl:table-row xl:p-0 ${
                        isDone ? 'bg-gray-50/50 opacity-70' : 'hover:bg-gray-50/80'
                      }`}
                    >
                      <td role="cell" className="col-span-full min-w-0 text-sm font-semibold xl:px-4 xl:py-3.5">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedAssessment(assessment)
                          }}
                          className="flex min-h-11 max-w-full items-center gap-2 rounded-md text-left focus-visible:outline-emerald-600"
                        >
                          {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
                          <span className={`min-w-0 break-words underline decoration-emerald-700/30 underline-offset-4 group-hover:text-emerald-600 transition-colors ${
                            !consented ? 'text-gray-600 italic font-medium' : isDone ? 'text-gray-600 line-through' : 'text-gray-700 font-semibold'
                          }`}>
                            {studentName}
                          </span>
                        </button>
                      </td>
                      <td role="cell" className="text-sm text-gray-600 font-medium xl:px-4 xl:py-3.5 xl:whitespace-nowrap">
                        <span aria-hidden="true" className="mb-1 block text-xs text-gray-600 xl:hidden">Date</span>
                        {new Date(assessment.created_at).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric',
                        })}
                      </td>
                      <td role="cell" className="text-sm font-bold text-gray-800 xl:px-4 xl:py-3.5 xl:text-center">
                        <span aria-hidden="true" className="mb-1 block text-xs font-medium text-gray-600 xl:hidden">Score</span>
                        {percentage}%
                      </td>
                      <td role="cell" className="xl:px-4 xl:py-3.5 xl:text-center xl:whitespace-nowrap">
                        <span aria-hidden="true" className="mb-1 block text-xs font-medium text-gray-600 xl:hidden">Stress Level</span>
                        <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border min-w-[75px] text-center capitalize ${stressLevelColor[stressLevel]}`}>
                          {stressLevel.toLowerCase()}
                        </span>
                      </td>
                      <td role="cell" className={`text-sm font-semibold xl:px-4 xl:py-3.5 xl:text-center xl:whitespace-nowrap ${consented ? 'text-emerald-700' : 'text-gray-600'}`}>
                        <span aria-hidden="true" className="mb-1 block text-xs font-medium text-gray-600 xl:hidden">Consent</span>
                        {consented ? 'Yes' : 'No'}
                      </td>
                      {!showDone && (
                        <td role="cell" className="col-span-full border-t border-gray-100 pt-3 xl:border-0 xl:px-4 xl:py-3.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => handleMarkDone(e, assessment)}
                            disabled={markingId === assessment.id}
                            className="flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-700 hover:text-white bg-emerald-50 hover:bg-emerald-700 border border-emerald-200 px-3 rounded-xl transition-colors disabled:opacity-50 xl:mx-auto xl:w-auto"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {markingId === assessment.id ? 'Saving...' : 'Mark Done'}
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white w-full max-w-lg rounded-2xl p-4 sm:p-6 shadow-xl relative border border-gray-100">
            <button
              onClick={(e) => { e.stopPropagation(); setSelectedAssessment(null) }}
              aria-label="Close assessment details"
              className="absolute right-4 top-4 p-3 bg-teal-50/60 text-teal-600 rounded-full hover:bg-teal-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Done badge */}
            {selectedAssessment.intervention_done && (
              <div className="flex items-center gap-2 mb-4 p-3 pr-14 bg-emerald-50 border border-emerald-200 rounded-xl">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <p className="text-xs font-semibold text-emerald-700">Intervention completed</p>
              </div>
            )}

            <h3 className="pr-12 text-base font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4">
              Assessment Details
            </h3>

            <div className="grid grid-cols-2 gap-4 break-words mb-5 text-sm">
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Student</p>
                <p className={`font-semibold mt-0.5 ${!selectedAssessment.consent_status ? 'text-gray-600 italic' : 'text-gray-800'}`}>
                  {selectedAssessment.consent_status ? (selectedAssessment.student_name || 'Unknown Student') : 'Anonymous'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Date</p>
                <p className="font-medium text-gray-700 mt-0.5">
                  {new Date(selectedAssessment.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  {' • '}
                  {new Date(selectedAssessment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Score</p>
                <p className="font-bold text-gray-800 mt-0.5">
                  {selectedAssessment.score ?? Math.round((selectedAssessment.percentage * 63) / 100)} / 63
                  {' '}({selectedAssessment.percentage || 0}%)
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">Stress Level</p>
                <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border text-center capitalize ${stressLevelColor[selectedAssessment.stress_level || 'Low']}`}>
                  {(selectedAssessment.stress_level || 'Low').toLowerCase()}
                </span>
              </div>
            </div>

            <div className="mb-5">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5 text-gray-500 font-bold text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                  <span>{suggestionsFromAI ? 'AI-Powered Intervention Recommendations' : 'Standard Intervention Guidelines'}</span>
                </div>
                {loadingAI && (
                  <div className="flex items-center gap-1.5 text-[10px] text-purple-600">
                    <Loader className="w-3 h-3 animate-spin" />
                    <span>Generating...</span>
                  </div>
                )}
              </div>
              
              {loadingAI ? (
                <div className="space-y-1.5">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="flex gap-2.5 items-start p-2.5 bg-gray-50/60 rounded-xl animate-pulse">
                      <div className="w-4 h-3 bg-gray-200 rounded"></div>
                      <div className="flex-1 h-3 bg-gray-200 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {(aiSuggestions.length > 0 ? aiSuggestions : getCopingStrategies(selectedAssessment.stress_level || 'Low')).map((strategy, idx) => (
                    <div key={idx} className="flex gap-2.5 items-start p-2.5 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-xl hover:shadow-sm transition-shadow">
                      <span className="text-xs font-bold text-purple-600 w-4 text-right mt-0.5">{idx + 1}.</span>
                      <p className="text-xs text-gray-700 leading-relaxed font-medium">{strategy}</p>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="mt-3 p-2 bg-purple-50 rounded-lg border border-purple-100">
                <p className="text-[10px] text-purple-700 flex items-start gap-1.5">
                  <Sparkles className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  <span>
                    {suggestionsFromAI
                      ? 'Professional intervention recommendations generated by AI based on assessment results. Use as guidance for clinical decision-making.'
                      : 'AI recommendations are unavailable right now; showing standard guidelines for this stress level. Use as guidance for clinical decision-making.'}
                  </span>
                </p>
              </div>
            </div>

            {/* Mark done button inside modal */}
            {!selectedAssessment.intervention_done && (
              <button
                onClick={(e) => handleMarkDone(e, selectedAssessment)}
                disabled={markingId === selectedAssessment.id}
                className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-semibold transition disabled:opacity-50 mb-3"
              >
                <CheckCircle2 className="w-4 h-4" />
                {markingId === selectedAssessment.id ? 'Saving...' : 'Mark Intervention as Done'}
              </button>
            )}

            <p className="text-[10px] text-center text-gray-600 border-t border-gray-50 pt-3">
              Use these results as reference for face-to-face consultation only.
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 p-4 bg-gray-50 border border-gray-100 rounded-xl text-[11px] text-gray-600 leading-relaxed shadow-inner">
        <p className="font-bold text-gray-500 mb-1">Data Privacy Directive:</p>
        <ul className="list-disc list-inside space-y-0.5 pl-1">
          <li>Only consented records show the student's name. Non-consented records are shown as Anonymous.</li>
          <li>Marking a record as done moves it to the Completed tab. The data is preserved and not deleted.</li>
        </ul>
      </div>
    </CounselorLayout>
  )
}

export default AdminAssessmentsPage
