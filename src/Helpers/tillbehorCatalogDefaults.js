/** Canonical default tillbehör catalog (settings key: tillbehorCatalog). */

const STONE_MATERIALS = [
  'Black',
  'Swedish Black',
  'Impala',
  'Pandang',
  'Imperial',
  'Romantic red',
  'Vånga',
  'Multired',
  'Bohus red',
  'Blue pearl',
  'Black pearl',
  'Bahama Blue',
  'Paradiso',
  'Himalaya',
  'Crystal',
  'Bohus silver',
  'Övrigt',
]

function opts(...labels) {
  return labels.map((label) => ({ label, priceDelta: 0 }))
}

export const DEFAULT_TILLBEHOR_CATALOG = [
  {
    id: 'brons',
    name: 'Brons',
    defaultPrice: 2500,
    vals: [{ label: 'Namn', options: [] }],
  },
  {
    id: 'lykta',
    name: 'Lykta',
    defaultPrice: 2200,
    vals: [
      { label: 'Material', options: opts(...STONE_MATERIALS) },
      { label: 'Modell', options: opts('A', 'B', 'C', 'Övrigt') },
      { label: 'Storlek', options: opts('12,5 x 25', '15 x 25', '15 x 30', 'Övrigt') },
    ],
  },
  {
    id: 'lykthus',
    name: 'Lykthus',
    defaultPrice: 3800,
    vals: [
      {
        label: 'Form',
        options: opts('Valvram', 'Gotisk', 'Fyrkant', 'Oval', 'Hjärta', 'Övrigt'),
      },
      {
        label: 'Storlek',
        options: opts(
          'Mini 12 bred 24/25 h',
          'Liten 14 bred 32/33 h',
          'Normal 18 bred 37/38 h',
          '18 cm oval',
          '18 cm hjärta',
          '21 cm hjärta',
          'Övrigt'
        ),
      },
      {
        label: 'Färg',
        options: opts(
          'Ljus hållbarhetslackerad',
          'Guldpläterad',
          'Silver blank',
          'Silver kulblästrad',
          'Mörkpatinerad',
          'Övrigt'
        ),
      },
      { label: 'Glasfärg', options: opts('Klart', 'Gul') },
      { label: 'Glasmönster', options: opts('Slätt', 'Mönstrat') },
    ],
  },
  {
    id: 'marmor',
    name: 'Marmor',
    defaultPrice: 1800,
    vals: [
      {
        label: 'Välj',
        options: opts(
          'Duva, vit',
          'Duva, guld',
          'Duva, brons',
          'Sparv',
          'Ängel, stående',
          'Ängel, sittande',
          'Ängel, huvud',
          'Övrigt'
        ),
      },
    ],
  },
  {
    id: 'porslinsportratt',
    name: 'Porslinsporträtt',
    defaultPrice: 2500,
    vals: [
      { label: 'Form', options: opts('Oval', 'Square', 'Övrigt') },
      {
        label: 'Storlek',
        options: opts(
          '7 x 9',
          '8 x 10',
          '9 x 12',
          '10 x 13',
          '11 x 15',
          '13 x 18',
          '18 x 24',
          'Annan storlek'
        ),
      },
      { label: 'Färg', options: opts('Colour', 'B/W', 'Sepia', 'Övrigt') },
      {
        label: 'Kant',
        options: opts(
          'Gold',
          'Silver',
          'White',
          'Black',
          'White edge with thin line',
          'Övrigt'
        ),
      },
    ],
  },
  {
    id: 'vas',
    name: 'Vas',
    defaultPrice: 2000,
    vals: [
      { label: 'Material', options: opts(...STONE_MATERIALS) },
      { label: 'Modell', options: opts('A', 'B', 'C', 'D', 'E', 'F', 'Övrigt') },
      { label: 'Storlek', options: opts('12,5 x 25', '15 x 25', '17,5 x 30', 'Övrigt') },
    ],
  },
]

const DEFAULT_BY_ID = new Map(DEFAULT_TILLBEHOR_CATALOG.map((t) => [t.id, t]))

function slugifyId(name) {
  return (
    String(name ?? '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `tillbehor-${Date.now()}`
  )
}

function normalizeOption(option) {
  if (typeof option === 'string') {
    return { label: option.trim(), priceDelta: 0 }
  }
  const label = String(option?.label ?? '').trim()
  const rawDelta = Number(option?.priceDelta)
  return {
    label,
    priceDelta: Number.isFinite(rawDelta) ? rawDelta : 0,
  }
}

function normalizeVal(val, index = 0) {
  const label = String(val?.label ?? '').trim() || `Val ${index + 1}`
  const rawOptions = Array.isArray(val?.options) ? val.options : []
  const options = rawOptions
    .map(normalizeOption)
    .filter((o) => o.label)
  return { label, options }
}

export function normalizeTillbehorEntry(entry, index = 0) {
  const name = String(entry?.name ?? '').trim()
  const id =
    String(entry?.id ?? '').trim() ||
    (name ? slugifyId(name) : `tillbehor-${index + 1}`)

  const def = DEFAULT_BY_ID.get(id)
  const rawPrice = Number(entry?.defaultPrice)
  const defaultPrice = Number.isFinite(rawPrice)
    ? rawPrice
    : typeof def?.defaultPrice === 'number'
      ? def.defaultPrice
      : 0

  const vals = Array.isArray(entry?.vals)
    ? entry.vals.map((v, i) => normalizeVal(v, i))
    : (def?.vals || []).map((v, i) => normalizeVal(v, i))

  return {
    id,
    name: name || id,
    defaultPrice,
    vals,
  }
}

/** Unwrap settings value: { items: [...] } or legacy bare array. */
export function extractTillbehorCatalogList(value) {
  if (Array.isArray(value)) return value
  if (value && Array.isArray(value.items)) return value.items
  return null
}

/** Settings API requires a JSON object (not a bare array). */
export function tillbehorCatalogSettingsPayload(list) {
  return { items: mergeTillbehorCatalog(list) }
}

/** Normalize a stored catalog. Empty/missing → full defaults (first seed). */
export function mergeTillbehorCatalog(stored) {
  const raw =
    extractTillbehorCatalogList(stored) ?? (Array.isArray(stored) ? stored : null)

  if (!raw || raw.length === 0) {
    return DEFAULT_TILLBEHOR_CATALOG.map((t, i) => normalizeTillbehorEntry(t, i))
  }

  const defaultOrder = new Map(DEFAULT_TILLBEHOR_CATALOG.map((t, i) => [t.id, i]))
  const list = raw.map((t, i) => normalizeTillbehorEntry(t, i))
  list.sort((a, b) => {
    const ai = defaultOrder.has(a.id) ? defaultOrder.get(a.id) : 1000
    const bi = defaultOrder.has(b.id) ? defaultOrder.get(b.id) : 1000
    if (ai !== bi) return ai - bi
    return a.name.localeCompare(b.name, 'sv')
  })
  return list
}

export function createTillbehorId(name, existing = []) {
  const base = slugifyId(name)
  const ids = new Set(existing.map((t) => t.id))
  if (!ids.has(base)) return base
  let n = 2
  while (ids.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}

export function getTillbehorById(id, catalog = DEFAULT_TILLBEHOR_CATALOG) {
  return catalog.find((t) => t.id === id) || null
}

/** Display name: typ + non-empty selection values, space-separated. */
export function buildTillbehorName(typ, selections = {}, vals = []) {
  const parts = [String(typ || '').trim()].filter(Boolean)
  const order = Array.isArray(vals) && vals.length
    ? vals.map((v) => v.label)
    : Object.keys(selections)
  for (const key of order) {
    const value = String(selections?.[key] ?? '').trim()
    if (value) parts.push(value)
  }
  return parts.join(' ')
}

/** defaultPrice + sum of selected option priceDeltas (free-text vals add 0). */
export function computeTillbehorAmount(catalogEntry, selections = {}) {
  const base = Number(catalogEntry?.defaultPrice)
  let amount = Number.isFinite(base) ? base : 0
  for (const val of catalogEntry?.vals || []) {
    const selected = String(selections?.[val.label] ?? '').trim()
    if (!selected || !val.options?.length) continue
    const match = val.options.find((o) => o.label === selected)
    if (match && Number.isFinite(Number(match.priceDelta))) {
      amount += Number(match.priceDelta)
    }
  }
  return amount
}

export function buildTillbehorAttr(catalogEntry, selections, arendeID) {
  const typ = catalogEntry?.name || ''
  return {
    arendeID: arendeID ?? null,
    tillbehorId: catalogEntry?.id || '',
    typ,
    selections: { ...(selections || {}) },
    name: buildTillbehorName(typ, selections, catalogEntry?.vals),
    amount: computeTillbehorAmount(catalogEntry, selections),
  }
}
