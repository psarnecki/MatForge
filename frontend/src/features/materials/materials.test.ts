import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { LookupItemDto, MaterialDto } from '../../types.ts'
import {
  categoryName,
  categoryOptions,
  materialStatuses,
  materialsPath,
  newMaterialValues,
  notesPreview,
  readMaterialErrors,
  statusFilterOptions,
  toMaterialRequest,
  toMaterialValues,
} from './materials.ts'

const material: MaterialDto = {
  id: 4,
  title: 'Knee cut pass',
  url: 'https://www.instagram.com/p/demo-knee-cut/',
  source: 'Instagram',
  categoryId: 3,
  status: 'Watched',
  notes: null,
}

const categories: LookupItemDto[] = [
  { id: 2, code: 'guard', name: 'Guard' },
  { id: 3, code: 'guard_passing', name: 'Guard Passing' },
]

describe('materialStatuses', () => {
  test('lists the statuses in the order of progress', () => {
    assert.deepEqual(materialStatuses, ['Saved', 'Watched', 'Practiced', 'Mastered'])
  })
})

describe('form values', () => {
  test('a new material starts empty and saved', () => {
    assert.deepEqual(newMaterialValues(), { url: '', title: '', categoryId: '', notes: '', status: 'Saved' })
  })

  test('a material becomes form values and the same request again', () => {
    const values = toMaterialValues(material)
    assert.deepEqual(values, {
      url: 'https://www.instagram.com/p/demo-knee-cut/',
      title: 'Knee cut pass',
      categoryId: '3',
      notes: '',
      status: 'Watched',
    })
    assert.deepEqual(toMaterialRequest(values), {
      title: 'Knee cut pass',
      url: 'https://www.instagram.com/p/demo-knee-cut/',
      categoryId: 3,
      status: 'Watched',
      notes: null,
    })
  })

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

  test('blank notes are sent as null', () => {
    assert.equal(toMaterialRequest({ ...newMaterialValues(), notes: '   ' }).notes, null)
  })
})

describe('materialsPath', () => {
  test('leaves out the filters set to All', () => {
    assert.equal(materialsPath(null, null), '/materials')
  })

  test('adds the status, the category or both', () => {
    assert.equal(materialsPath('Watched', null), '/materials?status=Watched')
    assert.equal(materialsPath(null, 6), '/materials?categoryId=6')
    assert.equal(materialsPath('Mastered', 1), '/materials?status=Mastered&categoryId=1')
  })
})

describe('filter and form options', () => {
  test('statuses start with All statuses', () => {
    assert.deepEqual(statusFilterOptions(), [
      { value: '', label: 'All statuses' },
      { value: 'Saved', label: 'Saved' },
      { value: 'Watched', label: 'Watched' },
      { value: 'Practiced', label: 'Practiced' },
      { value: 'Mastered', label: 'Mastered' },
    ])
  })

  test('categories keep the lookups order after the empty choice', () => {
    assert.deepEqual(categoryOptions(categories, 'No category'), [
      { value: '', label: 'No category' },
      { value: '2', label: 'Guard' },
      { value: '3', label: 'Guard Passing' },
    ])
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

  test('uses its own text for a blank title and a blank link', () => {
    const errors = readMaterialErrors(
      { title: ['The Title field is required.'], url: ['The Url field is required.'] },
      { ...request, title: '', url: '' },
    )
    assert.deepEqual(errors.fields, { title: 'Enter a title.', url: 'Paste a link.' })
  })

  test('uses its own text for a text over the limit', () => {
    const errors = readMaterialErrors(
      {
        title: ['The field Title must be a string with a maximum length of 200.'],
        url: ['The field Url must be a string with a maximum length of 500.'],
        notes: ['The field Notes must be a string with a maximum length of 2000.'],
      },
      { ...request, title: 'x'.repeat(201), url: 'https://example.org/' + 'a'.repeat(481), notes: 'x'.repeat(2001) },
    )
    assert.deepEqual(errors.fields, {
      title: 'Use a title of at most 200 characters.',
      url: 'Use a link of at most 500 characters.',
      notes: 'Use at most 2,000 characters.',
    })
  })

  test('reads "$." keys and ignores the request key', () => {
    const errors = readMaterialErrors({ '$.categoryId': ['Bad value.'], request: ['The request field is required.'] }, request)
    assert.deepEqual(errors, { fields: { categoryId: 'Bad value.' }, form: null })
  })

  test('turns an unknown key or an empty answer into one form message', () => {
    assert.deepEqual(readMaterialErrors({ status: ['Bad value.'] }, request), {
      fields: {},
      form: 'Something went wrong. Try again.',
    })
    assert.deepEqual(readMaterialErrors({}, request), { fields: {}, form: 'Something went wrong. Try again.' })
  })
})

describe('categoryName', () => {
  test('finds the name of the category', () => {
    assert.equal(categoryName(categories, 3), 'Guard Passing')
  })

  test('shows the no-category text without a category or for an unknown id', () => {
    assert.equal(categoryName(categories, null), 'No category')
    assert.equal(categoryName(categories, 99), 'No category')
  })
})

describe('notesPreview', () => {
  test('takes the first line with text', () => {
    assert.equal(notesPreview('Keep the knee low'), 'Keep the knee low')
    assert.equal(notesPreview('\n  Keep the knee low  \r\nThen switch hips'), 'Keep the knee low')
  })

  test('is null without notes or with only blank lines', () => {
    assert.equal(notesPreview(null), null)
    assert.equal(notesPreview(' \n \n'), null)
  })
})
