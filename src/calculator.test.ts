import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { calculate, checkInputs, toRealValue, type YearRow } from './calculator';
import { DEFAULT_INPUTS, type CalculatorInputs } from './inputs';

/** 엑셀 원본에 각 조건을 넣고 Excel로 계산한 결과. rows는 B~AJ열 순서다. */
interface Reference {
  name: string;
  inputs: CalculatorInputs;
  status: string;
  summary: (number | string)[];
  rows: (number | string)[][];
}

// 다른 정답 파일로도 검증할 수 있도록 경로를 환경 변수로 바꿀 수 있다.
const file = process.env.EXCEL_REFERENCE ?? 'src/fixtures/excel-reference.json';
// 기간 상한은 엑셀(60년)과 달리 100년이므로 60년 초과를 막는 엑셀 결과는 비교하지 않는다.
const references = (JSON.parse(readFileSync(file, 'utf8')) as Reference[]).filter(
  ({ name }) => name !== 'over-60-years',
);

const toExcelRow = (r: YearRow) => [
  r.year, r.phase, r.annualReturn, r.contribution, r.investmentGain, r.requiredLivingCost,
  r.netWithdrawal, r.endBalance, r.shortfall, r.yearIndex, r.monthlyReturn, r.monthlyLivingCost,
  r.capitalGainsTax, ...r.monthEndBalances, r.balanceBeforeTax, r.openingCostBasis, r.costRatio,
  r.livingCostSaleGain, r.taxSale, r.totalSale, r.realizedGain, r.livingCostSale,
  r.closingCostBasis, r.shortfall > 0 ? 1 : 0,
];

/** 서로 다른 값의 위치와 내용을 돌려준다. 부동소수점 오차만 허용한다. */
function differences(actual: (number | string)[], expected: (number | string)[], label: string) {
  if (actual.length !== expected.length) return [`${label}: 개수 ${actual.length}/${expected.length}`];
  return expected.flatMap((want, i) => {
    const got = actual[i]!;
    const same =
      typeof want === 'number' && typeof got === 'number'
        ? Math.abs(got - want) <= Math.max(1e-5, Math.abs(want) * 1e-9)
        : got === want;
    return same ? [] : [`${label}[${i}]: 코드 ${got} / 엑셀 ${want}`];
  });
}

describe('엑셀 계산 결과와 일치한다', () => {
  test.each(references)('$name', ({ inputs, status, summary, rows }) => {
    const result = calculate(inputs);
    expect(result.status).toBe(status);
    if (result.status !== '입력 완료') return;

    const s = result.summary;
    const actualSummary = [
      s.totalContribution, s.balanceAfterAccumulation, s.balanceBeforeRetirement,
      s.totalNetWithdrawal, s.finalBalance, s.totalShortfall, s.firstShortfallYear ?? '없음',
      s.totalTax, s.totalSale,
    ];
    expect(result.rows).toHaveLength(rows.length);
    expect([
      ...differences(actualSummary, summary, '요약'),
      ...result.rows.flatMap((row, i) => differences(toExcelRow(row), rows[i]!, `${i + 1}년차`)),
    ]).toEqual([]);
  });
});

test('나이는 시작나이부터 1년에 한 살씩 늘어난다', () => {
  const { rows } = calculate({ ...DEFAULT_INPUTS, startAge: 35 });
  expect(rows[0]?.age).toBe(35);
  expect(rows.at(-1)?.age).toBe(84);
});

test('실질가치는 경과한 햇수만큼 물가상승분을 뺀 금액이다', () => {
  expect(toRealValue(1000, 0.025, 20)).toBeCloseTo(610.271, 3);
  expect(toRealValue(1000, 0, 20)).toBe(1000);
});

test('인플레이션을 바꿔도 명목 계산 결과는 같다', () => {
  expect(calculate({ ...DEFAULT_INPUTS, inflationRate: 0.1 })).toEqual(calculate(DEFAULT_INPUTS));
});

test('기간 합계 100년까지 계산한다', () => {
  const result = calculate({ ...DEFAULT_INPUTS, withdrawalYears: 80 });
  expect(result.status).toBe('입력 완료');
  expect(result.rows).toHaveLength(100);
  expect(result.rows.every((row) => Number.isFinite(row.endBalance))).toBe(true);
});

test.each<[string, Partial<CalculatorInputs>, string]>([
  ['빈 칸', { monthlyContribution: NaN }, '빈 입력칸 확인'],
  ['적립 기간 0년', { accumulationYears: 0 }, '기간 확인'],
  ['100년 초과', { withdrawalYears: 81 }, '기간 확인'],
  ['분할 매수 13개월', { splitBuyMonths: 13 }, '기간 확인'],
  ['소수 기간', { holdingYears: 1.5 }, '기간 확인'],
  ['음수 기간', { holdingYears: -1 }, '기간 확인'],
])('잘못된 입력: %s', (_name, change, status) => {
  expect(checkInputs({ ...DEFAULT_INPUTS, ...change })).toBe(status);
});
