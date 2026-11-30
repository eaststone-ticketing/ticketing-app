import deriveStatus, {
  hasGodkannande,
  hasPendingAnsokan,
} from './deriveStatus.js'
import { resolveTracks } from './arendeTypeOptions.js'
import { DEFAULT_ARENDE_TYPER, PARTY_LABELS } from './arendeTyperDefaults.js'

const TERMINAL_STATUSES = new Set(['Stängt', 'raderad', 'LEGACY'])

export function requiresApprovalTrack(
  arendeTyp,
  catalog = DEFAULT_ARENDE_TYPER
) {
  return resolveTracks(arendeTyp, catalog).length > 0
}

export function getRequiredParties(
  arendeTyp,
  catalog = DEFAULT_ARENDE_TYPER
) {
  return resolveTracks(arendeTyp, catalog)
}

/** Initial status + empty approval JSON for a new/restored ärende. */
export function initialApprovalState(
  arendeTyp,
  catalog = DEFAULT_ARENDE_TYPER
) {
  return {
    status: requiresApprovalTrack(arendeTyp, catalog) ? 'Nytt' : 'Redo',
    godkannanden: [],
    ansokan: [],
  }
}

function today() {
  return new Date().toISOString().split('T')[0]
}

function asList(value) {
  return Array.isArray(value) ? value : []
}

function withDerivedStatus(arende, godkannanden, ansokan, requiredParties) {
  const derived = deriveStatus({ godkannanden, ansokan }, requiredParties)
  const status = TERMINAL_STATUSES.has(arende.status) ? arende.status : derived
  return { godkannanden, ansokan, status }
}

function partiesFor(arende, catalog) {
  return getRequiredParties(arende?.arendeTyp, catalog)
}

/** Toggle kund/kyrkogård (or other) approval; clears that party's pending ansökan when approving. */
export function applyToggleGodkannande(
  arende,
  godkannare,
  catalog = DEFAULT_ARENDE_TYPER
) {
  let godkannanden = asList(arende.godkannanden)
  let ansokan = asList(arende.ansokan)

  if (hasGodkannande(godkannanden, godkannare)) {
    godkannanden = godkannanden.filter((g) => g.godkannare !== godkannare)
  } else {
    godkannanden = [
      ...godkannanden.filter((g) => g.godkannare !== godkannare),
      { godkannare, datum: today(), kalla: 'Email' },
    ]
    ansokan = ansokan.filter((a) => a.till !== godkannare)
  }

  return withDerivedStatus(
    arende,
    godkannanden,
    ansokan,
    partiesFor(arende, catalog)
  )
}

/** Record that skiss (kund) or ansökan (kyrkogård) was sent. */
export function applyRecordAnsokan(
  arende,
  till,
  catalog = DEFAULT_ARENDE_TYPER
) {
  const godkannanden = asList(arende.godkannanden)
  let ansokan = asList(arende.ansokan)

  if (!hasPendingAnsokan(ansokan, till) && !hasGodkannande(godkannanden, till)) {
    ansokan = [
      ...ansokan,
      {
        till,
        typ: till === 'kund' ? 'skiss' : 'ansokan',
        datum: today(),
      },
    ]
  }

  return withDerivedStatus(
    arende,
    godkannanden,
    ansokan,
    partiesFor(arende, catalog)
  )
}

export function isGodkannandeChecked(arende, godkannare) {
  return (
    hasGodkannande(arende?.godkannanden, godkannare) ||
    arende?.status === 'LEGACY' ||
    arende?.status === 'Stängt'
  )
}

export function canSendAnsokan(arende, till) {
  return (
    !hasGodkannande(arende?.godkannanden, till) &&
    !hasPendingAnsokan(arende?.ansokan, till)
  )
}

export function partyLabel(party) {
  return PARTY_LABELS[party] || party
}

export function ansokanButtonLabel(party) {
  if (party === 'kund') return 'Skickat skiss →→'
  if (party === 'kyrkogård') return 'Skickat ansökan →→'
  return `Skickat till ${partyLabel(party)} →→`
}
