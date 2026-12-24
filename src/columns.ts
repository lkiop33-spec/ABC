import type { YearRow } from './calculator';
import { formatAmount, formatPercent } from './format';

export interface Column {
  id: string;
  label: string;
  isText?: boolean;
  cell: (row: YearRow) => string;
}

export interface ColumnGroup {
  title: string;
  columns: Column[];
}

type AmountKey = {
  [K in keyof YearRow]: YearRow[K] extends number ? K : never;
}[keyof YearRow];

const amount = (key: AmountKey, label: string): Column => ({
  id: key, label, cell: (row) => formatAmount(row[key]),
});

/** 항상 표시하며 가로로 스크롤해도 고정되는 열 */
export const YEAR_COLUMN: Column = { id: 'year', label: '연도', cell: (row) => String(row.year) };

/** 선택할 수 있는 열. 표에는 이 순서대로 나온다. */
export const COLUMN_GROUPS: ColumnGroup[] = [
  {
    title: '투자 내역',
    columns: [
      { id: 'yearIndex', label: '연차', cell: (row) => String(row.yearIndex) },
      { id: 'age', label: '나이', cell: (row) => String(row.age) },
      { id: 'phase', label: '단계', isText: true, cell: (row) => row.phase },
      { id: 'annualReturn', label: '연수익률', cell: (row) => formatPercent(row.annualReturn) },
      amount('contribution', '연간 매수액'),
      amount('investmentGain', '투자손익'),
      amount('requiredLivingCost', '필요 생활비'),
      amount('netWithdrawal', '세후 인출액'),
      amount('endBalance', '연말 잔액'),
      amount('shortfall', '부족액'),
      { id: 'isShort', label: '부족 여부', isText: true, cell: (row) => (row.shortfall > 0 ? '부족' : '') },
    ],
  },
  {
    title: '월별 기준과 세금',
    columns: [
      { id: 'monthlyReturn', label: '월수익률', cell: (row) => formatPercent(row.monthlyReturn, 3) },
      amount('monthlyLivingCost', '월 생활비'),
      amount('capitalGainsTax', '양도세'),
    ],
  },
  {
    title: '월말 잔액',
    columns: Array.from({ length: 12 }, (_, month) => ({
      id: `month${month + 1}`,
      label: `${month + 1}월 말`,
      cell: (row: YearRow) => formatAmount(row.monthEndBalances[month]!),
    })),
  },
  {
    title: '매도액과 양도세 산출',
    columns: [
      amount('balanceBeforeTax', '세금 확보 전 잔액'),
      amount('openingCostBasis', '기초 취득원가'),
      { id: 'costRatio', label: '연말 원가 비율', cell: (row) => formatPercent(row.costRatio) },
      amount('livingCostSaleGain', '생활비 매도차익'),
      amount('taxSale', '세금용 매도액'),
      amount('totalSale', '총매도액'),
      amount('realizedGain', '연간 실현손익'),
      amount('livingCostSale', '생활비용 매도액'),
      amount('closingCostBasis', '기말 취득원가'),
    ],
  },
];

export const ALL_COLUMNS: Column[] = COLUMN_GROUPS.flatMap((group) => group.columns);

export const DEFAULT_COLUMN_IDS: readonly string[] = [
  'age', 'phase', 'contribution', 'investmentGain', 'requiredLivingCost',
  'netWithdrawal', 'endBalance', 'shortfall', 'capitalGainsTax',
];

const STORAGE_KEY = 'abc-calculator.columns';

/** 이 브라우저에 저장된 열 선택을 읽는다. 없거나 읽을 수 없으면 기본 열을 쓴다. */
export function loadColumnIds(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (Array.isArray(saved)) {
      return new Set(ALL_COLUMNS.map((column) => column.id).filter((id) => saved.includes(id)));
    }
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 기본 열을 쓴다.
  }
  return new Set(DEFAULT_COLUMN_IDS);
}

export function saveColumnIds(ids: Set<string>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // 저장하지 못해도 현재 화면의 선택은 유지된다.
  }
}
