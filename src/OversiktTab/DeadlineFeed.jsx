import { useState } from 'react'
import { IoMdArrowDropright, IoMdArrowDropdown } from 'react-icons/io'
import getArendenWithDeadlines, { isDeadlinePastDue } from '../Helpers/getArendenWithDeadlines.js'
import linkToArende from '../Helpers/linkToArende.js'
import { useArendeTyper } from '../Helpers/ArendeTyperContext.jsx'
import { formatArendeTypLabel } from '../Helpers/arendeTypeOptions.js'
import './DeadlineFeed.css'

export default function DeadlineFeed({ arenden, setActiveTab, setActiveArende }) {
  const [expandedId, setExpandedId] = useState(null)
  const { arendeTyper } = useArendeTyper()
  const items = getArendenWithDeadlines(arenden)

  return (
    <div className="deadline-feed-container">
      <h3>Deadlines</h3>
      {items.length === 0 ? (
        <p className="deadline-feed-empty">Inga deadlines</p>
      ) : (
        <div className="deadline-feed-list">
          {items.map((arende) => {
            const pastDue = isDeadlinePastDue(arende.attr.deadline)
            const expanded = expandedId === arende.id
            return (
              <div
                key={arende.id}
                className={`deadline-feed-row${pastDue ? ' deadline-feed-row-past-due' : ''}`}
              >
                <div className="deadline-feed-row-main">
                  <button
                    type="button"
                    className="deadline-feed-open"
                    onClick={() => linkToArende(setActiveTab, setActiveArende, arende)}
                  >
                    <span className="deadline-feed-id">#{arende.id}</span>
                    <span className="deadline-feed-name">{arende.avlidenNamn || '—'}</span>
                    <span className="deadline-feed-date">{arende.attr.deadline}</span>
                  </button>
                  <button
                    type="button"
                    className="deadline-feed-toggle"
                    aria-label={expanded ? 'Dölj detaljer' : 'Visa detaljer'}
                    onClick={() => setExpandedId(expanded ? null : arende.id)}
                  >
                    {expanded
                      ? <IoMdArrowDropdown className="deadline-feed-toggle-icon" />
                      : <IoMdArrowDropright className="deadline-feed-toggle-icon" />}
                  </button>
                </div>
                {expanded && (
                  <div className="deadline-feed-details">
                    <p><strong>Ärendetyp:</strong> {formatArendeTypLabel(arende.arendeTyp, arendeTyper) || '—'}</p>
                    <p><strong>Beställare:</strong> {arende.bestallare || '—'}</p>
                    <p><strong>Kyrkogård:</strong> {arende.kyrkogard || '—'}</p>
                    <p><strong>Kvarter:</strong> {arende.kvarter || '—'}</p>
                    <p><strong>Gravnummer:</strong> {arende.gravnummer || '—'}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
