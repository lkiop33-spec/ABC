import { expect, test } from 'vitest';
import { FIELD_GROUPS, parseInput, toInputText } from './fields';
import { largeAmountHint, toKoreanWon } from './format';
import { DEFAULT_INPUTS } from './inputs';

const fields = FIELD_GROUPS.flatMap((group) => group.fields);
const field = (key: string) => fields.find((item) => item.key === key)!;

test('모든 입력 항목에 입력칸이 하나씩 있다', () => {
  expect(fields.map((item) => item.key).sort()).toEqual(Object.keys(DEFAULT_INPUTS).sort());
});

test('기본값을 표시했다가 다시 읽어도 값이 같다', () => {
  for (const item of fields) {
    const value = DEFAULT_INPUTS[item.key];
    expect(parseInput(item, toInputText(item, value))).toEqual({ value, error: null });
  }
});

test.each([
  ['initialLumpSum', ''], ['initialLumpSum', 'abc'], ['initialLumpSum', '-1'],
  ['splitBuyMonths', '13'], ['holdingYears', '1.5'], ['accumulationYears', '0'],
  ['accumulationReturn', '201'], ['capitalGainsTaxRate', '100'], ['startYear', '1899'],
])('%s에 "%s"를 넣으면 오류로 알린다', (key, text) => {
  expect(parseInput(field(key), text).error).not.toBeNull();
});

test('천원 단위 금액을 억·만원으로 읽는다', () => {
  expect([0, 5, 500, 2505, 100000, 2108801].map(toKoreanWon)).toEqual([
    '0원', '5,000원', '50만원', '250만 5,000원', '1억원', '21억 880만원',
  ]);
});

test('금액은 만원으로 입력받아 천원으로 계산한다', () => {
  const lumpSum = field('initialLumpSum');
  expect(lumpSum.unit).toBe('만원');
  expect(toInputText(lumpSum, 30000)).toBe('3,000');
  expect(parseInput(lumpSum, '10,000').value).toBe(100000);
  expect(parseInput(lumpSum, '250.7').value).toBe(2507);
});

test('1억원 이상일 때만 읽기 쉬운 금액을 덧붙인다', () => {
  expect([99999, 100000].map(largeAmountHint)).toEqual(['', '1억원']);
});
