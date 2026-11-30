import { getStenObjekt, updateArende, updateStenObjekt } from '../api.js'
import laggTillTrace from '../laggTillTrace.jsx'

export function isHamtad(arende) {
  return arende?.attr?.hamtad === 1
}

function normalizeAttr(attr) {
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

/** Non-sockel stenObjekt linked to the ärende. */
function linkedNonSockelStones(stenar, arendeID) {
  return stenar.filter(
    (s) =>
      Number(s.attr?.arendeID) === Number(arendeID) &&
      s.attr?.modell !== 'Sockel'
  )
}

/**
 * Toggle arende.attr.hamtad and sync linked non-sockel sten status
 * (checked → "I lager", unchecked → "Behöver hämtas").
 */
export default async function toggleHamtad(arende, { setArenden, setActiveArende } = {}) {
  const newValue = isHamtad(arende) ? 0 : 1
  const nextAttr = { ...normalizeAttr(arende.attr), hamtad: newValue }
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

  const stenar = await getStenObjekt()
  const linked = linkedNonSockelStones(stenar, arende.id)
  const status = newValue === 1 ? 'I lager' : 'Behöver hämtas'

  await Promise.all(
    linked.map((s) =>
      updateStenObjekt(s.id, {
        attr: { ...s.attr, status },
      })
    )
  )

  await laggTillTrace(`markerade stenmaterial som "${status}"`, arende)

  return updatedArende
}
