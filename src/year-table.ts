import type { YearRow } from './calculator';
import {
  ALL_COLUMNS, COLUMN_GROUPS, DEFAULT_COLUMN_IDS, YEAR_COLUMN, loadColumnIds, saveColumnIds,
  type Column,
} from './columns';
import { el } from './dom';
import { PHASE_CLASS } from './results';

/** 열 선택 체크박스와 연도별 표 */
export function createYearTable(): { element: HTMLElement; setRows: (rows: YearRow[]) => void } {
  let rows: YearRow[] = [];
  let selected = loadColumnIds();

  const count = el('span', { className: 'column-count' });
  const table = el('table');
  const scroller = el('div', { className: 'table-scroll', tabIndex: 0 }, table);
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', '연도별 투자 내역 표');
  const refreshers: (() => void)[] = [];

  // 가로 스크롤 영역 안에서는 CSS sticky가 페이지 스크롤을 따라가지 못하므로 머리글을 직접 옮긴다.
  const keepHeaderVisible = () => {
    const header = table.tHead;
    if (!header) return;
    const { top, height } = table.getBoundingClientRect();
    const shift = Math.min(Math.max(0, -top), Math.max(0, height - header.offsetHeight));
    scroller.style.setProperty('--head-shift', `${shift}px`);
  };
  window.addEventListener('scroll', keepHeaderVisible, { passive: true });
  window.addEventListener('resize', keepHeaderVisible);

  const select = (ids: Iterable<string>) => {
    selected = new Set(ids);
    saveColumnIds(selected);
    render();
  };
  const toggle = (ids: string[], isOn: boolean) => {
    const next = new Set(selected);
    ids.forEach((id) => (isOn ? next.add(id) : next.delete(id)));
    select(next);
  };

  const createCheckbox = (label: string, ids: string[]) => {
    const box = el('input', { type: 'checkbox' });
    box.addEventListener('change', () => toggle(ids, box.checked));
    refreshers.push(() => {
      const on = ids.filter((id) => selected.has(id)).length;
      box.checked = on === ids.length;
      box.indeterminate = on > 0 && on < ids.length;
    });
    return el('label', { className: 'check' }, box, label);
  };

  const createButton = (label: string, ids: () => Iterable<string>) => {
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', () => select(ids()));
    return button;
  };

  const picker = el(
    'details',
    { className: 'column-picker' },
    el('summary', {}, '표시할 열 선택', count),
    el(
      'div',
      { className: 'column-actions' },
      createButton('모두 선택', () => ALL_COLUMNS.map((column) => column.id)),
      createButton('모두 해제', () => []),
      createButton('기본 열로 되돌리기', () => DEFAULT_COLUMN_IDS),
    ),
    ...COLUMN_GROUPS.map((group) => {
      const items = el(
        'div',
        { className: 'column-items' },
        ...group.columns.map((column) => createCheckbox(column.label, [column.id])),
      );
      items.setAttribute('role', 'group');
      items.setAttribute('aria-label', group.title);
      return el(
        'div',
        { className: 'column-group' },
        createCheckbox(`${group.title} 전체`, group.columns.map((column) => column.id)),
        items,
      );
    }),
  );

  function render() {
    refreshers.forEach((refresh) => refresh());
    count.textContent = `${ALL_COLUMNS.length}개 중 ${selected.size}개 표시`;

    const columns = ALL_COLUMNS.filter((column) => selected.has(column.id));
    const headerCell = (column: Column) =>
      el('th', { scope: 'col', className: column.isText ? 'is-text' : '' }, column.label);
    table.replaceChildren(
      el('thead', {}, el('tr', {}, headerCell(YEAR_COLUMN), ...columns.map(headerCell))),
      el(
        'tbody',
        {},
        ...rows.map((row) =>
          el(
            'tr',
            { className: `${PHASE_CLASS[row.phase]}${row.shortfall > 0 ? ' is-short' : ''}` },
            el('th', { scope: 'row' }, YEAR_COLUMN.cell(row)),
            ...columns.map((column) =>
              el('td', { className: column.isText ? 'is-text' : '' }, column.cell(row)),
            ),
          ),
        ),
      ),
    );
    keepHeaderVisible();
  }

  return {
    element: el('div', {}, picker, scroller),
    setRows(next) {
      rows = next;
      render();
    },
  };
}
