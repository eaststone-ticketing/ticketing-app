import { useEffect, useState } from 'react'
import { updateSetting } from '../api.js'
import { useArendeTyper } from '../Helpers/ArendeTyperContext.jsx'
import {
  APPROVAL_PARTIES,
  PARTY_LABELS,
  createArendeTypId,
  mergeArendeTyper,
  normalizeArendeTyp,
  darkenHex,
  arendeTyperSettingsPayload,
} from '../Helpers/arendeTyperDefaults.js'

function emptyDraft(existing = []) {
  const light = '#c8c8c8'
  const dark = darkenHex(light)
  return {
    id: '',
    name: '',
    colorStart: light,
    colorEnd: light,
    colorDarkStart: dark,
    colorDarkEnd: dark,
    tracks: [],
    combinable: true,
    dependsOn: null,
    _existingIds: existing.map((t) => t.id),
  }
}

function toDraft(entry, existing = []) {
  const lightStart = entry.color?.[0] || '#c8c8c8'
  const lightEnd = entry.color?.[1] || lightStart
  const darkStart = entry.colorDark?.[0] || darkenHex(lightStart)
  const darkEnd = entry.colorDark?.[1] || darkStart
  return {
    id: entry.id,
    name: entry.name,
    colorStart: lightStart,
    colorEnd: lightEnd,
    colorDarkStart: darkStart,
    colorDarkEnd: darkEnd,
    tracks: [...(entry.tracks || [])],
    combinable: entry.combinable !== false,
    dependsOn: entry.dependsOn || null,
    _existingIds: existing.map((t) => t.id),
  }
}

function fromDraft(draft, existing) {
  const name = draft.name.trim()
  if (!name) throw new Error('Namn krävs.')

  const id =
    draft.id ||
    createArendeTypId(
      name,
      existing.filter((t) => t.id !== draft.id)
    )

  const colorStart = draft.colorStart || '#c8c8c8'
  const colorEnd = draft.colorEnd || colorStart
  const colorDarkStart = draft.colorDarkStart || darkenHex(colorStart)
  const colorDarkEnd = draft.colorDarkEnd || colorDarkStart

  const dependsOn = draft.dependsOn || null
  return normalizeArendeTyp({
    id,
    name,
    color: [colorStart, colorEnd],
    colorDark: [colorDarkStart, colorDarkEnd],
    tracks: draft.tracks,
    combinable: dependsOn ? true : draft.combinable,
    dependsOn,
  })
}

function tracksSummary(tracks) {
  if (!tracks?.length) return 'Ingen'
  return tracks.map((p) => PARTY_LABELS[p] || p).join(' + ')
}

export default function ArendeTyperSettingsTab({ onCancel }) {
  const { arendeTyper: live, setArendeTyper, loading } = useArendeTyper()
  const [list, setList] = useState(() => mergeArendeTyper(live))
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setList(mergeArendeTyper(live))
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

  function toggleTrack(party) {
    setEditing((prev) => {
      const has = prev.tracks.includes(party)
      return {
        ...prev,
        tracks: has
          ? prev.tracks.filter((p) => p !== party)
          : APPROVAL_PARTIES.filter((p) => p === party || prev.tracks.includes(p)),
      }
    })
  }

  async function persist(nextList) {
    const normalized = mergeArendeTyper(nextList)
    setSaving(true)
    setError('')
    try {
      await updateSetting('arendeTyper', arendeTyperSettingsPayload(normalized))
      setArendeTyper(normalized)
      setList(normalized)
      setEditing(null)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Kunde inte spara ärendetyper.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveEdit() {
    try {
      const entry = fromDraft(editing, list)
      const others = list.filter((t) => t.id !== editing.id)
      if (others.some((t) => t.name === entry.name)) {
        throw new Error('En typ med det namnet finns redan.')
      }
      if (others.some((t) => t.id === entry.id) && !editing.id) {
        throw new Error('ID-krock — välj ett annat namn.')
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
      `Ta bort ärendetypen "${entry.name}"?\n\nBefintliga ärenden behåller typnamnet i text, men typen försvinner från listor.`
    )
    if (!confirmed) return

    const next = list.filter((t) => t.id !== entry.id)
    const cleaned = next.map((t) =>
      t.dependsOn === entry.id ? { ...t, dependsOn: null } : t
    )
    await persist(cleaned)
  }

  if (loading) {
    return <p className="settings-help">Laddar…</p>
  }

  const dependsOnOptions = list.filter((t) => t.id !== editing?.id)

  return (
    <div className="settings-panel settings-panel-arendetyper">
      <p className="settings-help">
        Skapa och redigera ärendetyper. Godkännandeslingor styrs av fältet tracks.
      </p>

      {!editing && (
        <>
          <div className="settings-arendetyp-list">
            {list.map((t) => (
              <div key={t.id} className="settings-arendetyp-row">
                <span
                  className="settings-arendetyp-swatch"
                  style={{ background: t.color?.[0] || '#ccc' }}
                  title={t.color?.[0]}
                />
                <div className="settings-arendetyp-meta">
                  <strong>{t.name}</strong>
                  <span>
                    Tracks: {tracksSummary(t.tracks)}
                    {' · '}
                    {t.combinable ? 'Kombinerbar' : 'Ej kombinerbar'}
                    {t.dependsOn
                      ? ` · Beror på ${list.find((x) => x.id === t.dependsOn)?.name || t.dependsOn}`
                      : ''}
                  </span>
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
              + Ny ärendetyp
            </button>
          </div>
        </>
      )}

      {editing && (
        <div className="settings-arendetyp-form">
          <h4>{editing.id ? `Redigera: ${editing.name}` : 'Ny ärendetyp'}</h4>

          <label className="settings-field-row">
            <span>Namn</span>
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
            />
          </label>

          <label className="settings-field-row">
            <span>Ljus färg</span>
            <input
              type="color"
              value={editing.colorStart}
              onChange={(e) =>
                setEditing((p) => {
                  const next = e.target.value
                  const syncEnd = p.colorEnd === p.colorStart
                  const syncDark =
                    !p.colorDarkStart ||
                    p.colorDarkStart === darkenHex(p.colorStart)
                  return {
                    ...p,
                    colorStart: next,
                    colorEnd: syncEnd ? next : p.colorEnd,
                    colorDarkStart: syncDark ? darkenHex(next) : p.colorDarkStart,
                    colorDarkEnd: syncDark ? darkenHex(next) : p.colorDarkEnd,
                  }
                })
              }
            />
          </label>

          <label className="settings-field-row">
            <span>Ljus färg (slut)</span>
            <input
              type="color"
              value={editing.colorEnd}
              onChange={(e) => setEditing((p) => ({ ...p, colorEnd: e.target.value }))}
            />
          </label>

          <label className="settings-field-row">
            <span>Mörk färg</span>
            <input
              type="color"
              value={editing.colorDarkStart}
              onChange={(e) =>
                setEditing((p) => ({
                  ...p,
                  colorDarkStart: e.target.value,
                  colorDarkEnd:
                    p.colorDarkEnd === p.colorDarkStart
                      ? e.target.value
                      : p.colorDarkEnd,
                }))
              }
            />
          </label>

          <label className="settings-field-row">
            <span>Mörk färg (slut)</span>
            <input
              type="color"
              value={editing.colorDarkEnd}
              onChange={(e) =>
                setEditing((p) => ({ ...p, colorDarkEnd: e.target.value }))
              }
            />
          </label>

          <div className="settings-arendetyp-tracks">
            <span className="settings-arendetyp-tracks-label">Tracks</span>
            {APPROVAL_PARTIES.map((party) => (
              <label key={party} className="settings-arendetyp-check">
                <input
                  type="checkbox"
                  checked={editing.tracks.includes(party)}
                  onChange={() => toggleTrack(party)}
                />
                {PARTY_LABELS[party]}
              </label>
            ))}
          </div>

          <label className="settings-field-row">
            <span>Beror på</span>
            <select
              value={editing.dependsOn || ''}
              onChange={(e) => {
                const dependsOn = e.target.value || null
                setEditing((p) => ({
                  ...p,
                  dependsOn,
                  combinable: dependsOn ? true : p.combinable,
                }))
              }}
            >
              <option value="">Ingen</option>
              {dependsOnOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <label className="settings-field-row">
            <span>Kombinerbar</span>
            <span className="settings-arendetyp-check">
              <input
                type="checkbox"
                checked={Boolean(editing.dependsOn) || editing.combinable}
                disabled={Boolean(editing.dependsOn)}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, combinable: e.target.checked }))
                }
              />
              med andra typer
            </span>
          </label>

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
