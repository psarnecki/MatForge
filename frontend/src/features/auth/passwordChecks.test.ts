import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { passwordChecks } from './passwordChecks.ts'

describe('passwordChecks', () => {
  test('a password with every kind of character passes all rules', () => {
    assert.deepEqual(passwordChecks('Demo1234!'), { length: true, uppercase: true, lowercase: true, digit: true, symbol: true })
  })

  test('an empty password passes none', () => {
    assert.deepEqual(passwordChecks(''), { length: false, uppercase: false, lowercase: false, digit: false, symbol: false })
  })

  test('counts letters with diacritics as letters, not symbols', () => {
    assert.deepEqual(passwordChecks('Łż'), { length: false, uppercase: true, lowercase: true, digit: false, symbol: false })
  })
})
