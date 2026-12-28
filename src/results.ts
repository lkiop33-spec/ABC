import { toRealValue, type Phase, type YearRow } from './calculator';
import { el } from './dom';
import { toKoreanWon } from './format';

export const PHASE_CLASS: Record<Phase, string> = {
  적립: 'phase-accumulation',
  거치: 'phase-holding',
  인출: 'phase-withdrawal',
};

const PHASE_TITLE: Record<Phase, string> = { 적립: 'A 적립', 거치: 'B 거치', 인출: 'C 은퇴(인출)' };

/** 총 납입원금과 기간 길이에 비례하는 단계별 띠. 기간 말 잔액은 명목가치와 실질가치를 함께 보여준다. */
export function createTimeline(
  rows: YearRow[],
  totalContribution: number,
  inflationRate: number,
): HTMLElement {
  const contribution = el(
    'li',
    { className: 'segment phase-common' },
    el('strong', {}, '총 납입원금'),
    el('span', { className: 'segment-balance' }, toKoreanWon(totalContribution)),
  );
  const segments = (Object.keys(PHASE_CLASS) as Phase[]).flatMap((phase) => {
    const years = rows.filter((row) => row.phase === phase);
    const first = years[0];
    const last = years.at(-1);
    if (!first || !last) return [];

    const realBalance = toRealValue(last.endBalance, inflationRate, last.yearIndex);
    const segment = el(
      'li',
      { className: `segment ${PHASE_CLASS[phase]}` },
      el('strong', {}, `${PHASE_TITLE[phase]} ${years.length}년`),
      el('span', {}, `${first.year}~${last.year}년`),
      el('span', {}, `${first.age}~${last.age}세`),
      el('span', { className: 'segment-balance' }, `기간 말 ${toKoreanWon(last.endBalance)}`),
      el('span', { className: 'segment-balance' }, `실질가치 ${toKoreanWon(realBalance)}`),
    );
    segment.style.flexGrow = String(years.length);
    return [segment];
  });
  return el('ol', { className: 'timeline' }, contribution, ...segments);
}
