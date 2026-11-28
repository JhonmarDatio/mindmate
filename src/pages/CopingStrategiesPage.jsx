import { useState } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'
import { StudentLayout } from '../components/Layout'
import CopingRelatedReading from '../components/CopingRelatedReading'
import { getCopingStrategies } from '../utils/assessmentUtils'
import { copingGuides } from './copingGuides'

const levels = ['Low', 'Mild', 'Moderate', 'High']

const startingGuide = {
  Low: 'study-breaks',
  Mild: 'grounding',
  Moderate: 'journaling',
  High: 'asking-for-support',
}

const CopingStrategiesPage = () => {
  const [selectedLevel, setSelectedLevel] = useState('Low')
  const [openGuide, setOpenGuide] = useState(null)
  const recommendedGuide = copingGuides.find((guide) => guide.id === startingGuide[selectedLevel])

  return (
    <StudentLayout>
      <div className="mx-auto max-w-5xl">
        <header className="rounded-3xl border border-emerald-900/10 bg-[#e3f3ed] p-5 sm:p-8">
          <BookOpen aria-hidden="true" className="mb-4 h-8 w-8 text-emerald-700" />
          <h1 className="text-3xl font-bold tracking-tight text-emerald-950 sm:text-4xl">Coping Strategies</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-950/80 sm:text-base">
            Find a guide for stressful school days, from getting through a presentation to asking someone for support.
          </p>
        </header>

        <section aria-labelledby="stress-heading" className="mt-6 rounded-2xl border border-emerald-900/10 bg-white p-4 sm:p-6">
          <h2 id="stress-heading" className="text-lg font-bold text-emerald-950">Choose a stress level</h2>
          <div role="group" aria-labelledby="stress-heading" className="mt-3 grid max-w-sm grid-cols-4 gap-1 rounded-xl bg-emerald-50 p-1">
            {levels.map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={selectedLevel === level}
                onClick={() => setSelectedLevel(level)}
                className={`min-h-11 rounded-lg px-1 text-sm font-semibold transition-colors focus-visible:outline-emerald-700 ${
                  selectedLevel === level ? 'bg-emerald-800 text-white' : 'text-emerald-950 hover:bg-emerald-100'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-950">
            {selectedLevel === 'High' && (
              <p className="mb-2 font-semibold">{getCopingStrategies('High')[0].title}</p>
            )}
            <p className="font-medium">Suggested reading</p>
            <a
              href={`#${recommendedGuide.id}`}
              onClick={() => setOpenGuide(recommendedGuide.id)}
              className="mt-1 inline-block font-semibold text-emerald-800 underline underline-offset-4"
            >
              {recommendedGuide.title}
            </a>
          </div>
          <details className="group mt-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md text-sm font-semibold text-emerald-900 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden">
              More suggestions for this level
              <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-180" />
            </summary>
            <ul className="ml-5 list-disc space-y-2 pb-1 pt-2 text-sm leading-relaxed text-slate-700">
              {getCopingStrategies(selectedLevel).map(({ title }) => <li key={title}>{title}</li>)}
            </ul>
          </details>
        </section>

        <section aria-labelledby="library-heading" className="mt-8">
          <h2 id="library-heading" className="mb-4 text-2xl font-bold tracking-tight text-emerald-950">Reading Library</h2>
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {copingGuides.map(({ id, topic, icon: Icon, title, summary, reading, steps, example, prompt }) => (
              <details
                key={id}
                id={id}
                open={openGuide === id}
                className="group scroll-mt-4 rounded-2xl border border-emerald-900/10 bg-white shadow-sm open:border-emerald-200"
              >
                <summary
                  onClick={(event) => {
                    event.preventDefault()
                    setOpenGuide(openGuide === id ? null : id)
                  }}
                  className="flex cursor-pointer list-none gap-3 rounded-2xl p-4 hover:bg-emerald-50/60 focus-visible:outline-emerald-700 sm:gap-4 sm:p-5 [&::-webkit-details-marker]:hidden"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-emerald-800">{topic}</span>
                    <span className="mt-1 block text-lg font-bold leading-snug text-emerald-950">{title}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-slate-600">{summary}</span>
                    <span className="mt-3 block text-sm font-semibold text-emerald-800 group-open:hidden">Read guide</span>
                  </span>
                  <ChevronDown aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-emerald-800 group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-emerald-100 px-4 py-5 text-sm leading-relaxed text-slate-700 sm:px-5">
                  {reading.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  <div>
                    <h3 className="mb-2 font-bold text-emerald-950">Try it</h3>
                    <ol className="ml-5 list-decimal space-y-2">
                      {steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-4">
                    <h3 className="mb-1 font-bold text-emerald-950">School-day example</h3>
                    <p>{example}</p>
                  </div>
                  <div>
                    <h3 className="mb-1 font-bold text-emerald-950">Reflect</h3>
                    <p>{prompt}</p>
                  </div>
                  <CopingRelatedReading guideId={id} />
                </div>
              </details>
            ))}
          </div>
        </section>

        <p className="mt-6 text-sm text-slate-600">
          Further reading from the World Health Organization.{' '}
          <a href="https://www.who.int/publications/i/item/9789240003927" className="font-semibold text-emerald-800 underline underline-offset-4">
            Doing What Matters in Times of Stress
          </a>
        </p>
      </div>
    </StudentLayout>
  )
}

export default CopingStrategiesPage
