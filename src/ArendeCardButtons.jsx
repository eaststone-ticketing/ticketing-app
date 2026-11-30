import {
  canSendAnsokan,
  getRequiredParties,
  ansokanButtonLabel,
} from './Helpers/approvalFields.js'
import { useArendeTyper } from './Helpers/ArendeTyperContext.jsx'

export default function ArendeCardButtons({ arende, onRecordAnsokan }) {
  const { arendeTyper } = useArendeTyper()
  const requiredParties = getRequiredParties(arende.arendeTyp, arendeTyper)

  if (requiredParties.length === 0) return null

  const sendable = requiredParties.filter((party) => canSendAnsokan(arende, party))
  if (sendable.length === 0) return null

  return (
    <div>
      {sendable.map((party) => (
        <button
          key={party}
          className="send-button"
          type="button"
          onClick={() => onRecordAnsokan(party, arende)}
        >
          {ansokanButtonLabel(party)}
        </button>
      ))}
    </div>
  )
}
