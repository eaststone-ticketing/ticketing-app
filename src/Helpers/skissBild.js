import { updateBild } from '../api.js'

export function isPdfKey(key = '') {
  return String(key).toLowerCase().endsWith('.pdf')
}

export function isSkissBild(bild) {
  return Number(bild?.attr?.skiss) === 1
}

/** Set one bild as skiss and clear skiss on all other bilder for the same ärende. */
export async function setExclusiveSkiss(arendeBilder, targetId, enabled) {
  const updates = []
  for (const bild of arendeBilder) {
    const currently = Number(bild?.attr?.skiss) === 1
    const shouldBe = enabled && Number(bild.id) === Number(targetId)
    if (currently === shouldBe) continue
    const nextAttr = { ...(bild.attr ?? {}), skiss: shouldBe ? 1 : 0 }
    updates.push(
      updateBild(bild.id, { attr: nextAttr }).then(() => ({
        id: bild.id,
        attr: nextAttr,
      }))
    )
  }
  return Promise.all(updates)
}
