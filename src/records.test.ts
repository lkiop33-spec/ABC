import { expect, test } from 'vitest';
import { DEFAULT_INPUTS } from './inputs';
import { addRecord, parseRecords } from './records';

test('저장했다가 다시 읽어도 입력 조건이 같다', () => {
  const inputs = { ...DEFAULT_INPUTS, accumulationReturn: 0.07 };
  const [record] = parseRecords(JSON.stringify(addRecord([], ' 안정형 ', inputs, 1000)));
  expect(record).toMatchObject({ name: '안정형', savedAt: 1000, inputs });
});

test('이름을 비우면 겹치지 않는 번호를 붙이고 최근 기록을 앞에 둔다', () => {
  let records = addRecord([], '', DEFAULT_INPUTS, 1);
  records = addRecord(records, '', DEFAULT_INPUTS, 2);
  records = records.filter((record) => record.name !== '기록 1');
  records = addRecord(records, '', DEFAULT_INPUTS, 3);
  expect(records.map((record) => record.name)).toEqual(['기록 3', '기록 2']);
});

test('손상된 데이터는 건너뛰고 정상 기록만 읽는다', () => {
  const [good] = addRecord([], '정상', DEFAULT_INPUTS, 1);
  const broken = { ...good, inputs: { ...DEFAULT_INPUTS, startYear: null } };
  expect(parseRecords(JSON.stringify([broken, null, good]))).toEqual([good]);
  expect(parseRecords('{잘못된 글자')).toEqual([]);
  expect(parseRecords(null)).toEqual([]);
});

test('인플레이션 항목이 없는 예전 기록은 기본값을 채워 읽는다', () => {
  const [record] = addRecord([], '예전', DEFAULT_INPUTS, 1);
  const { inflationRate: _inflationRate, ...oldInputs } = DEFAULT_INPUTS;
  expect(parseRecords(JSON.stringify([{ ...record, inputs: oldInputs }]))).toEqual([record]);
});
