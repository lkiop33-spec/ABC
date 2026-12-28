import '@fontsource/ibm-plex-sans-kr/400.css';
import '@fontsource/ibm-plex-sans-kr/600.css';
import './style.css';
import { MAX_YEARS, calculate } from './calculator';
import { el } from './dom';
import { createEtfReturns } from './etf-returns';
import { createInputForm } from './input-form';
import { totalYears, type CalculatorInputs } from './inputs';
import { createRecordPanel } from './record-panel';
import { createTimeline } from './results';
import { createYearTable } from './year-table';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('#app 요소를 찾을 수 없습니다.');

const notice = el('p', { className: 'notice', hidden: true });
notice.setAttribute('role', 'alert');
const overview = el('div');
const yearTable = createYearTable();
const records = createRecordPanel((inputs) => inputForm.setInputs(inputs));
const results = el(
  'div',
  {},
  el('section', {}, el('h2', {}, '계산 결과', el('small', {}, '만원 단위')), overview),
  el('section', {}, el('h2', {}, '연도별 투자 내역', el('small', {}, '천원 단위')), yearTable.element),
);

function showNotice(message: string) {
  notice.textContent = message;
  notice.hidden = false;
  results.hidden = true;
}

function update(inputs: CalculatorInputs | null) {
  records.setCurrent(null);
  if (!inputs) return showNotice('빨간색으로 표시된 입력칸을 고치면 결과가 나옵니다.');

  const result = calculate(inputs);
  if (result.status !== '입력 완료') {
    return showNotice(
      `적립, 거치, 인출 기간의 합을 ${MAX_YEARS}년 이하로 줄이세요. 지금은 ${totalYears(inputs)}년입니다.`,
    );
  }
  records.setCurrent(inputs);
  notice.hidden = true;
  results.hidden = false;
  overview.replaceChildren(
    createTimeline(result.rows, result.summary.totalContribution, inputs.inflationRate),
  );
  yearTable.setRows(result.rows);
}

const inputForm = createInputForm(update);
const etfReturns = createEtfReturns();

app.append(
  el(
    'header',
    {},
    el('h1', {}, 'ABC 투자전략 계산기'),
    el('p', {}, '미국 지수 ETF, 적립식 매수, 은퇴 전 매도 금지'),
    etfReturns.button,
  ),
  inputForm.element,
  records.element,
  notice,
  results,
  etfReturns.dialog,
);
