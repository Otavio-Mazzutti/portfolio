import { describe, expect, it } from 'vitest'
import { catchAt, parseVisited } from './progress'

describe('parseVisited', () => {
  it('restores known places without duplicates', () => {
    expect(parseVisited('["farm","lake","farm"]')).toEqual(['farm', 'lake'])
  })
  it.each([null, '', '{oops', '{"a":1}', 'null', '[1,"castle"]'])('starts from zero with %j', (raw) => {
    expect(parseVisited(raw)).toEqual([])
  })
})

describe('catchAt', () => {
  it('goes through every format and starts over', () => {
    expect([0, 1, 2, 3, 4].map(catchAt)).toEqual(['csv', 'json', 'xlsx', 'parquet', 'csv'])
  })
})
