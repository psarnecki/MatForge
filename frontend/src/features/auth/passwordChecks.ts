export type PasswordRule = 'length' | 'uppercase' | 'lowercase' | 'digit' | 'symbol'

export const passwordRules: PasswordRule[] = ['length', 'uppercase', 'lowercase', 'digit', 'symbol']

// Default Identity rules, checked per UTF-16 unit like .NET char ("Ł" is uppercase, spaces and emoji are symbols)
export function passwordChecks(password: string): Record<PasswordRule, boolean> {
  const units = password.split('')
  return {
    length: password.length >= 6,
    uppercase: units.some((unit) => /\p{Lu}/u.test(unit)),
    lowercase: units.some((unit) => /\p{Ll}/u.test(unit)),
    digit: units.some((unit) => /\p{Nd}/u.test(unit)),
    symbol: units.some((unit) => !/[\p{L}\p{Nd}]/u.test(unit)),
  }
}
