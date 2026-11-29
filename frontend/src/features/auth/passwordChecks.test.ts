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

  test('needs at least six characters', () => {
    assert.equal(passwordChecks('Ab1!x').length, false)
    assert.equal(passwordChecks('Ab1!xy').length, true)
  })

  test('counts letters with diacritics as letters, not symbols', () => {
    assert.deepEqual(passwordChecks('Łż'), { length: false, uppercase: true, lowercase: true, digit: false, symbol: false })
  })

  test('counts a space and an emoji as symbols', () => {
    assert.equal(passwordChecks('ab cd').symbol, true)
    assert.equal(passwordChecks('ab😀').symbol, true)
  })

  test('counts a digit from another script as a digit', () => {
    assert.equal(passwordChecks('٣').digit, true)
  })

  test('counts an emoji as two characters like .NET', () => {
    assert.equal(passwordChecks('abcd😀').length, true)
  })
})
