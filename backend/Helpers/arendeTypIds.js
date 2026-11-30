import getTypes from './getTypes.js'

/** Stable id catalog for migration / PDF gates (mirrors frontend defaults). */
export const DEFAULT_TYPE_NAME_TO_ID = {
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

const KNOWN_IDS = new Set(Object.values(DEFAULT_TYPE_NAME_TO_ID))

export function tokenToTypeId(token) {
  const raw = String(token ?? '').trim()
  if (!raw) return ''
  if (KNOWN_IDS.has(raw)) return raw
  if (DEFAULT_TYPE_NAME_TO_ID[raw]) return DEFAULT_TYPE_NAME_TO_ID[raw]
  return raw
}

export function normalizeArendeTypToIds(arendeTyp) {
  return getTypes(arendeTyp)
    .map(tokenToTypeId)
    .filter(Boolean)
    .join(', ')
}

export function hasTypeId(arendeTyp, typeId) {
  const target = tokenToTypeId(typeId)
  if (!target) return false
  return getTypes(arendeTyp).some((t) => tokenToTypeId(t) === target)
}
