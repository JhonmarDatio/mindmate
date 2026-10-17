import React from 'react'
import { Link } from 'react-router-dom'
import { StudentLayout } from '../components/Layout'
import { useAuth } from '../contexts/AuthContext'
import { ArrowRight, BarChart3, MessagesSquare, Smile, BookOpen, ShieldCheck } from 'lucide-react'

const features = [
  {
    path: '/assessment',
    title: 'Mental Health Assessment',
    desc: 'Complete a short assessment to understand your current stress and wellness levels.',
    icon: BarChart3,
  },
  {
    path: '/mood-tracker',
    title: 'Mood Tracker',
    desc: 'Check in with yourself daily and watch your mood over time.',
    icon: Smile,
  },
  {
    path: '/chat',
    title: 'Chat Support',
    desc: 'Talk to MindMate for encouragement, coping tips, and emotional support.',
    icon: MessagesSquare,
  },
  {
    path: '/coping-strategies',
    title: 'Coping Strategies',
    desc: 'Explore simple tools to help you manage stress, anxiety, and overwhelm.',
    icon: BookOpen,
  },
]

const StudentDashboard = () => {
  const { user } = useAuth()
  const userName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Student'

  return (
    <StudentLayout>
    <div className="flex min-h-[calc(100vh-2rem)] flex-col bg-[#f8fbfa] px-4 pb-2 pt-2 sm:px-6 lg:px-8">
      <section className="relative mb-6 min-h-[195px] w-full overflow-hidden rounded-2xl bg-[#e6f4ef] px-8 py-5 sm:px-10 sm:py-6">
          <div className="relative z-10 max-w-2xl">
            <p className="mb-1 text-lg font-medium text-[#064e3b]">Welcome back,</p>
            <h1 className="mb-2 text-4xl font-bold tracking-tight text-[#064e3b] sm:text-5xl">
              Hi, {userName} <span aria-hidden="true">👋</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#4d7480] sm:text-lg">
              Your mental health matters. Explore the tools below to check in with
              yourself and find support.
            </p>
          </div>
          <div className="absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-[#c3e6d8] opacity-80" />
          <div className="absolute bottom-0 right-20 text-[#278b70] opacity-90">
            <svg aria-hidden="true" viewBox="0 0 120 150" className="h-36 w-28">
              <path d="M60 150V55M60 83C38 68 27 51 25 31M60 103c24-16 34-33 36-54M60 64C77 52 84 38 85 20" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="5" />
              <path d="M25 31c-2 18 8 31 29 40-2-19-12-33-29-40ZM96 29c-18 4-29 15-36 34 20-3 32-14 36-34ZM85 20c-14 6-22 17-25 34 17-5 25-16 25-34Z" fill="currentColor" />
            </svg>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <Link
                key={feature.path}
                to={feature.path}
                className="group flex min-h-[136px] items-start gap-6 rounded-2xl border border-[#d7e9e4] bg-white px-6 py-5 transition-all hover:border-[#8dcdb9] hover:shadow-lg hover:shadow-emerald-900/5"
              >
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-[#d7f1e8] text-[#087f68]">
                  <Icon className="h-7 w-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="mb-2 text-lg font-bold text-[#064e3b]">{feature.title}</h3>
                  <p className="max-w-sm text-sm leading-relaxed text-[#5c7b83]">{feature.desc}</p>
                </div>
                <ArrowRight className="mt-2 h-5 w-5 flex-shrink-0 text-[#087f68] transition-transform group-hover:translate-x-1" />
              </Link>
            )
          })}
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-6xl items-center gap-5 rounded-2xl border border-[#d7e9e4] bg-[#e8f5f1] px-7 py-4 text-[#4d7480]">
          <ShieldCheck className="h-9 w-9 flex-shrink-0 fill-[#087f68] text-white" />
          <div className="h-12 w-px bg-[#a9d4c7]" />
          <p className="text-xs leading-relaxed sm:text-sm">
            This system is for support purposes only and is not a substitute for professional mental health services.
            If you are in crisis, please contact your guidance counselor or the{' '}
            <span className="font-bold text-[#087f68]">National Center for Mental Health (NCMH) Crisis Hotline 1553.</span>
          </p>
        </div>
      </div>
    </StudentLayout>
  )
}

export default StudentDashboard
