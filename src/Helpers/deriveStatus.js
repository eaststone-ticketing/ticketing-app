function asList(value) {
  return Array.isArray(value) ? value : []
}

export function hasGodkannande(godkannanden, godkannare) {
  return asList(godkannanden).some((g) => g?.godkannare === godkannare)
}

export function hasPendingAnsokan(ansokan, till) {
  return asList(ansokan).some((a) => a?.till === till)
}

function joinParties(parties) {
  if (parties.length === 0) return ''
  if (parties.length === 1) return parties[0]
  if (
    parties.length === 2 &&
    parties.includes('kund') &&
    parties.includes('kyrkogård')
  ) {
    return 'kund och kyrkogård'
  }
  return parties.join(' och ')
}

/**
 * Derive workflow status from approval facts on an ärende.
 * Does not handle terminal statuses (Stängt, raderad, LEGACY) — leave those alone.
 *
 * @param {{ godkannanden?: unknown, ansokan?: unknown }} fields
 * @param {string[]} [requiredParties] parties that must approve (from resolveTracks)
 * @returns {string}
 */
export default function deriveStatus(
  { godkannanden, ansokan } = {},
  requiredParties = ['kund', 'kyrkogård']
) {
  const parties = Array.isArray(requiredParties) ? requiredParties : []

  if (parties.length === 0) return 'Redo'

  const approved = parties.filter((p) => hasGodkannande(godkannanden, p))
  const pending = parties.filter((p) => hasPendingAnsokan(ansokan, p))
  const waiting = parties.filter((p) => !approved.includes(p))

  if (approved.length === parties.length) return 'Redo'

  if (approved.length === 0) {
    if (pending.length === 0) return 'Nytt'
    return `Väntar svar av ${joinParties(pending)}`
  }

  const done = approved[0]
  const waitingPending = waiting.filter((p) => pending.includes(p))

  if (waitingPending.length > 0) {
    return `Godkänd av ${done}, väntar svar av ${joinParties(waitingPending)}`
  }

  return `Godkänd av ${done}`
}
