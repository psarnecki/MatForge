import { Select } from '../../components/Select'
import { texts } from '../../texts'
import type { LookupItemDto, MaterialStatus } from '../../types'
import { categoryOptions, statusFilterOptions } from './materials'

interface MaterialFiltersProps {
  status: MaterialStatus | null
  categoryId: number | null
  categories: LookupItemDto[]
  onStatusChange: (status: MaterialStatus | null) => void
  onCategoryChange: (categoryId: number | null) => void
}

// An empty value stands for all statuses or all categories
export function MaterialFilters({ status, categoryId, categories, onStatusChange, onCategoryChange }: MaterialFiltersProps) {
  return (
    <div className="materials-filters">
      <Select
        label={texts.library.status}
        value={status ?? ''}
        options={statusFilterOptions()}
        onChange={(value) => onStatusChange(value ? (value as MaterialStatus) : null)}
      />
      <Select
        label={texts.library.category}
        value={categoryId === null ? '' : String(categoryId)}
        options={categoryOptions(categories, texts.library.allCategories)}
        onChange={(value) => onCategoryChange(value ? Number(value) : null)}
      />
    </div>
  )
}
