import './ArendeComponentPage.css'
import { useCallback, useEffect, useState } from 'react'
import {
  addTillbehor,
  getTillbehor,
  removeTillbehor,
  updateArende,
  updateTillbehor,
} from '../../../api.js'
import {
  applyArtiklarToArende,
  normalizeArtiklar,
} from '../../../Helpers/artiklarHelpers.js'
import TillbehorForm from '../../TillbehorForm/TillbehorForm.jsx'
import { ComponentEntry } from './ComponentEntry.jsx'

function syncArtiklarOnAdd(arende, attr) {
  const artiklar = normalizeArtiklar(arende?.artiklar)
  const key = attr?.name
  if (!key) return arende
  const amount = typeof attr.amount === 'number' ? attr.amount : Number(attr.amount) || 0
  artiklar[key] = (artiklar[key] || 0) + amount
  return applyArtiklarToArende(arende, artiklar)
}

function syncArtiklarOnRemove(arende, attr) {
  const artiklar = normalizeArtiklar(arende?.artiklar)
  const key = attr?.name
  if (!key || !(key in artiklar)) return arende
  const amount = typeof attr.amount === 'number' ? attr.amount : Number(attr.amount) || 0
  const next = artiklar[key] - amount
  if (next <= 0) delete artiklar[key]
  else artiklar[key] = next
  return applyArtiklarToArende(arende, artiklar)
}

function syncArtiklarOnEdit(arende, oldAttr, newAttr) {
  let next = arende
  if (oldAttr?.name && oldAttr.name !== newAttr?.name) {
    next = syncArtiklarOnRemove(next, oldAttr)
    next = syncArtiklarOnAdd(next, newAttr)
    return next
  }
  if (oldAttr?.name && oldAttr.name === newAttr?.name) {
    const artiklar = normalizeArtiklar(next?.artiklar)
    const amount = typeof newAttr.amount === 'number' ? newAttr.amount : Number(newAttr.amount) || 0
    artiklar[newAttr.name] = amount
    return applyArtiklarToArende(next, artiklar)
  }
  return syncArtiklarOnAdd(next, newAttr)
}

export default function ArendeComponentPage({ arende, setActiveArende, setArenden }) {
  const [mode, setMode] = useState(null) // null | 'create' | 'edit'
  const [editing, setEditing] = useState(null)
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(false)

  const loadItems = useCallback(async () => {
    if (!arende?.id) return
    try {
      const all = await getTillbehor()
      const forArende = (all || []).filter(
        (t) => Number(t.attr?.arendeID) === Number(arende.id)
      )
      setItems(forArende)
    } catch (err) {
      console.error(err)
    }
  }, [arende?.id])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  async function persistArende(updated) {
    await updateArende(updated.id, updated)
    setActiveArende?.(updated)
    setArenden?.((prev) =>
      Array.isArray(prev)
        ? prev.map((a) => (a.id === updated.id ? updated : a))
        : prev
    )
  }

  async function handleAdd(attr) {
    if (!arende?.id || busy) return
    setBusy(true)
    try {
      const withArende = { ...attr, arendeID: arende.id }
      await addTillbehor({ attr: withArende })
      const updated = syncArtiklarOnAdd(arende, withArende)
      await persistArende(updated)
      setMode(null)
      await loadItems()
    } catch (err) {
      console.error(err)
    } finally {
      setBusy(false)
    }
  }

  async function handleEditSave(attr) {
    if (!editing?.id || busy) return
    setBusy(true)
    try {
      const withArende = { ...attr, arendeID: arende.id }
      const oldAttr = editing.attr || {}
      await updateTillbehor(editing.id, { attr: withArende })
      const updated = syncArtiklarOnEdit(arende, oldAttr, withArende)
      await persistArende(updated)
      setEditing(null)
      setMode(null)
      await loadItems()
    } catch (err) {
      console.error(err)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(item) {
    if (!item?.id || busy) return
    const label = item.attr?.name || 'tillbehöret'
    if (!window.confirm(`Ta bort "${label}"?`)) return
    setBusy(true)
    try {
      await removeTillbehor(item.id)
      const updated = syncArtiklarOnRemove(arende, item.attr)
      await persistArende(updated)
      await loadItems()
    } catch (err) {
      console.error(err)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(item) {
    setEditing(item)
    setMode('edit')
  }

  function cancelForm() {
    setMode(null)
    setEditing(null)
  }

  return (
    <div>
      {!mode && (
        <div className="main-arende-component">
          <h3>Tillbehör</h3>
          <div className="component-entry-field">
            {items.map((c) => (
              <ComponentEntry
                key={c.id}
                component={c}
                onEdit={startEdit}
                onDelete={handleDelete}
              />
            ))}
            {items.length === 0 && (
              <p className="tillbehor-empty">Inga tillbehör tillagda.</p>
            )}
          </div>
          <button type="button" onClick={() => setMode('create')} disabled={busy}>
            <strong>+ Lägg till</strong>
          </button>
        </div>
      )}

      {mode === 'create' && (
        <div className="skapa-komponent">
          <div className="skapa-komponent-innehall">
            <h3>Lägg till tillbehör</h3>
            <TillbehorForm onConfirm={handleAdd} onCancel={cancelForm} />
          </div>
        </div>
      )}

      {mode === 'edit' && editing && (
        <div className="skapa-komponent">
          <div className="skapa-komponent-innehall">
            <h3>Redigera tillbehör</h3>
            <TillbehorForm
              initial={{
                tillbehorId: editing.attr?.tillbehorId,
                selections: editing.attr?.selections || {},
              }}
              confirmLabel="Spara"
              onConfirm={handleEditSave}
              onCancel={cancelForm}
            />
          </div>
        </div>
      )}
    </div>
  )
}
