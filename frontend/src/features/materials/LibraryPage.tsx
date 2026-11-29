import { useState } from 'react'
import { useLookups } from '../../api/useLookups'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { MaterialDto, MaterialStatus } from '../../types'
import { DeleteMaterialForm } from './DeleteMaterialForm'
import { MaterialFilters } from './MaterialFilters'
import { MaterialForm } from './MaterialForm'
import { MaterialRow } from './MaterialRow'
import { newMaterialValues, toMaterialValues } from './materials'
import { useMaterials } from './useMaterials'

// Delete replaces the edit form in the same dialog
type DialogState = { mode: 'create' } | { mode: 'edit'; material: MaterialDto } | { mode: 'delete'; material: MaterialDto } | null

const dialogTitles = {
  create: texts.library.newMaterialTitle,
  edit: texts.library.editMaterialTitle,
  delete: texts.library.deleteMaterialTitle,
}

// Materials in the server's order (newest first), filtered on the server
export function LibraryPage() {
  const [status, setStatus] = useState<MaterialStatus | null>(null)
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [dialog, setDialog] = useState<DialogState>(null)
  const { materials, error, reload } = useMaterials(status, categoryId)
  const { lookups, error: lookupsError } = useLookups()
  const showToast = useToast()
  const categories = lookups?.materialCategories ?? []
  const filtered = status !== null || categoryId !== null
  const shownError = error ?? lookupsError

  function finish(message: string) {
    setDialog(null)
    showToast(message, 'success')
    reload()
  }

  return (
    <div className="materials-page">
      <h1>{texts.library.title}</h1>
      <div className="materials-actions">
        <Button disabled={!lookups} onClick={() => setDialog({ mode: 'create' })}>
          {texts.library.newMaterial}
        </Button>
      </div>
      <MaterialFilters
        status={status}
        categoryId={categoryId}
        categories={categories}
        onStatusChange={setStatus}
        onCategoryChange={setCategoryId}
      />
      <div className="materials-content">
        {shownError ? (
          <p className="materials-error" role="alert">
            {shownError}
          </p>
        ) : !materials || !lookups ? (
          <p className="materials-muted">{texts.common.loading}</p>
        ) : materials.length === 0 ? (
          <p className="materials-muted">{filtered ? texts.library.noMatches : texts.library.empty}</p>
        ) : (
          <ul className="materials-list">
            {materials.map((material) => (
              <MaterialRow
                key={material.id}
                material={material}
                categories={categories}
                onChanged={reload}
                onEdit={(edited) => setDialog({ mode: 'edit', material: edited })}
              />
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={dialog !== null}
        title={dialog ? dialogTitles[dialog.mode] : ''}
        onClose={() => setDialog(null)}
        className="dialog-sheet materials-dialog"
      >
        {dialog?.mode === 'create' && (
          <MaterialForm initialValues={newMaterialValues()} categories={categories} onSaved={() => finish(texts.library.materialSaved)} />
        )}
        {dialog?.mode === 'edit' && (
          <MaterialForm
            key={dialog.material.id}
            initialValues={toMaterialValues(dialog.material)}
            categories={categories}
            materialId={dialog.material.id}
            onSaved={() => finish(texts.library.materialSaved)}
            onDelete={() => setDialog({ mode: 'delete', material: dialog.material })}
          />
        )}
        {dialog?.mode === 'delete' && (
          <DeleteMaterialForm
            material={dialog.material}
            onCancel={() => setDialog({ mode: 'edit', material: dialog.material })}
            onDeleted={() => finish(texts.library.materialDeleted)}
          />
        )}
      </Dialog>
    </div>
  )
}
