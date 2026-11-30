import { hasTypeId } from './arendeTypeOptions.js'

/**
 * True if arendeTyp includes the given type id (or legacy name that resolves to it).
 * Prefer passing stable ids: hasType(arendeTyp, 'ny-sten').
 */
export default function hasType(arendeTyp, typeIdOrName) {
  return hasTypeId(arendeTyp, typeIdOrName)
}
