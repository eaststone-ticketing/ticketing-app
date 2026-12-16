import { useState } from 'react';
import { createPortal } from 'react-dom';
import { TbGrave2 } from "react-icons/tb";
import { IoMdArrowDropright, IoMdArrowDropdown } from "react-icons/io";
import { HiOutlineMail } from "react-icons/hi";
import { IoPersonOutline } from "react-icons/io5";
import { BsTelephone } from "react-icons/bs";
import ArendeCardButtons from '../ArendeCardButtons.jsx'
import handleStatusChange from '../handleStatusChange.js'
import { updateArende } from "../api.js";
import { ticketColorStyle } from '../Helpers/ticketColors.js'
import {
  isGodkannandeChecked,
  canSendAnsokan,
  getRequiredParties,
  partyLabel,
} from '../Helpers/approvalFields.js'
import getTypes from '../Helpers/getTypes.js'
import hasType  from '../Helpers/hasType.js'
import {
  buildDependentTypesMap,
  canCombineTypes,
  getAvailableTypesToAdd,
  getTypeById,
  resolveTypeToken,
} from '../Helpers/arendeTypeOptions.js'
import { withSyncedSmajobbArtiklar } from '../Helpers/artiklarHelpers.js'
import { usePriceConfig } from '../Helpers/PriceConfigContext.jsx'
import { useArendeTyper } from '../Helpers/ArendeTyperContext.jsx'
import addFinishComment from './addFinishComment.js'
import laggTillTrace from '../laggTillTrace.jsx'
import archiveLinkedStones from '../Helpers/archiveLinkedStones.js'
import toggleHamtad, { isHamtad } from '../Helpers/toggleHamtad.js'
import { attrWithoutDeadline } from '../Helpers/setDeadline.js'

const EMPTY_JOBB_FORM = {
  utforare: "",
  problem: "",
  anteckningar: "",
};

const URSPRUNG_LOGOS = {
  Eaststone: "/Eaststone.svg",
  "Stockholms Gravstenar": "/SG.svg",
};

async function handleSignerad(arende, setArenden) {
  const newValue = arende.signerad === 1 ? 0 : 1;
  const updatedArende = { ...arende, signerad: newValue };
  setArenden(prev =>
    prev.map(a => a.id === arende.id ? updatedArende : a)
  );
  await updateArende(arende.id, updatedArende);
}

async function handleFakturerad(arende, setArenden) {
  const newValue = arende.fakturerad === 1 ? 0 : 1;
  const updatedArende = { ...arende, fakturerad: newValue };
  setArenden(prev =>
    prev.map(a => a.id === arende.id ? updatedArende : a)
  );
  await updateArende(arende.id, updatedArende);
}

async function handleAddType(arende, setArenden, typeToAdd, priceConfig, dependentMap) {
  const types = getTypes(arende.arendeTyp);
  if (!typeToAdd || types.includes(typeToAdd)) return;
  const requiredType = dependentMap[typeToAdd];
  if (requiredType && !types.includes(requiredType)) return;
  const updatedArende = withSyncedSmajobbArtiklar(
    {
      ...arende,
      arendeTyp: [...types, typeToAdd].join(", "),
    },
    priceConfig
  );
  setArenden(prev =>
    prev.map(a => a.id === arende.id ? updatedArende : a)
  );
  await updateArende(arende.id, updatedArende);
}

async function handleRemoveType(arende, setArenden, typeToRemove, priceConfig, dependentMap) {
  const types = getTypes(arende.arendeTyp);
  if (types.length <= 1) return;
  // Dependent types must not be left as the only remaining type.
  if (
    Object.values(dependentMap).includes(typeToRemove) &&
    types.some(type => dependentMap[type] === typeToRemove)
  ) {
    window.alert(`Ta bort beroende typer (t.ex. Omslipning) innan du tar bort ${typeToRemove}.`);
    return;
  }
  const updatedArende = withSyncedSmajobbArtiklar(
    {
      ...arende,
      arendeTyp: types.filter(t => t !== typeToRemove).join(", "),
    },
    priceConfig
  );
  setArenden(prev =>
    prev.map(a => a.id === arende.id ? updatedArende : a)
  );
  await updateArende(arende.id, updatedArende);
}

export default function ArendeCard({
  arende,
  showMore,
  setShowMore,
  setActiveArende,
  kyrkogardar,
  setArenden,
  onRecordAnsokan,
  handleDeleteButton,
}) {
  const [jobbFormType, setJobbFormType] = useState(null);
  const [jobbForm, setJobbForm] = useState(EMPTY_JOBB_FORM);
  const { priceConfig } = usePriceConfig();
  const { arendeTyper, typeColorMap } = useArendeTyper();
  const dependentMap = buildDependentTypesMap(arendeTyper);

  const currentTypes = getTypes(arende.arendeTyp);
  const ursprungLogo = URSPRUNG_LOGOS[arende.ursprung];
  const canCombine = canCombineTypes(currentTypes, arendeTyper);
  const availableTypes = getAvailableTypesToAdd(currentTypes, arendeTyper);
  const requiredParties = getRequiredParties(arende.arendeTyp, arendeTyper);
  const onApprovalTrack = requiredParties.length > 0;
  const showSignerad = requiredParties.includes('kyrkogård');
  const showHamtad = hasType(arende.arendeTyp, 'nyinskription');
  const hasActionButtons =
    onApprovalTrack &&
    requiredParties.some((party) => canSendAnsokan(arende, party));
  const deadlineLabel = arende.attr?.deadline
    ? `Deadline: ${arende.attr.deadline}`
    : null;

  function labelFor(typeId) {
    return getTypeById(typeId, arendeTyper)?.name
      || resolveTypeToken(typeId, arendeTyper)?.name
      || typeId;
  }

  function openJobbForm(type) {
    setJobbFormType(type);
    setJobbForm(EMPTY_JOBB_FORM);
  }

  function closeJobbForm() {
    setJobbFormType(null);
    setJobbForm(EMPTY_JOBB_FORM);
  }

  async function submitJobbForm(e) {
    e.preventDefault();
    const finishedType = jobbFormType;
    const formSnapshot = { ...jobbForm };
    const arendeSnapshot = arende;
    const types = getTypes(arendeSnapshot.arendeTyp);

    const finishedTypeLabel = labelFor(finishedType);

    if (
      Object.values(dependentMap).includes(finishedType) &&
      types.some(type => dependentMap[type] === finishedType)
    ) {
      window.alert(`Ta bort eller slutför beroende typer (t.ex. Omslipning) innan du slutför ${finishedTypeLabel}.`);
      return;
    }

    const updatedArende =
      types.length > 1
        ? withSyncedSmajobbArtiklar(
            {
              ...arendeSnapshot,
              arendeTyp: types
                .filter(type => type !== finishedType)
                .join(", "),
            },
            priceConfig
          )
        : {
            ...arendeSnapshot,
            status: "Stängt",
            attr: attrWithoutDeadline(arendeSnapshot.attr),
          };

    setArenden(prev =>
      prev.map(a => (a.id === arendeSnapshot.id ? updatedArende : a))
    );
    closeJobbForm();

    try {
      await updateArende(arendeSnapshot.id, updatedArende);
    } catch (err) {
      console.error("Kunde inte uppdatera ärendetyp/status:", err);
    }

    if (updatedArende.status === "Stängt") {
      try {
        await archiveLinkedStones(arendeSnapshot.id);
      } catch (err) {
        console.error("Kunde inte arkivera kopplade stenar:", err);
      }
    }

    try {
      await laggTillTrace(
        types.length > 1
          ? `markerade ${finishedTypeLabel} som utfört.`
          : "ändrade status till Stängt",
        arendeSnapshot
      );
    } catch (err) {
      console.error("Kunde inte spara trace:", err);
    }

    try {
      await addFinishComment(formSnapshot, arendeSnapshot, finishedTypeLabel);
    } catch (err) {
      console.error("Kunde inte spara slutkommentar:", err);
    }
  }

  return (
    <div className= "arende-card-ny"
      style={ticketColorStyle(arende.status, arende.arendeTyp, typeColorMap)}>
      <div>
      <div className = "arende-card-header-and-button">
      <h3 className = "truncate" onClick={() => {setActiveArende(arende); setShowMore(null);}}>{arende.avlidenNamn}: {arende.status}</h3>
      {showMore !== arende.id && <IoMdArrowDropright className = "dropdown-arrow" onClick = {() => {setShowMore(arende.id)}}/>}
      {showMore === arende.id && <IoMdArrowDropdown className = "dropdown-arrow" onClick = {() => {setShowMore(null)}}/>}
      </div>
      <div className = "arende-typ-tags">
      {currentTypes.map(type => (
        <p
          className = "arende-typ-tag"
          key={type}
          style={{ backgroundColor: typeColorMap[type]?.[0] || "transparent" }}
        >
          {labelFor(type)}
          {arende.status !== "Stängt" && (
          <button
            type="button"
            className="arende-typ-tag-check-button"
            onClick={(e) => {
              e.stopPropagation();
              openJobbForm(type);
            }}
          >
            ✓
          </button>
          )}
          {currentTypes.length > 1 && (
            <button
              type="button"
              className="arende-typ-tag-delete-button"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Är du säker på att du vill ta bort taggen "${labelFor(type)}"?`)) {
                  handleRemoveType(arende, setArenden, type, priceConfig, dependentMap);
                }
              }}
            >
              x
            </button>
          )}
        </p>
      ))}
      {canCombine && availableTypes.length > 0 && (
        <select
          className="arende-typ-tag-add-button"
          value=""
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation();
            handleAddType(arende, setArenden, e.target.value, priceConfig, dependentMap);
          }}
        >
          <option value="">+</option>
          {availableTypes.map(type => (
            <option key={type} value={type}>{labelFor(type)}</option>
          ))}
        </select>
      )}
      </div>
      {jobbFormType && createPortal(
        <div
          className="arende-jobb-form-overlay"
          onClick={(e) => {
            e.stopPropagation();
            closeJobbForm();
          }}
        >
          <form
            className="arende-jobb-form"
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitJobbForm}
          >
            <h3>Markera jobb som utfört: {labelFor(jobbFormType)}</h3>
            <label>
              Vem utförde jobbet?
              <input
                type="text"
                value={jobbForm.utforare}
                onChange={(e) => setJobbForm({ ...jobbForm, utforare: e.target.value })}
              />
            </label>
            <label>
              Uppstod några problem?
              <textarea
                value={jobbForm.problem}
                onChange={(e) => setJobbForm({ ...jobbForm, problem: e.target.value })}
              />
            </label>
            <label>
              Övriga anteckningar
              <textarea
                value={jobbForm.anteckningar}
                onChange={(e) => setJobbForm({ ...jobbForm, anteckningar: e.target.value })}
              />
            </label>
            <div className="arende-jobb-form-actions">
              <button type="button" onClick={closeJobbForm}>Avbryt</button>
              <button type="submit">Ok</button>
            </div>
          </form>
        </div>,
        document.body
      )}
      <div className = "arende-typ-checkboxes-and-header">
      <div className = "arende-typ-checkboxes">
      {onApprovalTrack && <>
      {requiredParties.map((party) => (
      <div key={party}>
      <label>{partyLabel(party)}</label>
      <input type = "checkbox" checked = {isGodkannandeChecked(arende, party)} onChange = {() => handleStatusChange(party, arende, setArenden, null, arendeTyper)}></input>
      </div>
      ))}
      {showSignerad && <div>
      <label>Signerad</label>
      <input type = "checkbox" checked = {arende.signerad === 1 || arende.status === "Väntar svar av kyrkogård" || arende.status === "Godkänd av kund, väntar svar av kyrkogård" || arende.status === "Väntar svar av kund och kyrkogård" || arende.status === "Godkänd av kyrkogård" || arende.status === "Godkänd av kyrkogård, väntar svar av kund" || arende.status === "Redo" || arende.status === "Stängt"} onChange = {() => handleSignerad(arende, setArenden)} />
      </div>}
      {showHamtad && <div>
      <label>Hämtad</label>
      <input type = "checkbox" checked = {isHamtad(arende)} onChange = {() => toggleHamtad(arende, { setArenden })} />
      </div>}
      </>}
      <div className = "fakturerad-checkbox">
      <label>Fakturerad</label>
      <input type = "checkbox" checked = {arende.fakturerad === 1} onChange = {() => handleFakturerad(arende, setArenden)} />
      </div>
      </div>
      {!hasActionButtons && deadlineLabel && (
        <p className="arende-card-deadline">{deadlineLabel}</p>
      )}
      </div>
      {hasActionButtons ? (
        <div className="arende-card-actions-row">
          <ArendeCardButtons arende={arende} onRecordAnsokan={onRecordAnsokan} />
          {deadlineLabel && <p className="arende-card-deadline">{deadlineLabel}</p>}
        </div>
      ) : (
        <ArendeCardButtons arende={arende} onRecordAnsokan={onRecordAnsokan} />
      )}
      {showMore === arende.id && <div>
      <p><strong>{arende.status}</strong></p>
      <div className = "arende-card-info-entry">
      <IoPersonOutline className = "icon"></IoPersonOutline>
      <p>{arende.bestallare}</p>
      </div>
      <div className = "arende-card-info-entry">
      <HiOutlineMail className = "icon"/>
      <p>{arende.email}</p>
      </div>
      <div className = "arende-card-info-entry">
      <BsTelephone className = "icon"/>
      <p>{arende.tel}</p>
      </div>
      <div className = "arende-card-bottom">
      <div className = "arende-card-info-entry">
      <TbGrave2 className = "icon"/>
      <p>{arende.kyrkogard}</p>
      </div>
      </div>
      </div>}
      </div>
      <div className="arende-card-right">
      <button className = "delete-button-card" onClick = {(e) =>{e.stopPropagation(); handleDeleteButton(arende)}}>{arende.status !== "raderad" && <p>Radera</p>}{arende.status === "raderad" && <p>Återställ</p>}</button>
      {ursprungLogo && (
        <img
          className="arende-card-ursprung-logo"
          src={ursprungLogo}
          alt={arende.ursprung}
        />
      )}
      </div>
    </div>
  );
}
