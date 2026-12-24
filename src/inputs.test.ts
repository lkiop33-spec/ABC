import { expect, test } from 'vitest';
import { DEFAULT_INPUTS, totalYears } from './inputs';

test('기본값의 전체 기간은 엑셀 F12와 같은 50년이다', () => {
  expect(totalYears(DEFAULT_INPUTS)).toBe(50);
});
