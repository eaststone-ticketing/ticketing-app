import { updateArende } from '../api.js'

export function normalizeAttr(attr) {
  if (attr && typeof attr === 'object' && !Array.isArray(attr)) return { ...attr }
  if (typeof attr === 'string' && attr.trim()) {
    try {
      const parsed = JSON.parse(attr)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return { ...parsed }
    } catch {
      /* ignore */
    }
  }
  return {}
}

/** Return a copy of attr without deadline. */
export function attrWithoutDeadline(attr) {
  const next = normalizeAttr(attr)
  delete next.deadline
  return next
}

/**
 * Set or clear arende.attr.deadline.
 * Pass an empty string / null / undefined to remove the deadline.
 */
export default async function setDeadline(arende, deadline, { setArenden, setActiveArende } = {}) {
  const nextAttr = normalizeAttr(arende.attr)
  const cleaned = typeof deadline === 'string' ? deadline.trim() : ''
  if (cleaned) {
    nextAttr.deadline = cleaned
  } else {
    delete nextAttr.deadline
  }

  const updatedArende = { ...arende, attr: nextAttr }

  if (setArenden) {
    setArenden((prev) =>
      prev.map((a) => (a.id === arende.id ? updatedArende : a))
    )
  }
  if (setActiveArende) {
    setActiveArende((prev) =>
      prev && prev.id === arende.id ? { ...prev, attr: nextAttr } : prev
    )
  }

  await updateArende(arende.id, { attr: nextAttr })
  return updatedArende
}
