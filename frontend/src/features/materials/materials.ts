import { texts } from '../../texts.ts'
import type { LookupItemDto, MaterialDto, MaterialRequest, MaterialStatus } from '../../types.ts'

export const materialStatuses: MaterialStatus[] = ['Saved', 'Watched', 'Practiced', 'Mastered']

// Editable material with the category id stored as text
export interface MaterialValues {
  url: string
  title: string
  categoryId: string
  notes: string
  // Not in the form, kept so that saving does not change it
  status: MaterialStatus
}

export function newMaterialValues(): MaterialValues {
  return { url: '', title: '', categoryId: '', notes: '', status: 'Saved' }
}

export function toMaterialValues(material: MaterialDto): MaterialValues {
  return {
    url: material.url,
    title: material.title,
    categoryId: material.categoryId === null ? '' : String(material.categoryId),
    notes: material.notes ?? '',
    status: material.status,
  }
}

// A pasted link often brings spaces or a line break with it
export function toMaterialRequest(values: MaterialValues): MaterialRequest {
  return {
    title: values.title.trim(),
    url: values.url.trim(),
    categoryId: values.categoryId ? Number(values.categoryId) : null,
    status: values.status,
    notes: values.notes.trim() || null,
  }
}

// List path with only the filters that are set
export function materialsPath(status: MaterialStatus | null, categoryId: number | null): string {
  const params = new URLSearchParams()
  if (status !== null) {
    params.set('status', status)
  }
  if (categoryId !== null) {
    params.set('categoryId', String(categoryId))
  }
  const query = params.toString()
  return query ? `/materials?${query}` : '/materials'
}

export function statusFilterOptions(): { value: string; label: string }[] {
  return [
    { value: '', label: texts.library.allStatuses },
    ...materialStatuses.map((status) => ({ value: status, label: texts.library.statuses[status] })),
  ]
}

// Categories in the lookups order after the empty choice ("All categories" in the filter, "No category" in the form)
export function categoryOptions(categories: LookupItemDto[], emptyLabel: string): { value: string; label: string }[] {
  return [{ value: '', label: emptyLabel }, ...categories.map((category) => ({ value: String(category.id), label: category.name }))]
}

// The server's limits, used to replace its generic length messages
const titleMaxLength = 200
const urlMaxLength = 500
const notesMaxLength = 2000

// Fields whose server errors are shown under their inputs
const fieldKeys = ['url', 'title', 'categoryId', 'notes'] as const
export type MaterialFieldKey = (typeof fieldKeys)[number]
export type MaterialFieldErrors = Partial<Record<MaterialFieldKey, string>>

// Maps server validation errors to the fields, anything else becomes one message above the buttons
export function readMaterialErrors(serverErrors: Record<string, string[]>, request: MaterialRequest) {
  const fields: MaterialFieldErrors = {}
  let form: string | null = null
  for (const [rawKey, messages] of Object.entries(serverErrors)) {
    // A value the JSON reader cannot convert comes back as "$.field"
    const key = rawKey.replace(/^\$\./, '')
    if (key === 'request') {
      continue
    }
    if (key === 'title' && request.title === '') {
      fields.title = texts.library.titleRequired
    } else if (key === 'title' && request.title.length > titleMaxLength) {
      fields.title = texts.library.titleTooLong
    } else if (key === 'url' && request.url === '') {
      fields.url = texts.library.urlRequired
    } else if (key === 'url' && request.url.length > urlMaxLength) {
      fields.url = texts.library.urlTooLong
    } else if (key === 'notes' && (request.notes ?? '').length > notesMaxLength) {
      fields.notes = texts.library.notesTooLong
    } else if ((fieldKeys as readonly string[]).includes(key)) {
      fields[key as MaterialFieldKey] = messages[0]
    } else {
      form = texts.errors.unexpected
    }
  }
  if (form === null && Object.keys(fields).length === 0) {
    form = texts.errors.unexpected
  }
  return { fields, form }
}

// The category name from the lookups, or the no-category text
export function categoryName(categories: LookupItemDto[], categoryId: number | null): string {
  return categories.find((category) => category.id === categoryId)?.name ?? texts.library.noCategory
}

// The first line with text, shown under the title
export function notesPreview(notes: string | null): string | null {
  return notes?.split('\n').map((line) => line.trim()).find((line) => line !== '') ?? null
}
