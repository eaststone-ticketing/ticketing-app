import { useEffect, useState } from "react";
import UploadButton from "../../../UploadButton.jsx";
import { getBilder, updateBild } from "../../../api.js";
import {
  appendNameAndDate,
  capitalizeName,
  isOwnBildKommentar,
} from "../../../Helpers/bildAttr.js";
import {
  isPdfKey,
  isSkissBild,
  setExclusiveSkiss,
} from "../../../Helpers/skissBild.js";
import './ArendeImageView.css'

const R2_URL_PUB =
  "https://pub-b57e1e9dcdfe4d67981fce0351584079.r2.dev";

export default function ArendeImageView({ activeArende }) {
  const [bilder, setBilder] = useState([]);
  const [bildIndex, setBildIndex] = useState(0)
  const [imageWidth, setImageWidth] = useState(300)
  const [currentKommentar, setCurrentKommentar] = useState("")

  useEffect(() => {
    async function loadBilder() {
      const data = await getBilder();
      setBilder(data);
    }
    loadBilder();
  }, []);

  useEffect(() => {
    setCurrentKommentar("")
  }, [bildIndex, activeArende?.id]);

  const arendeBilder = bilder.filter(
    (bild) => bild.arendeID === activeArende.id
  );

  const activeFil = arendeBilder[bildIndex]
  const kommentarer = Array.isArray(activeFil?.attr?.kommentarer)
    ? activeFil.attr.kommentarer
    : []

  function getFileExtension(key = "") {
    const parts = key.split(".")
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : ""
  }

  async function persistAttr(bild, nextAttr) {
    await updateBild(bild.id, { attr: nextAttr })
    setBilder((prev) =>
      prev.map((b) => (b.id === bild.id ? { ...b, attr: nextAttr } : b))
    )
  }

  async function addNewKommentar() {
    if (!activeFil || !currentKommentar.trim()) return
    const kommentar = {
      id: Date.now(),
      innehall: appendNameAndDate(currentKommentar.trim()),
    }
    const nextAttr = {
      ...(activeFil.attr ?? {}),
      kommentarer: [...kommentarer, kommentar],
    }
    try {
      await persistAttr(activeFil, nextAttr)
      setCurrentKommentar("")
    } catch (err) {
      console.error(err)
    }
  }

  async function deleteKommentar(kommentar) {
    if (!activeFil) return
    if (!window.confirm("Är du säker på att du vill radera kommentaren?")) return
    const nextAttr = {
      ...(activeFil.attr ?? {}),
      kommentarer: kommentarer.filter((k) => k.id !== kommentar.id),
    }
    try {
      await persistAttr(activeFil, nextAttr)
    } catch (err) {
      console.error(err)
    }
  }

  function handleUploaded(newBild) {
    if (newBild?.id) {
      setBilder((prev) => [...prev, newBild])
      setBildIndex(arendeBilder.length)
    }
  }

  async function handleSkissToggle(checked) {
    if (!activeFil || !isPdfKey(activeFil.key)) return
    try {
      const updates = await setExclusiveSkiss(arendeBilder, activeFil.id, checked)
      if (!updates.length) return
      const byId = Object.fromEntries(updates.map((u) => [u.id, u.attr]))
      setBilder((prev) =>
        prev.map((b) => (byId[b.id] ? { ...b, attr: byId[b.id] } : b))
      )
    } catch (err) {
      console.error(err)
      window.alert("Kunde inte uppdatera skiss-flagga")
    }
  }

  function renderActiveFile() {
    if (!activeFil) {
      return null
    }

    const fileUrl = `${R2_URL_PUB}/${activeFil.key}`
    const extension = getFileExtension(activeFil.key)

    if (extension === "pdf") {
      return (
        <iframe
          className = "ArendeImageView-pdf"
          src = {fileUrl}
          title = {activeFil.key}
        />
      )
    }

    if (extension === "heic") {
      return (
        <div className = "ArendeImageView-file-card">
          <p>HEIC-fil: {activeFil.key}</p>
          <a href = {fileUrl} target = "_blank" rel = "noreferrer">
            Öppna / ladda ner
          </a>
        </div>
      )
    }

    return (
      <img
        className = "ArendeImageView-image"
        onClick = {() => setImageWidth(imageWidth === 300 ? 700 : 300)}
        src = {fileUrl}
        style = {{ width: `${imageWidth}px`, margin: "10px" }}
      />
    )
  }

  return (
    <div className="arende-image-view">
      <div className="arende-image-view-panel">
        {arendeBilder.length > 0 && (
          <div className = "galleri-layout">
            <div className = "galleri">
              {renderActiveFile()}
              <p>Fil {bildIndex + 1}/{arendeBilder.length}</p>
              {activeFil?.attr?.user ? (
                <p>Uppladdad av: {capitalizeName(activeFil.attr.user)}</p>
              ) : null}
              {activeFil?.attr?.tid ? <p>{activeFil.attr.tid}</p> : null}
              {activeFil && isPdfKey(activeFil.key) && (
                <label className="bild-skiss-checkbox">
                  <input
                    type="checkbox"
                    checked={isSkissBild(activeFil)}
                    onChange={(e) => handleSkissToggle(e.target.checked)}
                  />
                  Skiss
                </label>
              )}
              <div>
                <button onClick = {() => {setBildIndex(bildIndex > 0 ? bildIndex - 1 : arendeBilder.length - 1)}}>←</button>
                <button onClick = {() => {setBildIndex(bildIndex + 1< arendeBilder.length ? bildIndex + 1 : 0)}}>→</button>
              </div>
            </div>
            <div className = "bild-kommentarer">
              <div className = "bild-kommentarer-scroll">
                {kommentarer.length === 0 && <p>Inga kommentarer ännu.</p>}
                {kommentarer.map((k) => (
                  <div className = "kommentar-card" key = {k.id}>
                    <pre className = "pre">{k.innehall}</pre>
                    {isOwnBildKommentar(k) && (
                      <button
                        className = "delete-kommentar-button"
                        onClick = {() => deleteKommentar(k)}
                      >
                        Radera
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <form
                className="bild-kommentarer-form"
                onSubmit = {(e) => {
                  e.preventDefault()
                  addNewKommentar()
                }}
              >
                <textarea
                  className = "kommentarsfalt"
                  value = {currentKommentar}
                  onChange = {(e) => setCurrentKommentar(e.target.value)}
                  placeholder="Skriv en kommentar..."
                />
                <button className = "lagg-till-kommentar-button" type = "submit">
                  Lägg till kommentar
                </button>
              </form>
            </div>
          </div>
        )}
        <div className="arende-image-view-upload">
          <h3>Ladda upp filer</h3>
          <UploadButton arendeID={activeArende.id} onUploaded={handleUploaded} />
        </div>
      </div>
    </div>
  );
}
