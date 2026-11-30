const CLOSED_STATUSES = new Set(['Stängt', 'raderad', 'LEGACY'])

function todayIsoLocal() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Open ärenden that have attr.deadline, past-due first then soonest upcoming. */
export default function getArendenWithDeadlines(arenden) {
  const today = todayIsoLocal()
  return (arenden ?? [])
    .filter((a) => a && !CLOSED_STATUSES.has(a.status) && a.attr?.deadline)
    .slice()
    .sort((a, b) => {
      const da = a.attr.deadline
      const db = b.attr.deadline
      const aPast = da < today
      const bPast = db < today
      if (aPast !== bPast) return aPast ? -1 : 1
      if (da !== db) return da < db ? -1 : 1
      return (a.id ?? 0) - (b.id ?? 0)
    })
}

export function isDeadlinePastDue(deadline) {
  if (!deadline) return false
  return deadline < todayIsoLocal()
}
