import { Select } from '../../components/Select'
import { texts } from '../../texts'
import type { LookupsDto } from '../../types'

interface DashboardFilterProps {
  lookups: LookupsDto | null
  disciplineId: number | null
  formatId: number | null
  onChange: (disciplineId: number | null, formatId: number | null) => void
}

// Shared by the sections that use the filter (Overview ignores it)
export function DashboardFilter({ lookups, disciplineId, formatId, onChange }: DashboardFilterProps) {
  const disciplines = lookups?.disciplines ?? []
  const formats = disciplines.find((discipline) => discipline.id === disciplineId)?.formats ?? []

  return (
    <div className="analytics-filter">
      <Select
        label={texts.dashboard.discipline}
        value={disciplineId === null ? '' : String(disciplineId)}
        options={[
          { value: '', label: texts.dashboard.allDisciplines },
          ...disciplines.map((discipline) => ({ value: String(discipline.id), label: discipline.name })),
        ]}
        // A new discipline has its own formats
        onChange={(value) => onChange(value ? Number(value) : null, null)}
        disabled={!lookups}
      />
      <Select
        label={texts.dashboard.format}
        value={formatId === null ? '' : String(formatId)}
        options={[
          { value: '', label: texts.dashboard.allFormats },
          ...formats.map((format) => ({ value: String(format.id), label: format.name })),
        ]}
        onChange={(value) => onChange(disciplineId, value ? Number(value) : null)}
        // A single format filters the same rounds as its discipline
        disabled={formats.length < 2}
      />
    </div>
  )
}
