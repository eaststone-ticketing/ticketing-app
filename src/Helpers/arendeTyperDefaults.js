/** Canonical default ärendetyper catalog (settings key: arendeTyper). */

export const APPROVAL_PARTIES = ['kund', 'kyrkogård']

export const PARTY_LABELS = {
  kund: 'Kund',
  kyrkogård: 'Kyrkogård',
}

export const DEFAULT_ARENDE_TYPER = [
  {
    id: 'ny-sten',
    name: 'Ny sten',
    color: ['#d3e5ff', '#d3e5ff'],
    colorDark: ['#374b64', '#374b64'],
    tracks: ['kund', 'kyrkogård'],
    combinable: false,
    dependsOn: null,
  },
  {
    id: 'nyinskription',
    name: 'Nyinskription',
    color: ['#ffd3f2', '#ffd3f2'],
    colorDark: ['#6e4b5f', '#6e4b5f'],
    tracks: ['kund', 'kyrkogård'],
    combinable: true,
    dependsOn: null,
  },
  {
    id: 'stabilisering',
    name: 'Stabilisering',
    color: ['#f5d3b3', '#f5d3b3'],
    colorDark: ['#645037', '#645037'],
    tracks: [],
    combinable: true,
    dependsOn: null,
  },
  {
    id: 'rengoring',
    name: 'Rengöring',
    color: ['#fff8d3', '#fff8d3'],
    colorDark: ['#6e643c', '#6e643c'],
    tracks: [],
    combinable: true,
    dependsOn: null,
  },
  {
    id: 'inspektion',
    name: 'Inspektion',
    color: ['#fcffd3', '#fcffd3'],
    colorDark: ['#5a6437', '#5a6437'],
    tracks: [],
    combinable: true,
    dependsOn: null,
  },
  {
    id: 'ommalning',
    name: 'Ommålning',
    color: ['#ffd3d3', '#ffd3d3'],
    colorDark: ['#6e4646', '#6e4646'],
    tracks: [],
    combinable: true,
    dependsOn: null,
  },
  {
    id: 'omslipning',
    name: 'Omslipning',
    color: ['#dcd3ff', '#dcd3ff'],
    colorDark: ['#554b73', '#554b73'],
    tracks: [],
    combinable: true,
    dependsOn: 'nyinskription',
  },
  {
    id: 'ovrigt',
    name: 'Övrigt',
    color: ['#c8c8c8', '#c8c8c8'],
    colorDark: ['#505550', '#505550'],
    tracks: [],
    combinable: true,
    dependsOn: null,
  },
  {
    id: 'hogalid',
    name: 'Högalid',
    color: ['#fdb1b1', '#fdb1b1'],
    colorDark: ['#734646', '#734646'],
    tracks: [],
    combinable: false,
    dependsOn: null,
  },
  {
    id: 'lilla-dalen',
    name: 'Lilla Dalen',
    color: ['#d3ffe5', '#d3ffe5'],
    colorDark: ['#376450', '#376450'],
    tracks: [],
    combinable: false,
    dependsOn: null,
  },
]

const DEFAULT_BY_ID = new Map(DEFAULT_ARENDE_TYPER.map((t) => [t.id, t]))

function slugifyId(name) {
  return String(name ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `typ-${Date.now()}`
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)))
}

/** Simple darken for hex colors when colorDark is missing on custom types. */
export function darkenHex(hex, factor = 0.45) {
  const raw = String(hex || '').trim()
  const m = raw.match(/^#?([0-9a-f]{6})$/i)
  if (!m) return raw || '#505050'
  const n = parseInt(m[1], 16)
  const r = clampByte(((n >> 16) & 255) * factor)
  const g = clampByte(((n >> 8) & 255) * factor)
  const b = clampByte((n & 255) * factor)
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`
}

function normalizeColor(color, fallback = ['#c8c8c8', '#c8c8c8']) {
  if (Array.isArray(color) && color.length >= 1) {
    const start = String(color[0] || fallback[0])
    const end = String(color[1] || start)
    return [start, end]
  }
  if (typeof color === 'string' && color.trim()) {
    return [color.trim(), color.trim()]
  }
  return [...fallback]
}

function normalizeTracks(tracks) {
  if (!Array.isArray(tracks)) return []
  const seen = new Set()
  for (const party of tracks) {
    if (APPROVAL_PARTIES.includes(party)) seen.add(party)
  }
  return APPROVAL_PARTIES.filter((p) => seen.has(p))
}

export function normalizeArendeTyp(entry, index = 0) {
  const name = String(entry?.name ?? '').trim()
  const id =
    String(entry?.id ?? '').trim() ||
    (name ? slugifyId(name) : `typ-${index + 1}`)

  const def = DEFAULT_BY_ID.get(id)
  const color = normalizeColor(entry?.color, def?.color)

  let colorDark
  if (entry?.colorDark != null) {
    colorDark = normalizeColor(entry.colorDark, def?.colorDark)
  } else if (def?.colorDark) {
    colorDark = normalizeColor(def.colorDark)
  } else {
    colorDark = [darkenHex(color[0]), darkenHex(color[1] || color[0])]
  }

  return {
    id,
    name: name || id,
    color,
    colorDark,
    tracks: normalizeTracks(entry?.tracks),
    combinable: entry?.combinable !== false,
    dependsOn: entry?.dependsOn ? String(entry.dependsOn) : null,
  }
}

/** Unwrap settings value: { typer: [...] } or legacy bare array. */
export function extractArendeTyperList(value) {
  if (Array.isArray(value)) return value
  if (value && Array.isArray(value.typer)) return value.typer
  return null
}

/** Settings API requires a JSON object (not a bare array). */
export function arendeTyperSettingsPayload(list) {
  return { typer: mergeArendeTyper(list) }
}

/** Normalize a stored catalog. Empty/missing → full defaults (first seed). */
export function mergeArendeTyper(stored) {
  const raw = extractArendeTyperList(stored) ?? (Array.isArray(stored) ? stored : null)

  if (!raw || raw.length === 0) {
    return DEFAULT_ARENDE_TYPER.map((t, i) => normalizeArendeTyp(t, i))
  }

  const defaultOrder = new Map(DEFAULT_ARENDE_TYPER.map((t, i) => [t.id, i]))
  const list = raw.map((t, i) => normalizeArendeTyp(t, i))
  list.sort((a, b) => {
    const ai = defaultOrder.has(a.id) ? defaultOrder.get(a.id) : 1000
    const bi = defaultOrder.has(b.id) ? defaultOrder.get(b.id) : 1000
    if (ai !== bi) return ai - bi
    return a.name.localeCompare(b.name, 'sv')
  })
  return list
}

export function createArendeTypId(name, existing = []) {
  const base = slugifyId(name)
  const ids = new Set(existing.map((t) => t.id))
  if (!ids.has(base)) return base
  let n = 2
  while (ids.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}
