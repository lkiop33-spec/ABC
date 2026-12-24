import { el } from './dom';
import { FIELD_GROUPS, parseInput, toInputText, type Field } from './fields';
import { largeAmountHint } from './format';
import { DEFAULT_INPUTS, type CalculatorInputs } from './inputs';

/** 입력칸을 만든다. 값이 바뀔 때마다 onChange를 부르며, 잘못된 칸이 있으면 null을 넘긴다. */
export function createInputForm(onChange: (inputs: CalculatorInputs | null) => void): {
  element: HTMLElement;
  setInputs: (inputs: CalculatorInputs) => void;
} {
  const readers: (() => boolean)[] = [];
  const writers: ((values: CalculatorInputs) => void)[] = [];
  const inputs = { ...DEFAULT_INPUTS };

  const update = () => {
    const allValid = readers.map((read) => read()).every(Boolean);
    onChange(allValid ? { ...inputs } : null);
  };

  const createField = (field: Field) => {
    const noteId = `${field.key}-note`;
    const input = el('input', {
      id: field.key,
      type: 'text',
      inputMode: field.min < 0 ? 'text' : field.kind === 'whole' ? 'numeric' : 'decimal',
      autocomplete: 'off',
      value: toInputText(field, DEFAULT_INPUTS[field.key]),
    });
    input.setAttribute('aria-describedby', noteId);
    const note = el('p', { id: noteId, className: 'field-note' });

    readers.push(() => {
      const { value, error } = parseInput(field, input.value);
      input.setAttribute('aria-invalid', String(error !== null));
      note.classList.toggle('is-error', error !== null);
      note.textContent = error ?? (field.kind === 'amount' ? largeAmountHint(value) : '');
      if (error !== null) return false;
      inputs[field.key] = value;
      return true;
    });
    writers.push((values) => {
      input.value = toInputText(field, values[field.key]);
    });
    input.addEventListener('input', update);
    input.addEventListener('change', () => {
      const { value } = parseInput(field, input.value);
      if (value !== null) input.value = toInputText(field, value);
    });

    return el(
      'div',
      { className: 'field' },
      el('label', { htmlFor: field.key }, field.label),
      el('div', { className: 'field-box' }, input, el('span', {}, field.unit)),
      note,
    );
  };

  const form = el(
    'form',
    { className: 'inputs' },
    ...FIELD_GROUPS.map((group) =>
      el(
        'fieldset',
        { className: `input-group phase-${group.id}` },
        el('legend', {}, group.title),
        el('p', { className: 'group-description' }, group.description),
        el('div', { className: 'input-fields' }, ...group.fields.map(createField)),
      ),
    ),
  );
  form.addEventListener('submit', (event) => event.preventDefault());
  update();
  return {
    element: form,
    setInputs(values) {
      writers.forEach((write) => write(values));
      update();
    },
  };
}
