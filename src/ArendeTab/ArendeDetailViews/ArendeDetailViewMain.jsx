import {useState, useEffect} from 'react'

import { getKommentarer, addKommentarer, removeKommentarer, getKyrkogardar, getBilder, updateArende } from '../../api.js'
import SigningOverlay from './SigningOverlay.jsx'

import DownloadPdfButton from '../../PdfDownloadButton.jsx'
import handleStatusChange from '../../handleStatusChange.js'
import DesignEditForm from '../../DesignEditForm'
import HistorikPage from './HistorikView/HistorikPage.jsx'
import ArendeComponentPage from './ArendeComponentPage/ArendeComponentPage.jsx'
import './ArendeDetailViewMain.css'
import { statusColor } from '../../Helpers/ticketColors.js'
import { FaRegEdit } from "react-icons/fa";
import {Infobox} from "./Infoboxes/Infobox.jsx"
import StenView from './StenView/StenView'
import ArtiklarView from './ArtiklarView/ArtiklarView.jsx'
import  ArendeImageView from './ArendeImageView/ArendeImageView.jsx'
import hasType from '../../Helpers/hasType.js'
import { formatArendeTypLabel } from '../../Helpers/arendeTypeOptions.js'
import {
  isGodkannandeChecked,
  getRequiredParties,
  partyLabel,
  canSendAnsokan,
} from '../../Helpers/approvalFields.js'
import deriveStatus from '../../Helpers/deriveStatus.js'
import FollowUpForm from './FollowUpForm.jsx'
import toggleHamtad, { isHamtad } from '../../Helpers/toggleHamtad.js'
import setDeadline from '../../Helpers/setDeadline.js'
import { useArendeTyper } from '../../Helpers/ArendeTyperContext.jsx'

export function ArendeDetailViewMain({setActiveArende, activeArende, setActiveTab, setArenden, setKyrkogardToOpen}) {

const [activeKyrkogard, setActiveKyrkogard] = useState("");
const [kyrkogardar, setKyrkogardar] = useState([])
const [activeArendeBestallare, setActiveArendeBestallare] = useState(false);
const [godkannandeToEdit, setGodkannandeToEdit] = useState(null);
const [newDatum, setNewDatum] = useState(null);
const [newKalla, setNewKalla] = useState(null);
const [kommentarer, setKommentarer] = useState([]);
const [createKommentar, setCreateKommentar] = useState(false);
const [currentKommentar, setCurrentKommentar] = useState(null);
const [designEdit, setDesignEdit] = useState(false);
const [arendeDetailState, setArendeDetailState] = useState("oversikt");
const [arendeBilderCount, setArendeBilderCount] = useState(0);
const [showFollowUp, setShowFollowUp] = useState(false);
const [showSigningOverlay, setShowSigningOverlay] = useState(false);
const { arendeTyper } = useArendeTyper();

const hasNySten = hasType(activeArende.arendeTyp, 'ny-sten');
const hasNyinskription = hasType(activeArende.arendeTyp, 'nyinskription');
const hasHogalid = hasType(activeArende.arendeTyp, 'hogalid');
const hasLillaDalen = hasType(activeArende.arendeTyp, 'lilla-dalen');
const requiredParties = getRequiredParties(activeArende.arendeTyp, arendeTyper);
const onApprovalTrack = requiredParties.length > 0;
const showSignerad = requiredParties.includes('kyrkogård');
const showHamtad = hasNyinskription;

useEffect(() => {

  const fetchKommentarer = async () => {
    const allKommentarer = await getKommentarer();
    const filtered = allKommentarer.filter(
      k => k.arendeID === activeArende.id
    );
    const sorted = filtered.sort((a, b) => b.id - a.id);
    ;
    setKommentarer(sorted);
  };

  fetchKommentarer();
}, [activeArende]);

useEffect(() => {

  const fetchKyrkogardar = async () => {
    const kyrkogardar = await getKyrkogardar();
    setKyrkogardar(kyrkogardar);
  };
  fetchKyrkogardar();
}, [activeArende]);

useEffect(() => {
  const fetchBilder = async () => {
    const allBilder = await getBilder();
    const filtered = allBilder.filter(
      b => b.arendeID === activeArende.id
    );
    setArendeBilderCount(filtered.length);
  };

  fetchBilder();
}, [activeArende]);


async function addNewKommentar(innehall, id, e) {
  
  const newInnehall = appendNameAndDate(innehall);
  e.preventDefault();
  const numberID = Number(id)
  const tags = JSON.stringify(findTaggedUsers(innehall))
  const kommentar = {arendeID: numberID, innehall: newInnehall, tagged_users: tags, seen: 0}
  const savedKommentar = await addKommentarer(kommentar)
  setKommentarer(prevKommentarer => [...prevKommentarer, savedKommentar?.id ? savedKommentar : kommentar]);
  setCurrentKommentar("");
}

// A comment's author is embedded as the second-to-last line of its content
// (name followed by timestamp), appended by appendNameAndDate.
function isOwnKommentar(kommentar) {
  const user = JSON.parse(localStorage.getItem('user'))
  if (!user?.userName) return false;
  const lines = (kommentar.innehall ?? "").trim().split("\n").map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return false;
  const authorLine = lines[lines.length - 2];
  return authorLine.toLowerCase() === user.userName.toLowerCase();
}

async function deleteKommentar(kommentar) {
  if (!window.confirm("Är du säker på att du vill radera kommentaren?")) return;
  try {
    await removeKommentarer(kommentar.id);
    setKommentarer(prev => prev.filter(k => k.id !== kommentar.id));
  } catch (err) {
    console.error(err);
  }
}

function openKyrkogard() {
  const kyrkogardToOpen = kyrkogardar.find(k => k.namn === activeArende.kyrkogard);
  if (!kyrkogardToOpen) return;
  setKyrkogardToOpen(kyrkogardToOpen);
  setActiveArende(null);
  setActiveTab('Kyrkogårdar');
}

function findTaggedUsers(comment) {
  const regex = /@([^\s@]+)/g;
  const tags = [];
  let match;

  while ((match = regex.exec(comment)) !== null) {
    tags.push(match[1]);
  }

  return tags;
}

function appendNameAndDate(innehall){
  const user = JSON.parse(localStorage.getItem('user') )
    const time = new Date();
    const timestamp = `${time.getFullYear()}-${time.getMonth() + 1}-${time.getDate()}, ${time.getHours()}:${time.getMinutes() > 9 ? time.getMinutes(): `0${time.getMinutes()}`}`
  if(user){
    const newContent = `\n\n${user.userName.charAt(0).toUpperCase() + user.userName.slice(1)}\n${timestamp}`
    return innehall + newContent
  }
  else{
    const newContent = `\n\n${timestamp}`
    return innehall + newContent;
  }
}

async function handleSignerad(arende, setArendenFn) {
  const newValue = arende.signerad === 1 ? 0 : 1;
  const updatedArende = { ...arende, signerad: newValue };
  setActiveArende(prev => ({ ...prev, signerad: newValue }));
  setArendenFn(prev =>
    prev.map(a => a.id === arende.id ? updatedArende : a)
  );
  await updateArende(arende.id, updatedArende);
}

async function handleFakturerad(arende, setArendenFn) {
  const newValue = arende.fakturerad === 1 ? 0 : 1;
  const updatedArende = { ...arende, fakturerad: newValue };
  setActiveArende(prev => ({ ...prev, fakturerad: newValue }));
  setArendenFn(prev =>
    prev.map(a => a.id === arende.id ? updatedArende : a)
  );
  await updateArende(arende.id, updatedArende);
}

async function changeGodkannandeDetails(godkannare, data) {
  const current = Array.isArray(activeArende.godkannanden)
    ? activeArende.godkannanden
    : []
  const nextGodkannanden = current.map((g) =>
    g.godkannare === godkannare ? { ...g, ...data } : g
  )
  const ansokan = Array.isArray(activeArende.ansokan) ? activeArende.ansokan : []
  const terminal = ['Stängt', 'raderad', 'LEGACY'].includes(activeArende.status)
  const parties = getRequiredParties(activeArende.arendeTyp, arendeTyper)
  const patch = {
    godkannanden: nextGodkannanden,
    ansokan,
    status: terminal
      ? activeArende.status
      : deriveStatus({ godkannanden: nextGodkannanden, ansokan }, parties),
  }
  try {
    await updateArende(activeArende.id, patch)
    setActiveArende((prev) => ({ ...prev, ...patch }))
    setArenden((prev) =>
      prev.map((a) => (a.id === activeArende.id ? { ...a, ...patch } : a))
    )
  } catch (err) {
    console.log(err)
  }
}

return (<div>
        <div className = "arende-detail-container">
        <div className = "buttons-arende-detail">
        <button onClick = {() => {setActiveTab('Ärenden'); setActiveArende(null); setCreateKommentar(false)}}>← Tillbaka till sökfält</button>
        <button className = {arendeDetailState === "oversikt" ? "active" : ""} onClick = {() => setArendeDetailState("oversikt")}>Översikt</button>
        <button className = {arendeDetailState === "design" ? "active" : ""} onClick = {() => setArendeDetailState("design")}>Design</button>
        <button className = {arendeDetailState === "sten" ? "active" : ""} onClick = {() => setArendeDetailState("sten")}>Sten</button>
        <button className = {arendeDetailState === "artiklar" ? "active" : ""} onClick = {() => setArendeDetailState("artiklar")}>Artiklar</button>
        <button disabled = {!onApprovalTrack} className = {arendeDetailState === "godkannanden" ? "active" : ""} onClick = {() => setArendeDetailState("godkannanden")}>Godkännanden</button>
        <button className = {arendeDetailState === "fakturor" ? "active" : ""} onClick = {() => setArendeDetailState("fakturor")}>Fakturor</button>
        <button className = {arendeDetailState === "kommentarer" ? "active" : ""} onClick = {() => setArendeDetailState("kommentarer")}>Kommentarer ({kommentarer?.filter(k => k.arendeID === activeArende.id).length})</button>
        <button className = {arendeDetailState === "historik" ? "active" : ""} onClick = {() => setArendeDetailState("historik")}>Historik</button>
        <button className = {arendeDetailState === "bilder" ? "active" : ""} onClick = {() => setArendeDetailState("bilder")}>Bilder ({arendeBilderCount})</button>
        <button className = {arendeDetailState === "bestallningar" ? "active" : ""} onClick = {() => setArendeDetailState("bestallningar")}>Tillbehör</button>
        </div>
        {arendeDetailState === "oversikt" && <div>
        <div className = "arende-detail-main">
        <div className = "arende-detail-main-contents">
        <div className = "arende-detail-main-header"
          style={{
              '--status-color-start': statusColor[activeArende.status]?.[0] || 'transparent',
              '--status-color-end': statusColor[activeArende.status]?.[1] || 'transparent'}}>
        <div className = "arende-detail-main-header-and-edit-button">
        <h2>{activeArende.avlidenNamn}</h2>
        <DownloadPdfButton arende = {activeArende} />
        {requiredParties.includes('kund') &&
          !['Stängt', 'raderad', 'LEGACY'].includes(activeArende.status) &&
          canSendAnsokan(activeArende, 'kund') && (
          <button type="button" onClick={() => setShowSigningOverlay(true)}>
            Skicka för signering
          </button>
        )}
        {hasType(activeArende.arendeTyp, "nyinskription") && hasType(activeArende.arendeTyp, "omslipning") && (
          <DownloadPdfButton
            arende={activeArende}
            asType="ny-sten"
            label="Ladda ned med formulär för ny sten"
          />
        )}
        {activeArende.status === "Stängt" && (
          <button type="button" onClick={() => setShowFollowUp(true)}>Skapa uppföljning</button>
        )}
        </div>
        <h3>{formatArendeTypLabel(activeArende.arendeTyp, arendeTyper)}</h3>
        </div>

        <div className = "arende-detail-oversikt-layout">
        <div className = "arende-detail-oversikt-content-grid">

        <Infobox activeArende = {activeArende} setActiveArende = {setActiveArende} header = {"Avliden"}
        onKyrkogardClick = {openKyrkogard}
        fields = { [["", "avlidenNamn", "text"],
                    ["Födelsedatum", "fodelseDatum", "text"], 
                    ["Dödsdatum", "dodsDatum", "text"],
                    ["Ärendetyp", "arendeTyp", "typ"],
                    ["Kyrkogård", "kyrkogard", "kyrkogard"],
                    ["Kvarter", "kvarter", "text"],
                    ["Gravnummer", "gravnummer", "text"],
                    ...(!(hasHogalid || hasLillaDalen || hasNySten)
                      ? [["Nuvarande text", "nuvarandeText", "text"]]
                      : [])]}/>
      
        <Infobox activeArende = {activeArende} setActiveArende = {setActiveArende} header = {"Beställare"} 
        fields = { [["", "bestallare", "text"], 
                    ["E-post", "email", "text"], 
                    ["Telefon", "tel", "text"], 
                    ["Adress", "adress", "text"],
                    ["Postnummer", "postnummer", "text"],
                    ["Ort", "ort", "text"],
                    ["Gravrättsinnehavare", "gravrattsinnehavare", "text"]]}/>
        
        
        <Infobox activeArende = {activeArende} setActiveArende = {setActiveArende} header = {"Ärendeinformation"} editAllowed = {false}
        fields = {[["ID", "id", "text"],
                  ["Status", "status", "text"],
                  ["Datum skapad", "datum", "text"],
                  ["Ursprung", "ursprung", "text"]
                  ]}>
          <div className = "arende-detail-checkboxes-container">
            {onApprovalTrack && <>
            {requiredParties.map((party) => (
            <div className = "arende-detail-checkboxes" key={party}>
              <label>Godkänd av {partyLabel(party).toLowerCase()}</label>
              <input type = "checkbox" name = {`godkand-${party}`} checked = {isGodkannandeChecked(activeArende, party)}  onChange = {()=> handleStatusChange(party, activeArende, setArenden, setActiveArende, arendeTyper)}></input>
            </div>
            ))}
            {showSignerad && <div className = "arende-detail-checkboxes">
              <label>Signerad</label>
              <input type = "checkbox" name = "signerad" checked = {activeArende.signerad === 1 || activeArende.status === "Väntar svar av kyrkogård" || activeArende.status === "Godkänd av kund, väntar svar av kyrkogård" || activeArende.status === "Väntar svar av kund och kyrkogård" || activeArende.status === "Godkänd av kyrkogård" || activeArende.status === "Godkänd av kyrkogård, väntar svar av kund" || activeArende.status === "Redo" || activeArende.status === "Stängt"} onChange = {() => handleSignerad(activeArende, setArenden)} />
            </div>}
            {showHamtad && <div className = "arende-detail-checkboxes">
              <label>Hämtad</label>
              <input type = "checkbox" name = "hamtad" checked = {isHamtad(activeArende)} onChange = {() => toggleHamtad(activeArende, { setArenden, setActiveArende })} />
            </div>}
            </>}
            <div className = "arende-detail-checkboxes">
              <label>Fakturerad</label>
              <input type = "checkbox" name = "fakturerad" checked = {activeArende.fakturerad === 1} onChange = {() => handleFakturerad(activeArende, setArenden)} />
            </div>
            {activeArende.status !== "Stängt" && (
              <div className="arende-detail-deadline">
                <label htmlFor="arende-deadline">Deadline</label>
                <input
                  id="arende-deadline"
                  type="date"
                  value={activeArende.attr?.deadline ?? ""}
                  onChange={(e) => setDeadline(activeArende, e.target.value, { setArenden, setActiveArende })}
                />
                <button
                  type="button"
                  className="arende-detail-deadline-clear"
                  disabled={!activeArende.attr?.deadline}
                  onClick={() => setDeadline(activeArende, "", { setArenden, setActiveArende })}
                >
                  Rensa deadline
                </button>
              </div>
            )}
          </div>
        </Infobox>
                <Infobox activeArende = {activeArende} setActiveArende = {setActiveArende} header = {"Pris"} editAllowed = {false}
        fields = {[["Total", "pris", "text"]
                  ]} />
        </div>
        <div className = "arende-detail-oversikt-comments">
          <h3>Kommentarer</h3>
          <div className = "arende-detail-oversikt-comments-scroll">
            {kommentarer.length === 0 && <p>Inga kommentarer ännu.</p>}
            {kommentarer.map(k => (
              <div className = "kommentar-card" key = {k.id}>
                <div className = "arende-detail-oversikt-comment-text">{k.innehall}</div>
                {isOwnKommentar(k) && <button className = "delete-kommentar-button" onClick = {() => deleteKommentar(k)}>Radera</button>}
              </div>
            ))}
          </div>
        </div>
        </div>
        </div>
        </div>
        </div>}
        {arendeDetailState === "design" && <div>
          <div className = "arende-detail-main">
          <div>
          <div className = "arende-detail-main-header-and-edit-button">
          <h2>Designspecifikationer för {activeArende.avlidenNamn}</h2>
          <button onClick = {() => setDesignEdit(!designEdit)}>Redigera</button>
          </div>
          {!designEdit && <div>
          <p>Modell: <strong>{activeArende.modell}</strong></p>
          <p>Material: <strong>{activeArende.material}</strong></p>
          <p>Sockel: <strong>{activeArende.sockel === 1 ? "Ja": "Nej"}</strong></p>
          <p>Typsnitt: <strong>{activeArende.typsnitt ?? "Typsnitt saknas"}</strong></p>
          <p>Färg: <strong>{activeArende.farg ?? "Färg saknas"}</strong></p>
          <p>Försänkt/Förhöjd: <strong>{activeArende.forsankt ?? "Information saknas"}</strong></p>
          <p>Plats för fler namn: <strong>{activeArende.platsForFlerNamn ?? "Nej"}</strong></p>
          <p>Namn: <strong>{activeArende.avlidenNamn ?? "Namn saknas"}</strong></p>
          <p>Symboler vid datum: <strong>{activeArende.symboler ?? "Inga symboler"}</strong></p>
          <p>Födelsedatum: <strong>{activeArende.fodelseDatum ?? "Födelsedatum saknas"}</strong></p>
          <p>Dödsdatum: <strong>{activeArende.dodsDatum ?? "Dödsdatum saknas"}</strong></p>
          <p>Minnesord: <strong>{activeArende.minnesord ?? "Minnesord saknas"}</strong></p>
          <p>Dekor: <strong>{activeArende.dekor ?? "Dekor saknas"}</strong></p>
          <p>Stående: <strong>{activeArende.staende === 1 ? "Ja" : activeArende.staende === 0 ? "Nej" : "Information saknas"}</strong></p>
          </div>}
          {designEdit && <DesignEditForm arende = {activeArende} setDesignEdit={setDesignEdit} setActiveArende={setActiveArende}/>}
          </div>
          </div>
          </div>}
        {arendeDetailState === "sten" && (
          <StenView
            activeArende={activeArende}
            setActiveArende={setActiveArende}
            setArenden={setArenden}
          />
        )}
        {arendeDetailState === "artiklar" && (
          <ArtiklarView
            activeArende={activeArende}
            setActiveArende={setActiveArende}
            setArenden={setArenden}
          />
        )}
        {arendeDetailState === "kontaktpersoner" && <div>
          <h2>Kontaktpersoner för {activeArende.avlidenNamn}</h2>
          <p>Gravrättsinnehavare: {activeArende.gravrattsinnehavare}</p>
          <p>Beställare: {activeArende.bestallare}</p>
          <p>Beställare telefon: {activeArende.tel}</p>
          <p>Beställare email: {activeArende.email}</p>
          </div>}
        {arendeDetailState === "godkannanden" && <div>
          {(Array.isArray(activeArende.godkannanden) ? activeArende.godkannanden : []).map((g) =>
          <div className = "godkannande-container" key={g.godkannare}>
          <div className = "godkannande-header">
          <h3>Godkänd av {g.godkannare} </h3>
          <button onClick = {() => {setGodkannandeToEdit(g.godkannare === godkannandeToEdit ? null: g.godkannare); setNewDatum(g.datum); setNewKalla(g.kalla)}}>Redigera</button>
          </div>
          {godkannandeToEdit !== g.godkannare && <div>
          <p>Datum: {g.datum}</p>
          <p>Källa: {g.kalla}</p>
          </div>}
          {godkannandeToEdit === g.godkannare && <form onSubmit = { async (e) => { e.preventDefault(); await changeGodkannandeDetails(g.godkannare, {godkannare: g.godkannare, datum: newDatum, kalla: newKalla}); setGodkannandeToEdit(null)}}>
            <div>
            <label>Datum: </label>
            <input onChange = {(e) => setNewDatum(e.target.value)} type = "text" value = {newDatum}></input>
            </div>
            <div>
            <label>Källa: </label>
            <input onChange = {(e) => setNewKalla(e.target.value)} type = "text" value = {newKalla}></input>
            </div>
            <button type = "submit">Ändra</button>
            </form>}
          </div>
          )}
          {requiredParties.map((party) => (
          <div className = "arende-detail-checkboxes" key={party}>
          <label><strong>Godkänd av {partyLabel(party).toLowerCase()}</strong></label>
          <input type = "checkbox" name = {`godkand-${party}`} checked = {isGodkannandeChecked(activeArende, party)}  onChange = {()=> handleStatusChange(party, activeArende, setArenden, setActiveArende, arendeTyper)}></input>
          </div>
          ))}
          </div>}
        {arendeDetailState === "kommentarer" && <div className = "kommentar-container">
          {kommentarer.map(k => <div className = "kommentar-card" key = {k.id}>
            <pre className = "pre">{k.innehall}</pre>
            {isOwnKommentar(k) && <button className = "delete-kommentar-button" onClick = {() => deleteKommentar(k)}>Radera</button>}
          </div>)}
        <button onClick = {() => setCreateKommentar(!createKommentar)}>+ Lägg till ny kommentar</button>
        {createKommentar && <form>
          <textarea className = "kommentarsfalt" onChange = {(e) => setCurrentKommentar(e.target.value)} value = {currentKommentar}></textarea>
          <button className = "lagg-till-kommentar-button" onClick = {(e) => {e.preventDefault(); addNewKommentar(currentKommentar, activeArende.id, e);}}>Lägg till kommentar</button>
          </form>}
          </div>}
        {arendeDetailState === "historik" && <div className = "historik-container">
          <HistorikPage arende = {activeArende}/>
          </div>}
        {arendeDetailState === "bilder" && <div className = "bilder-container"> 
          <ArendeImageView activeArende = {activeArende}/>
          </div>}
        {arendeDetailState === "bestallningar" && (
          <ArendeComponentPage
            arende={activeArende}
            setActiveArende={setActiveArende}
            setArenden={setArenden}
          />
        )}
        {showFollowUp && (
          <FollowUpForm
            original={activeArende}
            setArenden={setArenden}
            onClose={() => setShowFollowUp(false)}
            onCreated={(newArende) => {
              setShowFollowUp(false);
              setActiveArende(newArende);
            }}
          />
        )}
        {showSigningOverlay && (
          <SigningOverlay
            arende={activeArende}
            setArenden={setArenden}
            setActiveArende={setActiveArende}
            onClose={() => setShowSigningOverlay(false)}
          />
        )}
        </div>
        </div>)
}