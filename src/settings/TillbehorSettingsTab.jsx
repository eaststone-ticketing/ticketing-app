import { useEffect, useState } from 'react'
import { updateSetting } from '../api.js'
import { useTillbehorCatalog } from '../Helpers/TillbehorCatalogContext.jsx'
import {
  createTillbehorId,
  mergeTillbehorCatalog,
  normalizeTillbehorEntry,
  tillbehorCatalogSettingsPayload,
} from '../Helpers/tillbehorCatalogDefaults.js'

function emptyDraft(existing = []) {
  return {
    id: '',
    name: '',
    defaultPrice: 0,
    vals: [],
    _existingIds: existing.map((t) => t.id),
  }
}

function toDraft(entry, existing = []) {
  return {
    id: entry.id,
    name: entry.name,
    defaultPrice: entry.defaultPrice ?? 0,
    vals: (entry.vals || []).map((v) => ({
      label: v.label,
      options: (v.options || []).map((o) => ({
        label: o.label,
        priceDelta: o.priceDelta ?? 0,
      })),
    })),
    _existingIds: existing.map((t) => t.id),
  }
}

function fromDraft(draft, existing) {
  const name = draft.name.trim()
  if (!name) throw new Error('Namn krävs.')

  const id =
    draft.id ||
    createTillbehorId(
      name,
      existing.filter((t) => t.id !== draft.id)
    )

  const defaultPrice = Number(draft.defaultPrice)
  if (!Number.isFinite(defaultPrice)) {
    throw new Error('Standardpris måste vara ett tal.')
  }

  const vals = (draft.vals || []).map((v, i) => {
    const label = String(v.label ?? '').trim()
    if (!label) throw new Error(`Val ${i + 1} saknar namn.`)
    return {
      label,
      options: (v.options || [])
        .map((o) => ({
          label: String(o.label ?? '').trim(),
          priceDelta: Number(o.priceDelta) || 0,
        }))
        .filter((o) => o.label),
    }
  })

  return normalizeTillbehorEntry({
    id,
    name,
    defaultPrice,
    vals,
  })
}

function valsSummary(vals) {
  if (!vals?.length) return 'Inga val'
  return vals
    .map((v) =>
      v.options?.length
        ? `${v.label} (${v.options.length})`
        : `${v.label} (fritext)`
    )
    .join(' · ')
}

export default function TillbehorSettingsTab({ onCancel }) {
  const { tillbehorCatalog: live, setTillbehorCatalog, loading } = useTillbehorCatalog()
  const [list, setList] = useState(() => mergeTillbehorCatalog(live))
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setList(mergeTillbehorCatalog(live))
  }, [live])

  function startCreate() {
    setError('')
    setEditing(emptyDraft(list))
  }

  function startEdit(entry) {
    setError('')
    setEditing(toDraft(entry, list))
  }

  function cancelEdit() {
    setEditing(null)
    setError('')
  }

  async function persist(nextList) {
    const normalized = mergeTillbehorCatalog(nextList)
    setSaving(true)
    setError('')
    try {
      await updateSetting('tillbehorCatalog', tillbehorCatalogSettingsPayload(normalized))
      setTillbehorCatalog(normalized)
      setList(normalized)
      setEditing(null)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Kunde inte spara tillbehör.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveEdit() {
    try {
      const entry = fromDraft(editing, list)
      const others = list.filter((t) => t.id !== editing.id)
      if (others.some((t) => t.name === entry.name)) {
        throw new Error('Ett tillbehör med det namnet finns redan.')
      }
      const next = editing.id
        ? list.map((t) => (t.id === editing.id ? entry : t))
        : [...list, entry]
      await persist(next)
    } catch (err) {
      setError(err.message || 'Kunde inte spara.')
    }
  }

  async function handleDelete(entry) {
    const confirmed = window.confirm(
      `Ta bort tillbehöret "${entry.name}"?\n\nBefintliga ordrar behåller sina sparade val.`
    )
    if (!confirmed) return
    await persist(list.filter((t) => t.id !== entry.id))
  }

  function updateVal(index, patch) {
    setEditing((prev) => {
      const vals = prev.vals.map((v, i) => (i === index ? { ...v, ...patch } : v))
      return { ...prev, vals }
    })
  }

  function addVal() {
    setEditing((prev) => ({
      ...prev,
      vals: [...prev.vals, { label: '', options: [] }],
    }))
  }

  function removeVal(index) {
    setEditing((prev) => ({
      ...prev,
      vals: prev.vals.filter((_, i) => i !== index),
    }))
  }

  function moveVal(index, dir) {
    setEditing((prev) => {
      const next = [...prev.vals]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return { ...prev, vals: next }
    })
  }

  function addOption(valIndex) {
    setEditing((prev) => {
      const vals = prev.vals.map((v, i) =>
        i === valIndex
          ? { ...v, options: [...(v.options || []), { label: '', priceDelta: 0 }] }
          : v
      )
      return { ...prev, vals }
    })
  }

  function updateOption(valIndex, optIndex, patch) {
    setEditing((prev) => {
      const vals = prev.vals.map((v, i) => {
        if (i !== valIndex) return v
        const options = (v.options || []).map((o, j) =>
          j === optIndex ? { ...o, ...patch } : o
        )
        return { ...v, options }
      })
      return { ...prev, vals }
    })
  }

  function removeOption(valIndex, optIndex) {
    setEditing((prev) => {
      const vals = prev.vals.map((v, i) => {
        if (i !== valIndex) return v
        return { ...v, options: (v.options || []).filter((_, j) => j !== optIndex) }
      })
      return { ...prev, vals }
    })
  }

  if (loading) {
    return <p className="settings-help">Laddar…</p>
  }

  return (
    <div className="settings-panel settings-panel-tillbehor">
      <p className="settings-help">
        Skapa tillbehör med standardpris och val. Tomma alternativ = fritextfält. Varje
        alternativ kan justera priset med ± SEK.
      </p>

      {!editing && (
        <>
          <div className="settings-arendetyp-list">
            {list.map((t) => (
              <div key={t.id} className="settings-arendetyp-row settings-tillbehor-row">
                <div className="settings-arendetyp-meta">
                  <strong>
                    {t.name}
                    <span className="settings-tillbehor-price">
                      {' '}
                      · {t.defaultPrice} kr
                    </span>
                  </strong>
                  <span>{valsSummary(t.vals)}</span>
                </div>
                <div className="settings-arendetyp-row-actions">
                  <button type="button" onClick={() => startEdit(t)} disabled={saving}>
                    Redigera
                  </button>
                  <button type="button" onClick={() => handleDelete(t)} disabled={saving}>
                    Ta bort
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="settings-actions">
            <button type="button" onClick={onCancel}>
              Stäng
            </button>
            <button type="button" onClick={startCreate}>
              + Nytt tillbehör
            </button>
          </div>
        </>
      )}

      {editing && (
        <div className="settings-arendetyp-form settings-tillbehor-form">
          <h4>{editing.id ? `Redigera: ${editing.name}` : 'Nytt tillbehör'}</h4>

          <label className="settings-field-row">
            <span>Namn</span>
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
            />
          </label>

          <label className="settings-field-row">
            <span>Standardpris (kr)</span>
            <input
              type="number"
              value={editing.defaultPrice}
              onChange={(e) =>
                setEditing((p) => ({ ...p, defaultPrice: e.target.value }))
              }
            />
          </label>

          <div className="settings-tillbehor-vals">
            <div className="settings-tillbehor-vals-header">
              <strong>Val</strong>
              <button type="button" onClick={addVal}>
                + Lägg till val
              </button>
            </div>

            {editing.vals.map((val, valIndex) => (
              <div key={valIndex} className="settings-tillbehor-val-card">
                <div className="settings-tillbehor-val-toolbar">
                  <label className="settings-field-row">
                    <span>Val-namn</span>
                    <input
                      type="text"
                      value={val.label}
                      onChange={(e) => updateVal(valIndex, { label: e.target.value })}
                      placeholder="t.ex. Form"
                    />
                  </label>
                  <div className="settings-arendetyp-row-actions">
                    <button type="button" onClick={() => moveVal(valIndex, -1)}>
                      ↑
                    </button>
                    <button type="button" onClick={() => moveVal(valIndex, 1)}>
                      ↓
                    </button>
                    <button type="button" onClick={() => removeVal(valIndex)}>
                      Ta bort val
                    </button>
                  </div>
                </div>

                {(val.options || []).length === 0 ? (
                  <p className="settings-help">
                    Inga alternativ — visas som fritextfält. Lägg till alternativ för
                    dropdown.
                  </p>
                ) : (
                  <div className="settings-tillbehor-options">
                    {val.options.map((opt, optIndex) => (
                      <div key={optIndex} className="settings-tillbehor-option-row">
                        <input
                          type="text"
                          value={opt.label}
                          placeholder="Alternativ"
                          onChange={(e) =>
                            updateOption(valIndex, optIndex, { label: e.target.value })
                          }
                        />
                        <label className="settings-tillbehor-delta">
                          ± SEK
                          <input
                            type="number"
                            value={opt.priceDelta}
                            onChange={(e) =>
                              updateOption(valIndex, optIndex, {
                                priceDelta: e.target.value,
                              })
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => removeOption(valIndex, optIndex)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button type="button" onClick={() => addOption(valIndex)}>
                  + Alternativ
                </button>
              </div>
            ))}
          </div>

          {error && <p className="settings-error">{error}</p>}

          <div className="settings-actions">
            <button type="button" onClick={cancelEdit} disabled={saving}>
              Avbryt
            </button>
            <button type="button" onClick={handleSaveEdit} disabled={saving}>
              {saving ? 'Sparar…' : 'Spara'}
            </button>
          </div>
        </div>
      )}

      {!editing && error && <p className="settings-error">{error}</p>}
    </div>
  )
}
