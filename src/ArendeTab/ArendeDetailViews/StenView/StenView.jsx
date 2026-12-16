import { useEffect, useState } from 'react'
import { getStenObjekt } from '../../../api.js'
import StenCard from '../../../StenarTab/StenCard.jsx'
import RegistreraStenForm from '../../../StenarTab/RegistreraStenForm.jsx'
import './StenView.css'

export default function StenView({ activeArende, setActiveArende, setArenden }) {
  const [stenar, setStenar] = useState([])
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const data = await getStenObjekt()
        setStenar(data)
      } catch (err) {
        console.error('Failed to load stenObjekt:', err)
      }
    }
    load()
  }, [activeArende?.id])

  const linked = stenar.filter(
    (s) => Number(s.attr?.arendeID) === Number(activeArende.id)
  )

  if (showForm) {
    return (
      <div className="sten-info-container">
        <RegistreraStenForm
          setShowForm={setShowForm}
          setStenar={setStenar}
          setArenden={setArenden}
          setActiveArende={setActiveArende}
          defaultArendeID={activeArende.id}
          lockArendeID
        />
      </div>
    )
  }

  return (
    <div className="sten-info-container">
      <div className="sten-view-header">
        <h4>Stenar</h4>
        <button
          type="button"
          className="sten-view-add-button"
          onClick={() => setShowForm(true)}
        >
          + Registrera ny sten
        </button>
      </div>
      {linked.length === 0 ? (
        <p className="sten-view-empty">Inga stenar kopplade till detta ärende.</p>
      ) : (
        <div className="sten-view-list">
          {linked.map((sten) => (
            <StenCard
              key={sten.id}
              sten={sten}
              setStenar={setStenar}
              setArenden={setArenden}
              hideTicket
              hideSelect
            />
          ))}
        </div>
      )}
    </div>
  )
}
