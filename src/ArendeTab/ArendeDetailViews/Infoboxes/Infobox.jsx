    
import { FaRegEdit } from "react-icons/fa";
import { useState } from 'react';
import { InfoboxForm } from './InfoboxForm.jsx'
import './Infobox.css'
import { useArendeTyper } from '../../../Helpers/ArendeTyperContext.jsx'
import { formatArendeTypLabel } from '../../../Helpers/arendeTypeOptions.js'

export function Infobox({activeArende, setActiveArende, header, fields, editAllowed = true, onKyrkogardClick, children}){
        
        const [edit, setEdit] = useState(false);
        const { arendeTyper } = useArendeTyper()

        function displayValue(key, type) {
          const raw = activeArende?.[key]
          if (key === 'arendeTyp' || type === 'typ') {
            return formatArendeTypLabel(raw, arendeTyper) || ' '
          }
          return raw ?? ' '
        }

        return <div className = "arende-detail-bestallare-infobox">
            <div className = "arende-detail-infobox-header-and-edit-button">
                <h3>{header}</h3>
                {editAllowed && <button onClick = {() => setEdit(!edit)}><FaRegEdit /></button>}
            </div>
            {edit && <InfoboxForm activeArende = {activeArende} setActiveArende = {setActiveArende} setEdit = {setEdit} fields = {fields}/>}
            {!edit && <>
                {fields.map(([label, key, type]) =>
                    <div className = "arende-detail" key = {key}>
                        {label && <span className = "infobox-label">{label}</span>}
                        {type === "kyrkogard" && onKyrkogardClick && activeArende?.[key]
                            ? <span className = "infobox-content infobox-kyrkogard-link" onClick = {onKyrkogardClick}>{activeArende[key]}</span>
                            : <span className = {label ? "infobox-content" : "infobox-content-header"}>{displayValue(key, type)}</span>}
                    </div>
                )}
                {children}
            </>}
        </div>
    }
