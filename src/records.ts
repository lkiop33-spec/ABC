import { DEFAULT_INPUTS, type CalculatorInputs } from './inputs';

/** 이름을 붙여 저장한 입력 조건. 결과는 저장하지 않고 불러올 때 다시 계산한다. */
export interface SavedRecord {
  id: string;
  name: string;
  savedAt: number; // 저장 시각(ms)
  inputs: CalculatorInputs;
}

export const RECORDS_KEY = 'abc-calculator.records';

const INPUT_KEYS = Object.keys(DEFAULT_INPUTS) as (keyof CalculatorInputs)[];
/** 나중에 추가되어 예전 기록에는 없을 수 있는 항목 */
const isOptional = (key: keyof CalculatorInputs) => key === 'inflationRate';

function isRecord(value: unknown): value is SavedRecord {
  if (typeof value !== 'object' || value === null) return false;
  const { id, name, savedAt, inputs } = value as Partial<SavedRecord>;
  return (
    typeof id === 'string' &&
    typeof name === 'string' &&
    Number.isFinite(savedAt) &&
    typeof inputs === 'object' &&
    inputs !== null &&
    INPUT_KEYS.every(
      (key) => Number.isFinite(inputs[key]) || (isOptional(key) && inputs[key] === undefined),
    )
  );
}

/** 인플레이션 항목이 생기기 전에 저장한 기록에는 기본값을 채운다. */
function fillInflationRate(record: SavedRecord): SavedRecord {
  const { inflationRate = DEFAULT_INPUTS.inflationRate } = record.inputs;
  return { ...record, inputs: { ...record.inputs, inflationRate } };
}

/** 저장된 글자를 기록 목록으로 바꾼다. 형식이 맞지 않는 항목은 건너뛴다. */
export function parseRecords(text: string | null): SavedRecord[] {
  try {
    const saved: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(saved) ? saved.filter(isRecord).map(fillInflationRate) : [];
  } catch {
    return [];
  }
}

/** 새 기록을 맨 앞에 넣는다. 이름이 비어 있으면 "기록 N"을 붙인다. */
export function addRecord(
  records: SavedRecord[],
  name: string,
  inputs: CalculatorInputs,
  savedAt: number,
): SavedRecord[] {
  const numbers = records.map((record) => Number(/^기록 (\d+)$/.exec(record.name)?.[1] ?? 0));
  const record: SavedRecord = {
    id: `${savedAt}-${Math.random().toString(36).slice(2)}`,
    name: name.trim() || `기록 ${Math.max(0, ...numbers) + 1}`,
    savedAt,
    inputs: { ...inputs },
  };
  return [record, ...records];
}

export function loadRecords(): SavedRecord[] {
  try {
    return parseRecords(localStorage.getItem(RECORDS_KEY));
  } catch {
    return [];
  }
}

/** 저장에 성공했는지 돌려준다. */
export function storeRecords(records: SavedRecord[]): boolean {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}
