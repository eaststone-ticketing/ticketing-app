import { useEffect, useMemo, useState } from 'react'
import { useTillbehorCatalog } from '../../Helpers/TillbehorCatalogContext.jsx'
import {
  buildTillbehorAttr,
  getTillbehorById,
} from '../../Helpers/tillbehorCatalogDefaults.js'
import './TillbehorForm.css'

function emptySelections(entry) {
  const next = {}
  for (const val of entry?.vals || []) {
    next[val.label] = ''
  }
  return next
}

/**
 * Catalog-driven tillbehör picker.
 * @param {object} props
 * @param {(attr: object) => void} props.onConfirm
 * @param {() => void} props.onCancel
 * @param {object} [props.initial] - prefill from existing attr { tillbehorId, selections }
 * @param {string} [props.confirmLabel]
 */
export default function TillbehorForm({
  onConfirm,
  onCancel,
  initial = null,
  confirmLabel = 'Lägg till',
}) {
  const { tillbehorCatalog, loading } = useTillbehorCatalog()
  const [tillbehorId, setTillbehorId] = useState(initial?.tillbehorId || '')
  const [selections, setSelections] = useState(() => initial?.selections || {})

  const entry = useMemo(
    () => getTillbehorById(tillbehorId, tillbehorCatalog),
    [tillbehorId, tillbehorCatalog]
  )

  useEffect(() => {
    if (!entry) return
    setSelections((prev) => {
      const next = emptySelections(entry)
      for (const key of Object.keys(next)) {
        if (prev[key] != null && prev[key] !== '') next[key] = prev[key]
      }
      // Prefer initial selections when switching back to same type
      if (initial?.tillbehorId === entry.id && initial?.selections) {
        for (const key of Object.keys(next)) {
          if (initial.selections[key] != null) next[key] = initial.selections[key]
        }
      }
      return next
    })
  }, [entry?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const preview = entry ? buildTillbehorAttr(entry, selections, null) : null

  function handleTypeChange(id) {
    setTillbehorId(id)
    const nextEntry = getTillbehorById(id, tillbehorCatalog)
    setSelections(emptySelections(nextEntry))
  }

  function handleSelectionChange(label, value) {
    setSelections((prev) => ({ ...prev, [label]: value }))
  }

  function handleConfirm() {
    if (!entry || !preview) return
    // Require selects to be filled; free-text can be empty
    for (const val of entry.vals || []) {
      if (val.options?.length > 0 && !String(selections[val.label] || '').trim()) {
        return
      }
    }
    onConfirm?.(preview)
  }

  if (loading) {
    return <div className="tillbehor-form">Laddar tillbehör…</div>
  }

  return (
    <div className="tillbehor-form">
      <select
        className="tillbehor-form-type"
        value={tillbehorId}
        onChange={(e) => handleTypeChange(e.target.value)}
      >
        <option value="">Välj typ</option>
        {tillbehorCatalog.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>

      {entry && (
        <div
          className={`tillbehor-form-vals${
            (entry.vals || []).length > 2 ? ' tillbehor-form-vals-two-col' : ''
          }`}
        >
          {(entry.vals || []).map((val) => (
            <label key={val.label} className="tillbehor-form-val">
              {val.label}
              {val.options?.length > 0 ? (
                <select
                  value={selections[val.label] || ''}
                  onChange={(e) => handleSelectionChange(val.label, e.target.value)}
                >
                  <option value="">Välj {val.label.toLowerCase()}</option>
                  {val.options.map((o) => (
                    <option key={o.label} value={o.label}>
                      {o.label}
                      {o.priceDelta
                        ? ` (${o.priceDelta > 0 ? '+' : ''}${o.priceDelta} kr)`
                        : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={selections[val.label] || ''}
                  onChange={(e) => handleSelectionChange(val.label, e.target.value)}
                />
              )}
            </label>
          ))}
        </div>
      )}

      {preview?.name && (
        <p className="tillbehor-form-preview">
          <strong>{preview.name}</strong>
          <span>{preview.amount} kr</span>
        </p>
      )}

      <div className="tillbehor-form-actions">
        <button type="button" onClick={onCancel}>
          Avbryt
        </button>
        <button type="button" onClick={handleConfirm} disabled={!entry}>
          {confirmLabel}
        </button>
      </div>
    </div>
  )
}
