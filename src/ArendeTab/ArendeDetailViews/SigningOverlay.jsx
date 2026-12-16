import { useEffect, useState } from 'react'
import { getBilder, addBild, sendSigningEmail } from '../../api.js'
import { getToken } from '../../Helpers/auth.js'
import {
  buildUploadAttr,
  capitalizeName,
  getLoggedInUserName,
} from '../../Helpers/bildAttr.js'
import {
  isPdfKey,
  isSkissBild,
  setExclusiveSkiss,
} from '../../Helpers/skissBild.js'
import recordAnsokan from '../../recordAnsokan.js'
import { applyRecordAnsokan } from '../../Helpers/approvalFields.js'
import { useArendeTyper } from '../../Helpers/ArendeTyperContext.jsx'
import './SigningOverlay.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://192.168.8.171:5000'
const SIGNING_EMAIL_SUFFIX = '.sign.esms.nu'

function defaultSubject(arende) {
  return `Signering ansökan - ${arende.avlidenNamn || ''} - ${arende.kyrkogard || ''}`
}

function defaultBody(arende) {
  const user = capitalizeName(getLoggedInUserName())
  return `Hej!

Här kommer ansökan för uppsättning av gravsten till ${arende.avlidenNamn || ''} för signering.

Önskar dig en fin dag!

Med vänlig hälsning,
${user}
${arende.ursprung || ''}`
}

export default function SigningOverlay({
  arende,
  setArenden,
  setActiveArende,
  onClose,
}) {
  const { arendeTyper } = useArendeTyper()
  const [includeComments, setIncludeComments] = useState(false)
  const [email, setEmail] = useState(() => (arende.email || '').trim())
  const [subject, setSubject] = useState(() => defaultSubject(arende))
  const [body, setBody] = useState(() => defaultBody(arende))
  const [skissBild, setSkissBild] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadSkiss() {
      try {
        const all = await getBilder()
        if (cancelled) return
        const forArende = all.filter((b) => Number(b.arendeID) === Number(arende.id))
        const existing = forArende.find(isSkissBild)
        if (existing) setSkissBild(existing)
      } catch (err) {
        console.error(err)
      }
    }
    loadSkiss()
    return () => {
      cancelled = true
    }
  }, [arende.id])

  async function handleSkissFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      window.alert('Skissen måste vara en PDF')
      return
    }

    setUploading(true)
    setStatus('Laddar upp skiss…')
    try {
      const res = await fetch(`${API_URL}/api/upload-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getToken()}`,
        },
        body: JSON.stringify({ arendeID: arende.id, fileType: 'application/pdf' }),
      })
      if (!res.ok) throw new Error('Kunde inte hämta uppladdnings-URL')
      const { uploadUrl, key } = await res.json()

      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': 'application/pdf' },
      })
      if (!uploadRes.ok) throw new Error('Uppladdning misslyckades')

      const newBild = await addBild({
        arendeID: arende.id,
        key,
        attr: { ...buildUploadAttr(), skiss: 1 },
      })

      const all = await getBilder()
      const forArende = all.filter((b) => Number(b.arendeID) === Number(arende.id))
      await setExclusiveSkiss(forArende, newBild.id, true)
      setSkissBild({ ...newBild, attr: { ...(newBild.attr ?? {}), skiss: 1 } })
      setStatus('Skiss uppladdad')
    } catch (err) {
      console.error(err)
      window.alert(err.message || 'Kunde inte ladda upp skiss')
      setStatus('')
    } finally {
      setUploading(false)
    }
  }

  async function handleSend() {
    if (sending || uploading) return
    if (!skissBild?.id) {
      window.alert('Ladda upp en skiss (PDF) innan du skickar')
      return
    }
    if (!email.trim()) {
      window.alert('E-postadress krävs')
      return
    }
    if (!subject.trim() || !body.trim()) {
      window.alert('Ämne och meddelande krävs')
      return
    }

    setSending(true)
    setStatus('Skickar…')
    try {
      const result = await sendSigningEmail(arende.id, {
        includeComments,
        email: email.trim(),
        subject: subject.trim(),
        body: body.trim(),
        skissBildId: skissBild.id,
      })

      await recordAnsokan('kund', arende, setArenden, arendeTyper)
      const patch = applyRecordAnsokan(arende, 'kund', arendeTyper)
      setActiveArende((prev) =>
        prev && Number(prev.id) === Number(arende.id) ? { ...prev, ...patch } : prev
      )

      window.alert(`Skickat till ${result.to}`)
      onClose()
    } catch (err) {
      console.error(err)
      window.alert(err.message || 'Kunde inte skicka')
      setStatus('')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="signing-overlay" role="dialog" aria-modal="true">
      <div className="signing-overlay-card">
        <h3>Skicka för signering</h3>

        <label className="signing-overlay-field">
          Skiss (PDF)
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleSkissFile}
            disabled={uploading || sending}
          />
        </label>
        {skissBild && (
          <p className="signing-overlay-skiss-name">
            Vald skiss: {skissBild.key?.split('/').pop()}
            {isPdfKey(skissBild.key) ? '' : ' (ej PDF)'}
          </p>
        )}

        <label className="signing-overlay-checkbox">
          <input
            type="checkbox"
            checked={includeComments}
            onChange={(e) => setIncludeComments(e.target.checked)}
            disabled={sending}
          />
          Inkludera kommentarer
        </label>

        <label className="signing-overlay-field">
          Mottagare
          <div className="signing-overlay-email-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={sending}
              placeholder="namn@exempel.se"
              autoComplete="email"
              aria-describedby="signing-email-suffix"
            />
            <span
              id="signing-email-suffix"
              className="signing-overlay-email-suffix"
            >
              {SIGNING_EMAIL_SUFFIX}
            </span>
          </div>
        </label>

        <label className="signing-overlay-field">
          Ämne
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={sending}
          />
        </label>

        <label className="signing-overlay-field">
          Meddelande
          <textarea
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            disabled={sending}
          />
        </label>

        {status ? <p className="signing-overlay-status">{status}</p> : null}

        <div className="signing-overlay-actions">
          <button type="button" onClick={onClose} disabled={sending}>
            Avbryt
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || uploading || !skissBild}
          >
            {sending ? 'Skickar…' : 'Skicka'}
          </button>
        </div>
      </div>
    </div>
  )
}
