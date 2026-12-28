import { toRealValue, type Phase, type Summary, type YearRow } from './calculator';
import { el } from './dom';
import { THOUSAND_WON_PER_MAN, formatAmount, largeAmountHint, toKoreanWon } from './format';

export const PHASE_CLASS: Record<Phase, string> = {
  적립: 'phase-accumulation',
  거치: 'phase-holding',
  인출: 'phase-withdrawal',
};

const PHASE_LETTER: Record<Phase, string> = { 적립: 'A', 거치: 'B', 인출: 'C' };

/** 기간 길이에 비례하는 단계별 띠. 기간 말 잔액은 명목가치와 실질가치를 함께 보여준다. */
export function createTimeline(rows: YearRow[], inflationRate: number): HTMLElement {
  const segments = (Object.keys(PHASE_CLASS) as Phase[]).flatMap((phase) => {
    const years = rows.filter((row) => row.phase === phase);
    const first = years[0];
    const last = years.at(-1);
    if (!first || !last) return [];

    const realBalance = toRealValue(last.endBalance, inflationRate, last.yearIndex);
    const segment = el(
      'li',
      { className: `segment ${PHASE_CLASS[phase]}` },
      el('strong', {}, `${PHASE_LETTER[phase]} ${phase} ${years.length}년`),
      el('span', {}, `${first.year}~${last.year}년`),
      el('span', {}, `${first.age}~${last.age}세`),
      el('span', { className: 'segment-balance' }, `기간 말 ${toKoreanWon(last.endBalance)}`),
      el('span', { className: 'segment-balance' }, `실질가치 ${toKoreanWon(realBalance)}`),
    );
    segment.style.flexGrow = String(years.length);
    return [segment];
  });
  return el('ol', { className: 'timeline' }, ...segments);
}

export function createSummary(summary: Summary): HTMLElement {
  const isShort = summary.firstShortfallYear !== null;
  const item = (label: string, value: number, isAlert = false) =>
    el(
      'div',
      { className: isAlert ? 'is-alert' : '' },
      el('dt', {}, label),
      el(
        'dd',
        {},
        formatAmount(value / THOUSAND_WON_PER_MAN),
        el('small', {}, largeAmountHint(value)),
      ),
    );

  return el(
    'dl',
    { className: 'summary' },
    item('총 납입원금', summary.totalContribution),
    item('적립 종료 잔액', summary.balanceAfterAccumulation),
    item('은퇴 직전 잔액', summary.balanceBeforeRetirement),
    item('세후 누적 인출액', summary.totalNetWithdrawal),
    item('최종 잔액(세전)', summary.finalBalance),
    item('누적 매도액', summary.totalSale),
    item('누적 양도세', summary.totalTax),
    item('누적 생활비 부족액', summary.totalShortfall, isShort),
    el(
      'div',
      { className: isShort ? 'is-alert' : '' },
      el('dt', {}, '첫 부족 연도'),
      el('dd', {}, isShort ? `${summary.firstShortfallYear}년` : '없음'),
    ),
  );
}
