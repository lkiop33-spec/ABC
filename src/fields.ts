import { MAX_YEARS } from './calculator';
import { THOUSAND_WON_PER_MAN } from './format';
import type { CalculatorInputs } from './inputs';

type Kind = 'amount' | 'percent' | 'whole';

export interface Field {
  key: keyof CalculatorInputs;
  label: string;
  kind: Kind;
  unit: string;
  /** 허용 범위. 화면에 입력하는 단위 기준이며 기간 상한 외에는 엑셀의 셀 입력 규칙과 같다. */
  min: number;
  max: number;
}

export interface FieldGroup {
  id: string;
  title: string;
  description: string;
  fields: Field[];
}

const amount = (key: Field['key'], label: string): Field => ({
  key, label, kind: 'amount', unit: '만원', min: 0, max: 1_000_000_000,
});
const percent = (key: Field['key'], label: string, min: number, max: number): Field => ({
  key, label, kind: 'percent', unit: '%', min, max,
});
const whole = (key: Field['key'], label: string, unit: string, min: number, max: number): Field => ({
  key, label, kind: 'whole', unit, min, max,
});

export const FIELD_GROUPS: FieldGroup[] = [
  {
    id: 'accumulation',
    title: 'A 적립',
    description: '목돈과 매달 적립금으로 자산을 모으는 기간',
    fields: [
      whole('accumulationYears', '적립 기간', '년', 1, MAX_YEARS),
      percent('accumulationReturn', '적립기 연수익률', -99, 200),
      amount('monthlyContribution', '월 추가 적립금'),
      amount('initialLumpSum', '초기 목돈'),
      whole('splitBuyMonths', '분할 매수 개월', '개월', 1, 12),
    ],
  },
  {
    id: 'holding',
    title: 'B 거치',
    description: '추가 납입과 인출 없이 자산을 굴리는 기간',
    fields: [
      whole('holdingYears', '거치 기간', '년', 0, MAX_YEARS),
      percent('holdingReturn', '거치기 연수익률', -99, 200),
    ],
  },
  {
    id: 'withdrawal',
    title: 'C 은퇴(인출)',
    description: '은퇴 후 자산을 팔아 생활비로 쓰는 기간',
    fields: [
      whole('withdrawalYears', '인출 기간', '년', 0, MAX_YEARS),
      percent('withdrawalReturn', '인출기 연수익률', -99, 200),
      amount('monthlyLivingCost', '은퇴 첫해 월 생활비'),
      percent('livingCostGrowthRate', '생활비 연증가율', -99, 100),
    ],
  },
  {
    id: 'common',
    title: '시작 시점, 물가, 세금',
    description: '계산을 시작하는 때와 실질가치·양도세 기준',
    fields: [
      whole('startYear', '시작 연도', '년', 1900, 9900),
      whole('startAge', '시작 나이', '세', 0, 120),
      percent('inflationRate', '인플레이션(연 물가상승률)', 0, 100),
      percent('capitalGainsTaxRate', '양도세율(지방세 포함)', 0, 99),
      amount('annualDeduction', '연 기본공제'),
    ],
  },
];

const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 10 });

/** 계산용 값을 입력칸에 표시할 글자로 바꾼다. */
export function toInputText(field: Field, value: number): string {
  if (field.kind === 'percent') return String(Number((value * 100).toPrecision(12)));
  return field.kind === 'amount' ? number.format(value / THOUSAND_WON_PER_MAN) : String(value);
}

export type Parsed = { value: number; error: null } | { value: null; error: string };

/** 입력칸의 글자를 검사하고 계산용 값으로 바꾼다. */
export function parseInput(field: Field, text: string): Parsed {
  const cleaned = text.replace(/[,\s]/g, '');
  if (cleaned === '') return { value: null, error: '값을 입력하세요.' };
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return { value: null, error: '숫자만 입력하세요.' };

  const value = Number(cleaned);
  if (field.kind === 'whole' && !Number.isInteger(value)) {
    return { value: null, error: '소수점 없이 입력하세요.' };
  }
  if (value < field.min || value > field.max) {
    const range = [field.min, field.max].map((n) =>
      field.key === 'startYear' ? String(n) : number.format(n),
    );
    return { value: null, error: `${range[0]}~${range[1]}${field.unit} 사이로 입력하세요.` };
  }
  if (field.kind === 'percent') return { value: value / 100, error: null };
  if (field.kind === 'amount') {
    // toPrecision: 소수 입력에서 생기는 부동소수점 오차를 없앤다.
    return { value: Number((value * THOUSAND_WON_PER_MAN).toPrecision(15)), error: null };
  }
  return { value, error: null };
}
