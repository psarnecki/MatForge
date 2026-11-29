import { useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import { Button } from '../../components/Button'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { MaterialDto } from '../../types'

interface DeleteMaterialFormProps {
  material: MaterialDto
  onCancel: () => void
  onDeleted: () => void
}

export function DeleteMaterialForm({ material, onCancel, onDeleted }: DeleteMaterialFormProps) {
  const [deleting, setDeleting] = useState(false)
  const showToast = useToast()

  async function handleDelete() {
    setDeleting(true)
    try {
      await apiFetch(`/materials/${material.id}`, { method: 'DELETE' })
      onDeleted()
    } catch (caught) {
      showToast(errorMessage(caught), 'error')
      setDeleting(false)
    }
  }

  return (
    <div className="materials-form">
      <p>{texts.library.deleteMaterialQuestion(material.title)}</p>
      <div className="materials-dialog-actions">
        <Button variant="secondary" onClick={onCancel}>
          {texts.common.cancel}
        </Button>
        <Button loading={deleting} onClick={handleDelete}>
          {texts.library.deleteMaterial}
        </Button>
      </div>
    </div>
  )
}
