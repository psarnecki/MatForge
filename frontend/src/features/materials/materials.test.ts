import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  newMaterialValues,
  readMaterialErrors,
  toMaterialRequest,
} from './materials.ts'

describe('form values', () => {
  test('the request trims the link, the title and the notes', () => {
    const request = toMaterialRequest({
      url: '  https://youtu.be/abc\n',
      title: ' Armbar chain ',
      categoryId: '',
      notes: '  Grips first ',
      status: 'Saved',
    })
    assert.deepEqual(request, {
      title: 'Armbar chain',
      url: 'https://youtu.be/abc',
      categoryId: null,
      status: 'Saved',
      notes: 'Grips first',
    })
  })
})

describe('readMaterialErrors', () => {
  const request = toMaterialRequest({ ...newMaterialValues(), title: 'Armbar', url: 'youtube.com/watch' })

  test('puts server messages under their fields', () => {
    const errors = readMaterialErrors(
      { url: ['Enter a full link starting with http:// or https://.'], categoryId: ['Choose a category.'] },
      request,
    )
    assert.deepEqual(errors, {
      fields: { url: 'Enter a full link starting with http:// or https://.', categoryId: 'Choose a category.' },
      form: null,
    })
  })
})
