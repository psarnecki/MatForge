import { useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { LookupItemDto, MaterialDto, MaterialStatus } from '../../types'
import { categoryName, materialStatuses, notesPreview } from './materials'
import { SourceIcon } from './SourceIcon'

interface MaterialRowProps {
  material: MaterialDto
  categories: LookupItemDto[]
  // Reloads the list after a status change
  onChanged: () => void
  onEdit: (material: MaterialDto) => void
}

export function MaterialRow({ material, categories, onChanged, onEdit }: MaterialRowProps) {
  const [status, setStatus] = useState(material.status)
  const [serverStatus, setServerStatus] = useState(material.status)
  const [saving, setSaving] = useState(false)
  const showToast = useToast()
  const preview = notesPreview(material.notes)

  // Takes the new status from a reloaded list without remounting the row, so the select keeps its focus
  if (material.status !== serverStatus) {
    setServerStatus(material.status)
    setStatus(material.status)
  }

  async function changeStatus(next: MaterialStatus) {
    const previous = status
    setStatus(next)
    setSaving(true)
    try {
      await apiFetch<MaterialDto>(`/materials/${material.id}/status`, { method: 'PATCH', body: { status: next } })
      showToast(texts.library.statusChanged(texts.library.statuses[next]), 'success')
      onChanged()
    } catch (caught) {
      setStatus(previous)
      showToast(errorMessage(caught), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="materials-row">
      <div className="materials-main">
        <p className="materials-title">
          <a href={material.url} target="_blank" rel="noopener noreferrer">
            {material.title}
          </a>
        </p>
        {preview && <p className="materials-preview">{preview}</p>}
      </div>
      <p className="materials-source">
        <SourceIcon source={material.source} />
        {texts.library.sources[material.source]}
      </p>
      <p className="materials-category">{categoryName(categories, material.categoryId)}</p>
      <select
        className="materials-status"
        aria-label={texts.library.statusOf(material.title)}
        aria-busy={saving}
        value={status}
        onChange={(event) => changeStatus(event.target.value as MaterialStatus)}
      >
        {materialStatuses.map((item) => (
          <option key={item} value={item}>
            {texts.library.statuses[item]}
          </option>
        ))}
      </select>
      <button type="button" className="materials-edit" aria-label={texts.library.editLabel(material.title)} onClick={() => onEdit(material)}>
        {texts.library.edit}
      </button>
    </li>
  )
}
