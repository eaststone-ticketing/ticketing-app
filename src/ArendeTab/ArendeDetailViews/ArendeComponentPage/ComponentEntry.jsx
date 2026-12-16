import { FaRegTrashAlt } from "react-icons/fa";
import { FaRegEdit } from "react-icons/fa";
import './ComponentEntry.css'

export function ComponentEntry ({ component, onEdit, onDelete }) {
    const name = component?.attr?.name || component?.body?.name || 'Tillbehör'
    const amount = component?.attr?.amount

    return <div className = "component-entry">
            <p>
              {name}
              {typeof amount === 'number' ? ` · ${amount} kr` : ''}
            </p>
            <div className = "component-entry-buttons">
            <button
              type="button"
              className = "component-entry-edit-button"
              onClick={() => onEdit?.(component)}
              aria-label="Redigera"
              title="Redigera"
            >
              <FaRegEdit />
            </button>
            <button
              type="button"
              className = "component-entry-trashcan"
              onClick={() => onDelete?.(component)}
              aria-label="Ta bort"
              title="Ta bort"
            >
              <FaRegTrashAlt />
            </button>
            </div>
        </div>
}
