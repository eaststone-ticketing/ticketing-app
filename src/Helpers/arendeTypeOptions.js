import getTypes from './getTypes.js'
import { DEFAULT_ARENDE_TYPER } from './arendeTyperDefaults.js'

/** Legacy display-name / spelling → stable id (migration + tolerant lookups). */
export const TYPE_NAME_TO_ID_ALIASES = {
  'Ny sten': 'ny-sten',
  Nyinskription: 'nyinskription',
  Stabilisering: 'stabilisering',
  Rengöring: 'rengoring',
  Inspektion: 'inspektion',
  Inspektering: 'inspektion',
  Ommålning: 'ommalning',
  Omslipning: 'omslipning',
  Övrigt: 'ovrigt',
  Högalid: 'hogalid',
  'Lilla Dalen': 'lilla-dalen',
}

export function getTypeByName(name, catalog = DEFAULT_ARENDE_TYPER) {
  const needle = String(name ?? '').trim()
  if (!needle) return null
  return catalog.find((t) => t.name === needle) ?? null
}

export function getTypeById(id, catalog = DEFAULT_ARENDE_TYPER) {
  const needle = String(id ?? '').trim()
  if (!needle) return null
  return catalog.find((t) => t.id === needle) ?? null
}

/** Resolve a single token (id or legacy name) to a catalog type. */
export function resolveTypeToken(token, catalog = DEFAULT_ARENDE_TYPER) {
  const raw = String(token ?? '').trim()
  if (!raw) return null
  const byId = getTypeById(raw, catalog)
  if (byId) return byId
  const byName = getTypeByName(raw, catalog)
  if (byName) return byName
  const aliasId = TYPE_NAME_TO_ID_ALIASES[raw]
  if (aliasId) return getTypeById(aliasId, catalog)
  return null
}

/** Map one token to a stable id (unknown tokens returned unchanged). */
export function tokenToTypeId(token, catalog = DEFAULT_ARENDE_TYPER) {
  const t = resolveTypeToken(token, catalog)
  if (t) return t.id
  const alias = TYPE_NAME_TO_ID_ALIASES[String(token ?? '').trim()]
  return alias || String(token ?? '').trim()
}

/** Normalize a full arendeTyp string to comma-separated ids. */
export function normalizeArendeTypToIds(arendeTyp, catalog = DEFAULT_ARENDE_TYPER) {
  return getTypes(arendeTyp)
    .map((token) => tokenToTypeId(token, catalog))
    .filter(Boolean)
    .join(', ')
}

export function hasTypeId(arendeTyp, typeId, catalog = DEFAULT_ARENDE_TYPER) {
  const target = tokenToTypeId(typeId, catalog)
  if (!target) return false
  return getTypes(arendeTyp).some(
    (token) => tokenToTypeId(token, catalog) === target
  )
}

/** Display names for an arendeTyp id-string (unknown tokens shown as-is). */
export function typeIdsToNames(arendeTyp, catalog = DEFAULT_ARENDE_TYPER) {
  return getTypes(arendeTyp).map((token) => {
    const t = resolveTypeToken(token, catalog)
    return t?.name || token
  })
}

export function formatArendeTypLabel(arendeTyp, catalog = DEFAULT_ARENDE_TYPER) {
  const names = typeIdsToNames(arendeTyp, catalog)
  return names.length ? names.join(', ') : ''
}

/** Convert an array of names or ids to a normalized id list. */
export function typeNamesToIds(tokens, catalog = DEFAULT_ARENDE_TYPER) {
  const list = Array.isArray(tokens) ? tokens : getTypes(tokens)
  return list.map((token) => tokenToTypeId(token, catalog)).filter(Boolean)
}

/** id → required parent id (e.g. omslipning → nyinskription) */
export function buildDependentTypesMap(catalog = DEFAULT_ARENDE_TYPER) {
  const map = {}
  for (const t of catalog) {
    if (!t.dependsOn) continue
    const parent = getTypeById(t.dependsOn, catalog)
    if (parent) map[t.id] = parent.id
  }
  return map
}

/** @deprecated Prefer buildDependentTypesMap(catalog). */
export const DEPENDENT_TYPES = buildDependentTypesMap(DEFAULT_ARENDE_TYPER)

export function canCombineTypes(currentTypeIds, catalog = DEFAULT_ARENDE_TYPER) {
  return !currentTypeIds.some((token) => {
    const t = resolveTypeToken(token, catalog)
    return t ? !t.combinable : false
  })
}

/**
 * Type ids that can be added via the + control.
 * When empty and `includeNonCombinableWhenEmpty`, non-combinable types are offered as first type.
 */
export function getAvailableTypesToAdd(
  currentTypeIds,
  catalogOrOpts = DEFAULT_ARENDE_TYPER,
  maybeOpts = undefined
) {
  let catalog = DEFAULT_ARENDE_TYPER
  let opts = {}
  if (Array.isArray(catalogOrOpts)) {
    catalog = catalogOrOpts
    opts = maybeOpts || {}
  } else if (catalogOrOpts && typeof catalogOrOpts === 'object') {
    opts = catalogOrOpts
  }
  const { includeNonCombinableWhenEmpty = false } = opts

  const selected = new Set(
    currentTypeIds.map((token) => tokenToTypeId(token, catalog))
  )

  if (!canCombineTypes([...selected], catalog)) return []

  const available = []

  for (const t of catalog) {
    if (selected.has(t.id)) continue

    if (t.dependsOn) {
      if (selected.has(t.dependsOn)) available.push(t.id)
      continue
    }

    if (t.combinable) available.push(t.id)
  }

  if (includeNonCombinableWhenEmpty && currentTypeIds.length === 0) {
    const nonCombinable = catalog.filter((t) => !t.combinable).map((t) => t.id)
    return [...nonCombinable, ...available]
  }

  return available
}

/** Union of approval parties required by the selected type ids (or legacy names). */
export function resolveTracks(arendeTyp, catalog = DEFAULT_ARENDE_TYPER) {
  const parties = new Set()
  for (const token of getTypes(arendeTyp)) {
    const t = resolveTypeToken(token, catalog)
    if (!t?.tracks) continue
    for (const party of t.tracks) parties.add(party)
  }

  const order = ['kund', 'kyrkogård']
  return [
    ...order.filter((p) => parties.has(p)),
    ...[...parties].filter((p) => !order.includes(p)),
  ]
}

export function catalogTypeNames(catalog = DEFAULT_ARENDE_TYPER) {
  return catalog.map((t) => t.name)
}

export function catalogTypeIds(catalog = DEFAULT_ARENDE_TYPER) {
  return catalog.map((t) => t.id)
}

/** Combinable types without dependsOn — follow-up form options (ids). */
export function followUpTypeIds(catalog = DEFAULT_ARENDE_TYPER) {
  return catalog
    .filter((t) => t.combinable && !t.dependsOn)
    .map((t) => t.id)
}

/** @deprecated Use followUpTypeIds */
export function followUpTypeNames(catalog = DEFAULT_ARENDE_TYPER) {
  return followUpTypeIds(catalog).map(
    (id) => getTypeById(id, catalog)?.name || id
  )
}
