import { el } from './dom';

/**
 * ETF 기간별 연복리 수익률(%). 배당 재투자, 달러 기준, 세금 제외.
 * Yahoo Finance 수정주가로 AS_OF에서 각 기간 전 11월 말까지를 계산한 고정값이다. null은 상장 전이라 자료가 없는 기간.
 */
const AS_OF = '2026년 11월 30일';
const PERIODS = [5, 10, 15, 20, 25, 30];
const RETURNS: [ticker: string, returns: (number | null)[]][] = [
  ['SCHD', [10.85, 13.22, 13.4, null, null, null]],
  ['SPY', [11.46, 14.56, 14.49, 10.61, 9.68, 9.71]],
  ['SSO', [13.95, 21.86, 23.52, 14.12, null, null]],
  ['UPRO', [13.91, 26.13, 30.46, null, null, null]],
  ['QQQ', [11.48, 19.61, 18.82, 15.38, 12.67, null]],
  ['QLD', [11.14, 30.32, 31.09, 22.71, null, null]],
  ['TQQQ', [5.32, 35.29, 39.39, null, null, null]],
];

/** ETF 연복리 표를 팝업으로 여는 버튼과 팝업 창 */
export function createEtfReturns(): { button: HTMLElement; dialog: HTMLElement } {
  const title = el('h2', { id: 'etf-title' }, 'ETF 기간별 연복리 수익률');
  const closeButton = el('button', { type: 'button' }, '닫기');
  const table = el(
    'table',
    {},
    el(
      'thead',
      {},
      el(
        'tr',
        {},
        el('th', { scope: 'col' }, '기간'),
        ...RETURNS.map(([ticker]) => el('th', { scope: 'col' }, ticker)),
      ),
    ),
    el(
      'tbody',
      {},
      ...PERIODS.map((years, i) =>
        el(
          'tr',
          { className: 'phase-common' },
          el('th', { scope: 'row' }, `${years}년`),
          ...RETURNS.map(([, returns]) => {
            const value = returns[i] ?? null;
            return el('td', {}, value === null ? '' : `${value.toFixed(2)}%`);
          }),
        ),
      ),
    ),
  );
  const dialog = el(
    'dialog',
    { className: 'etf-dialog' },
    el('div', { className: 'etf-heading' }, title, closeButton),
    el('div', { className: 'table-scroll' }, table),
    el(
      'p',
      {},
      `${AS_OF} 기준, 배당 재투자, 달러 기준, 세금 제외. 빈칸은 상장 전이라 자료가 없는 기간입니다. ` +
        '자료: Yahoo Finance 수정주가로 계산. 과거 수익률이 미래 수익을 보장하지 않습니다.',
    ),
  );
  dialog.setAttribute('aria-labelledby', title.id);
  closeButton.addEventListener('click', () => dialog.close());

  const button = el('button', { type: 'button' }, 'ETF 연복리 보기');
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => dialog.showModal());
  return { button, dialog };
}
