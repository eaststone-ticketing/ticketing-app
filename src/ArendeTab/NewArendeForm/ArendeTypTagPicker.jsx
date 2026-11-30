import {
  buildDependentTypesMap,
  getAvailableTypesToAdd,
  canCombineTypes,
  getTypeById,
  resolveTypeToken,
} from '../../Helpers/arendeTypeOptions.js'
import { useArendeTyper } from '../../Helpers/ArendeTyperContext.jsx'
import './ArendeTypTagPicker.css'

export default function ArendeTypTagPicker({ types = [], onChange }) {
  const { arendeTyper, typeColorMap } = useArendeTyper()
  const dependentMap = buildDependentTypesMap(arendeTyper)
  const canCombine = canCombineTypes(types, arendeTyper)
  const availableTypes = getAvailableTypesToAdd(types, arendeTyper, {
    includeNonCombinableWhenEmpty: true,
  })

  function labelFor(typeId) {
    return getTypeById(typeId, arendeTyper)?.name || resolveTypeToken(typeId, arendeTyper)?.name || typeId
  }

  function addType(typeToAdd) {
    if (!typeToAdd || types.includes(typeToAdd)) return
    const requiredType = dependentMap[typeToAdd]
    if (requiredType && !types.includes(requiredType)) return
    onChange([...types, typeToAdd])
  }

  function removeType(typeToRemove) {
    if (types.length <= 1) {
      onChange([])
      return
    }
    if (
      Object.values(dependentMap).includes(typeToRemove) &&
      types.some((type) => dependentMap[type] === typeToRemove)
    ) {
      window.alert(
        `Ta bort beroende typer (t.ex. Omslipning) innan du tar bort ${labelFor(typeToRemove)}.`
      )
      return
    }
    onChange(types.filter((type) => type !== typeToRemove))
  }

  return (
    <div className="arende-typ-tags new-arende-typ-tags">
      {types.length === 0 && (
        <span className="new-arende-typ-tags-empty">Välj ärendetyp</span>
      )}
      {types.map((type) => (
        <p
          className="arende-typ-tag"
          key={type}
          style={{ backgroundColor: typeColorMap[type]?.[0] || 'transparent' }}
        >
          {labelFor(type)}
          <button
            type="button"
            className="arende-typ-tag-delete-button"
            onClick={() => removeType(type)}
            aria-label={`Ta bort ${labelFor(type)}`}
          >
            x
          </button>
        </p>
      ))}
      {canCombine && availableTypes.length > 0 && (
        <select
          className="arende-typ-tag-add-button"
          value=""
          onChange={(e) => addType(e.target.value)}
          aria-label="Lägg till ärendetyp"
        >
          <option value="">+</option>
          {availableTypes.map((typeId) => (
            <option key={typeId} value={typeId}>
              {labelFor(typeId)}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
