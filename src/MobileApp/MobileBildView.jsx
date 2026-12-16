import { getBilder, updateBild } from "../api.js";
import { useEffect, useState } from "react";
import UploadButton from "../UploadButton.jsx";
import {
  appendNameAndDate,
  capitalizeName,
  isOwnBildKommentar,
} from "../Helpers/bildAttr.js";

export default function MobileBildView({arende}){
    const R2_URL_PUB = "https://pub-b57e1e9dcdfe4d67981fce0351584079.r2.dev";
    const [bilder, setBilder] = useState([]);
    const [bildIndex, setBildIndex] = useState(0)
    const [imageWidth, setImageWidth] = useState(200)
    const [currentKommentar, setCurrentKommentar] = useState("")
    const [createKommentar, setCreateKommentar] = useState(false)

    async function loadBilder() {
      const data = await getBilder();
      setBilder(data);
    }

    useEffect(() => {
        loadBilder();
    }, []);

    useEffect(() => {
      setCurrentKommentar("")
      setCreateKommentar(false)
    }, [bildIndex, arende?.id]);

    const arendeBilder = bilder.filter(
        (bild) => bild.arendeID === arende.id
    );
    const activeFil = arendeBilder[bildIndex]
    const kommentarer = Array.isArray(activeFil?.attr?.kommentarer)
      ? activeFil.attr.kommentarer
      : []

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
        setCreateKommentar(false)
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

    async function handleUploaded(newBild) {
      if (newBild?.id) {
        setBilder(prev => [...prev, newBild]);
        setBildIndex(arendeBilder.length);
      } else {
        await loadBilder();
      }
    }

    return <div className="mobile-bild-view">
        {arendeBilder.length > 0 && <div>
        <h3>Galleri</h3>
        <div className = "galleri">
          <img
            className = "ArendeImageView-image"
            onClick = {() => setImageWidth(imageWidth === 200 ? 500 : 200)}
            src={`${R2_URL_PUB}/${arendeBilder[bildIndex]?.key}`}
            style={{ width: `${imageWidth}px`, margin: "10px" }}
          />
          <p>Bild {bildIndex + 1}/{arendeBilder.length}</p>
          {activeFil?.attr?.user ? (
            <p>Uppladdad av: {capitalizeName(activeFil.attr.user)}</p>
          ) : null}
          {activeFil?.attr?.tid ? <p>{activeFil.attr.tid}</p> : null}
          <div>
            <button type="button" onClick = {() => {setBildIndex(bildIndex > 0 ? bildIndex - 1 : arendeBilder.length - 1)}}>←</button>
            <button type="button" onClick = {() => {setBildIndex(bildIndex + 1< arendeBilder.length ? bildIndex + 1 : 0)}}>→</button>
          </div>
          <div className="mobile-bild-kommentarer">
            <h4>Kommentarer</h4>
            <div className="mobile-bild-kommentarer-scroll">
              {kommentarer.length === 0 && <p>Inga kommentarer ännu.</p>}
              {kommentarer.map((k) => (
                <div className="kommentar-card" key={k.id}>
                  <pre className="pre">{k.innehall}</pre>
                  {isOwnBildKommentar(k) && (
                    <button
                      type="button"
                      className="delete-kommentar-button"
                      onClick={() => deleteKommentar(k)}
                    >
                      Radera
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setCreateKommentar(!createKommentar)}>
              + Lägg till ny kommentar
            </button>
            {createKommentar && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  addNewKommentar()
                }}
              >
                <textarea
                  className="kommentarsfalt"
                  value={currentKommentar}
                  onChange={(e) => setCurrentKommentar(e.target.value)}
                />
                <button className="lagg-till-kommentar-button" type="submit">
                  Lägg till kommentar
                </button>
              </form>
            )}
          </div>
          </div>
        </div>}
        {arendeBilder.length === 0 && <div>
            <p>Inga bilder</p>
            </div>
        }
        <div className="mobile-bild-upload">
          <h3>Ladda upp bild</h3>
          <UploadButton arendeID={arende.id} onUploaded={handleUploaded} />
        </div>
        </div>
}
