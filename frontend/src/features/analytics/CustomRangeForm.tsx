import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { texts } from '../../texts'
import { customRangeErrors, type CustomRangeErrors } from './periods'

interface CustomRangeFormProps {
  from: string
  to: string
  today: string
  onApply: (from: string, to: string) => void
}

// Changes reach the URL only on Apply, so a half-typed date never starts a request
export function CustomRangeForm({ from: initialFrom, to: initialTo, today, onApply }: CustomRangeFormProps) {
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [errors, setErrors] = useState<CustomRangeErrors>({ from: null, to: null })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found = customRangeErrors(from, to, today)
    setErrors(found)
    if (!found.from && !found.to) {
      onApply(from, to)
    }
  }

  return (
    <form className="analytics-custom" onSubmit={handleSubmit} noValidate>
      <Field label={texts.dashboard.from} type="date" value={from} onChange={setFrom} error={errors.from ?? undefined} />
      <Field label={texts.dashboard.to} type="date" value={to} onChange={setTo} error={errors.to ?? undefined} />
      <Button type="submit" variant="secondary">
        {texts.dashboard.apply}
      </Button>
    </form>
  )
}
