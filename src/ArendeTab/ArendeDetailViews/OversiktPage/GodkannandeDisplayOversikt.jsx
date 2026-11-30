import handleStatusChange from '../../../handleStatusChange.js'
import {
  isGodkannandeChecked,
  getRequiredParties,
  partyLabel,
} from '../../../Helpers/approvalFields.js'
import { useArendeTyper } from '../../../Helpers/ArendeTyperContext.jsx'

function displayGodkannande(list, godkannare) {
  if (!list || list.length === 0) return <></>

  const godkannande = list.find((x) => x.godkannare === godkannare)
  if (!godkannande) return <></>

  return (
    <div className="godkannande-info">
      <p>Godkänt: {godkannande.datum}</p>
      <p>Källa: {godkannande.kalla}</p>
    </div>
  )
}

export function GodkannandeDisplayOversikt({
  activeArende,
  setArenden,
  setActiveArende,
}) {
  const { arendeTyper } = useArendeTyper()
  const requiredParties = getRequiredParties(activeArende.arendeTyp, arendeTyper)
  const godkannanden = Array.isArray(activeArende.godkannanden)
    ? activeArende.godkannanden
    : []

  if (requiredParties.length === 0) return null

  return (
    <div>
      <h3>Godkännanden</h3>
      {requiredParties.map((party) => (
        <div key={party}>
          <div className="arende-detail-checkboxes">
            <label>
              <strong>Godkänd av {partyLabel(party).toLowerCase()}</strong>
            </label>
            <input
              type="checkbox"
              name={`godkand-${party}`}
              checked={isGodkannandeChecked(activeArende, party)}
              onChange={() =>
                handleStatusChange(
                  party,
                  activeArende,
                  setArenden,
                  setActiveArende,
                  arendeTyper
                )
              }
            />
          </div>
          <div className="godkannande-info">
            {displayGodkannande(godkannanden, party)}
          </div>
        </div>
      ))}
    </div>
  )
}
