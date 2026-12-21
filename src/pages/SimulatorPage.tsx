import { Link } from 'react-router-dom'
import { useI18n } from '../hooks/useI18n'
import { lessons } from '../sim/lessons'
import { loadDone, st } from '../sim/strings'

export function SimulatorPage() {
  const { lang } = useI18n()
  const done = loadDone()

  return (
    <div className="container page-title">
      <h1>{st(lang, 'title')}</h1>
      <p className="muted" style={{ maxWidth: 760 }}>
        {st(lang, 'intro')}
      </p>
      <div className="sim-how">
        <div>
          <span>1</span>
          {st(lang, 'how1')}
        </div>
        <div>
          <span>2</span>
          {st(lang, 'how2')}
        </div>
        <div>
          <span>3</span>
          {st(lang, 'how3')}
        </div>
      </div>

      <h2 style={{ marginTop: '1.5rem' }}>{st(lang, 'lessons')}</h2>
      <div className="sim-cards">
        {lessons.map((l) => (
          <Link key={l.id} to={`/simulator/${l.id}`} className="sim-card panel">
            <div className="sim-card-num">{l.order}</div>
            <div className="sim-card-body">
              <div className="meta-row" style={{ margin: '0 0 0.35rem' }}>
                <span className="badge">{st(lang, l.level)}</span>
                <span className="badge">{st(lang, 'minutes', { n: l.minutes })}</span>
                {done.includes(l.id) && <span className="badge sim-done">✓ {st(lang, 'done')}</span>}
              </div>
              <h3>{l.title[lang]}</h3>
              <p className="muted">{l.summary[lang]}</p>
              <span className="sim-card-cta">{st(lang, 'open')} →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
