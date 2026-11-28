import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { supabase } from '../supabaseClient'

export default function CopingRelatedReading({ guideId }) {
  const [status, setStatus] = useState('idle')
  const [articles, setArticles] = useState([])

  const loadArticles = async () => {
    setStatus('loading')
    try {
      const { data, error } = await supabase.functions.invoke('coping-resources', {
        body: { guideId },
      })
      if (error || !Array.isArray(data?.articles)) throw new Error('Related reading unavailable')
      setArticles(data.articles)
      setStatus('loaded')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="border-t border-emerald-100 pt-4" aria-labelledby={`${guideId}-related-heading`}>
      <h3 id={`${guideId}-related-heading`} className="font-bold text-emerald-950">Related Reading</h3>
      <div aria-live="polite">
        {status === 'loading' && <p className="mt-2">Finding articles…</p>}
        {status === 'error' && <p className="mt-2">Articles are temporarily unavailable. Try again or see the WHO guide below.</p>}
        {status === 'loaded' && articles.length === 0 && <p className="mt-2">No matching articles found. See the WHO guide below for more reading.</p>}
        {articles.length > 0 && (
          <ul className="mt-2 divide-y divide-emerald-100">
            {articles.map(({ title, source, url }) => (
              <li key={url}>
                <a href={url} className="flex min-h-11 items-start justify-between gap-3 py-2 text-emerald-800 hover:underline">
                  <span className="min-w-0 break-words">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-xs text-slate-600">{source}</span>
                  </span>
                  <ExternalLink aria-hidden="true" className="mt-1 h-4 w-4 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      {status !== 'loaded' && (
        <button
          type="button"
          onClick={loadArticles}
          disabled={status === 'loading'}
          className="mt-2 min-h-11 rounded-lg border border-emerald-200 px-3 font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-emerald-700 disabled:opacity-60"
        >
          {status === 'error' ? 'Try again' : 'Find related articles'}
        </button>
      )}
    </section>
  )
}
