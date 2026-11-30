import getTypes from './getTypes.js'
import { tokenToTypeId, TYPE_NAME_TO_ID_ALIASES } from './arendeTypeOptions.js'

/**
 * Match search selection (id or display name) against stored arendeTyp tokens.
 */
export default function matchesTypeSearch(arendeTyp, typeToSearch) {
  if (!typeToSearch) return true
  const targetId =
    TYPE_NAME_TO_ID_ALIASES[typeToSearch] ||
    tokenToTypeId(typeToSearch)
  return getTypes(arendeTyp).some(
    (token) => tokenToTypeId(token) === targetId
  )
}
