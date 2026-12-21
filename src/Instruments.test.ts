import { expect, test } from 'vitest'
import { readout } from './Instruments'

test('无电时没有读数，有电时允许明确的零', () => {
  expect(readout(false, 0)).toBeNull()
  expect(readout(false, 1080)).toBeNull()
  expect(readout(true, 0)).toBe('0 RPM')
  expect(readout(true, 1080)).toBe('1080 RPM')
})
