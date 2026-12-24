import { calculate } from './calculator';
import { el } from './dom';
import { toKoreanWon } from './format';
import type { CalculatorInputs } from './inputs';
import { RECORDS_KEY, addRecord, loadRecords, storeRecords, type SavedRecord } from './records';

const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'short', timeStyle: 'short' });
const percent = (value: number) => `${Number((value * 100).toPrecision(12))}%`;

/** 입력 조건을 저장하고 불러오는 줄. setCurrent에 null을 넘기면 저장할 수 없는 상태가 된다. */
export function createRecordPanel(onLoad: (inputs: CalculatorInputs) => void): {
  element: HTMLElement;
  setCurrent: (inputs: CalculatorInputs | null) => void;
} {
  let current: CalculatorInputs | null = null;

  const nameInput = el('input', {
    type: 'text', maxLength: 40, autocomplete: 'off', placeholder: '기록 이름 (비워도 됨)',
  });
  nameInput.setAttribute('aria-label', '기록 이름');
  const saveButton = el('button', { type: 'submit' }, '현재 조건 저장');
  const status = el('span', { className: 'record-status' });
  status.setAttribute('role', 'status');
  const form = el('form', { className: 'record-form' }, nameInput, saveButton, status);

  const heading = el('summary');
  const list = el('ul');
  const details = el('details', { className: 'record-list' }, heading, list);

  const store = (records: SavedRecord[], message: string): boolean => {
    const isStored = storeRecords(records);
    status.textContent = isStored
      ? message
      : '저장하지 못했습니다. 브라우저의 사이트 데이터 저장 설정을 확인하세요.';
    render();
    return isStored;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!current) return;
    // 다른 탭에서 저장한 기록을 덮어쓰지 않도록 항상 다시 읽은 목록에 더한다.
    const records = addRecord(loadRecords(), nameInput.value, current, Date.now());
    if (store(records, `'${records[0]!.name}' 저장함`)) nameInput.value = '';
  });
  window.addEventListener('storage', (event) => {
    if (event.key === RECORDS_KEY || event.key === null) render();
  });

  function createItem(record: SavedRecord): HTMLElement {
    const { inputs } = record;
    const { summary } = calculate(inputs);

    const loadButton = el('button', { type: 'button' }, '불러오기');
    loadButton.setAttribute('aria-label', `${record.name} 불러오기`);
    loadButton.addEventListener('click', () => {
      onLoad(inputs);
      status.textContent = `'${record.name}' 불러옴`;
    });
    const deleteButton = el('button', { type: 'button' }, '삭제');
    deleteButton.setAttribute('aria-label', `${record.name} 삭제`);
    deleteButton.addEventListener('click', () => {
      if (!window.confirm(`'${record.name}' 기록을 삭제할까요? 되돌릴 수 없습니다.`)) return;
      store(loadRecords().filter((item) => item.id !== record.id), `'${record.name}' 삭제함`);
    });

    return el(
      'li',
      {},
      el(
        'div',
        { className: 'record-name' },
        el('strong', {}, record.name),
        el('small', {}, dateFormat.format(record.savedAt)),
      ),
      el(
        'div',
        { className: 'record-conditions' },
        el(
          'span',
          {},
          `적립 ${inputs.accumulationYears}년 ${percent(inputs.accumulationReturn)}, ` +
            `거치 ${inputs.holdingYears}년 ${percent(inputs.holdingReturn)}, ` +
            `인출 ${inputs.withdrawalYears}년 ${percent(inputs.withdrawalReturn)}`,
        ),
        el(
          'span',
          {},
          `목돈 ${toKoreanWon(inputs.initialLumpSum)}, ` +
            `월 적립 ${toKoreanWon(inputs.monthlyContribution)}, ` +
            `월 생활비 ${toKoreanWon(inputs.monthlyLivingCost)}`,
        ),
      ),
      el(
        'div',
        { className: 'record-result' },
        el('strong', {}, summary ? `최종 ${toKoreanWon(summary.finalBalance)}` : '계산할 수 없음'),
        el(
          'small',
          { className: summary?.firstShortfallYear ? 'is-short' : '' },
          summary?.firstShortfallYear
            ? `${summary.firstShortfallYear}년부터 생활비 부족`
            : summary ? '생활비 부족 없음' : '',
        ),
      ),
      el('div', { className: 'record-buttons' }, loadButton, deleteButton),
    );
  }

  function render() {
    const records = loadRecords();
    heading.textContent = `저장한 기록 ${records.length}개`;
    list.replaceChildren(
      ...(records.length
        ? records.map(createItem)
        : [el('li', { className: 'record-empty' }, '현재 조건 저장을 누르면 여기에 쌓입니다.')]),
    );
  }

  render();
  return {
    element: el('section', { className: 'records' }, form, details),
    setCurrent(inputs) {
      current = inputs;
      saveButton.disabled = inputs === null;
    },
  };
}
