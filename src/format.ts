const integer = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 });

/** 금액을 받은 단위 그대로 정수로 표시한다. */
export function formatAmount(value: number): string {
  return integer.format(Math.round(value) + 0); // + 0: "-0" 방지
}

export function formatPercent(value: number, digits = 2): string {
  return `${(value * 100).toFixed(digits)}%`;
}

/** 계산값은 천원 단위이고, 입력칸과 계산 결과는 만원 단위로 보여준다. */
export const THOUSAND_WON_PER_MAN = 10;

/** 천원 단위 금액이 1억원 이상일 때만 "21억 880만원"처럼 읽어준다. */
export function largeAmountHint(thousandWon: number): string {
  return thousandWon >= 100_000 ? toKoreanWon(thousandWon) : '';
}

/**
 * 천원 단위 금액을 읽기 쉽게 바꾼다. 예: 2505 → 250만 5,000원
 * 1억원 이상이면 만원 단위로 반올림한다. 예: 2108801 → 21억 880만원
 */
export function toKoreanWon(thousandWon: number): string {
  const rounded =
    thousandWon >= 100_000 ? Math.round(thousandWon / 10) * 10 : Math.round(thousandWon);
  const eok = Math.floor(rounded / 100_000);
  const man = Math.floor((rounded % 100_000) / 10);
  const won = (rounded % 10) * 1000;
  const parts = [
    eok ? `${integer.format(eok)}억` : '',
    man ? `${integer.format(man)}만` : '',
    won ? integer.format(won) : '',
  ].filter(Boolean);
  return `${parts.join(' ') || '0'}원`;
}
