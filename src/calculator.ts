import { totalYears, type CalculatorInputs } from './inputs';

/** 엑셀 "투자계산기" 시트의 계산식을 옮긴 모듈. 주석의 알파벳은 엑셀 열 이름이다. */

/** 적립, 거치, 인출 기간 합계의 상한. 엑셀은 60년이지만 100세 이상 장수를 고려해 늘렸다. */
export const MAX_YEARS = 100;

/** 엑셀 B14의 입력 상태 */
export type InputStatus = '입력 완료' | '빈 입력칸 확인' | '기간 확인';
export type Phase = '적립' | '거치' | '인출';

export interface YearRow {
  age: number; // A 나이 (엑셀과 달리 시작나이에 연동)
  year: number; // B 연도
  phase: Phase; // C 단계
  annualReturn: number; // D 연수익률
  contribution: number; // E 연간 매수액
  investmentGain: number; // F 투자손익
  requiredLivingCost: number; // G 필요 생활비
  netWithdrawal: number; // H 세후 인출액
  endBalance: number; // I 연말 잔액
  shortfall: number; // J 부족액
  yearIndex: number; // K 연차
  monthlyReturn: number; // L 월수익률
  monthlyLivingCost: number; // M 월 생활비
  capitalGainsTax: number; // N 양도세
  /** O~Z 월말 잔액. 12월은 세금용 매도 후 금액 */
  monthEndBalances: number[];
  balanceBeforeTax: number; // AA 세금 확보 전 잔액
  openingCostBasis: number; // AB 기초 취득원가
  costRatio: number; // AC 연말 원가 비율
  livingCostSaleGain: number; // AD 생활비 매도차익
  taxSale: number; // AE 세금용 매도액
  totalSale: number; // AF 총매도액
  realizedGain: number; // AG 연간 실현손익
  livingCostSale: number; // AH 생활비용 매도액
  closingCostBasis: number; // AI 기말 취득원가
}

export interface Summary {
  totalContribution: number; // I6 총 납입원금
  balanceAfterAccumulation: number; // I7 적립 종료 잔액
  balanceBeforeRetirement: number; // I8 은퇴 직전 잔액
  totalNetWithdrawal: number; // I9 세후 누적 인출액
  finalBalance: number; // I10 최종 잔액
  totalShortfall: number; // I11 누적 생활비 부족액
  firstShortfallYear: number | null; // I12 첫 부족 연도 (없으면 null)
  totalTax: number; // I13 누적 양도세
  totalSale: number; // I14 누적 매도액
}

export type CalculationResult =
  | { status: '입력 완료'; summary: Summary; rows: YearRow[] }
  | { status: Exclude<InputStatus, '입력 완료'>; summary: null; rows: [] };

/** 엑셀 B14. 빈 칸은 NaN으로 전달한다. 시작나이는 엑셀처럼 검사 대상이 아니다. */
export function checkInputs(inputs: CalculatorInputs): InputStatus {
  const { startAge: _startAge, ...required } = inputs;
  if (!Object.values(required).every(Number.isFinite)) return '빈 입력칸 확인';

  const { accumulationYears, holdingYears, withdrawalYears, splitBuyMonths } = inputs;
  // 엑셀은 셀 입력 규칙으로 정수와 0 이상만 받으므로 여기서 함께 검사한다.
  const wholeNumbers = [accumulationYears, holdingYears, withdrawalYears, splitBuyMonths];
  if (
    !wholeNumbers.every(Number.isInteger) ||
    accumulationYears < 1 ||
    holdingYears < 0 ||
    withdrawalYears < 0 ||
    totalYears(inputs) > MAX_YEARS ||
    splitBuyMonths < 1 ||
    splitBuyMonths > 12
  ) {
    return '기간 확인';
  }
  return '입력 완료';
}

export function calculate(inputs: CalculatorInputs): CalculationResult {
  const status = checkInputs(inputs);
  if (status !== '입력 완료') return { status, summary: null, rows: [] };

  const rows: YearRow[] = [];
  let balance = 0;
  let costBasis = 0;
  for (let yearIndex = 1; yearIndex <= totalYears(inputs); yearIndex++) {
    const row = calculateYear(inputs, yearIndex, balance, costBasis);
    rows.push(row);
    balance = row.endBalance;
    costBasis = row.closingCostBasis;
  }
  return { status, summary: summarize(inputs, rows), rows };
}

/** 여러 해 뒤의 금액(명목가치)을 계산 시작 시점의 구매력(실질가치)으로 환산한다. */
export function toRealValue(nominal: number, inflationRate: number, years: number): number {
  return nominal / (1 + inflationRate) ** years;
}

function calculateYear(
  inputs: CalculatorInputs,
  yearIndex: number,
  openingBalance: number,
  openingCostBasis: number,
): YearRow {
  const { capitalGainsTaxRate: taxRate, annualDeduction } = inputs;
  const phase = phaseOf(inputs, yearIndex);
  const isWithdrawal = phase === '인출';
  const annualReturn = {
    적립: inputs.accumulationReturn,
    거치: inputs.holdingReturn,
    인출: inputs.withdrawalReturn,
  }[phase];
  const monthlyReturn = (1 + annualReturn) ** (1 / 12) - 1;

  const monthlyContribution = phase === '적립' ? inputs.monthlyContribution : 0;
  const monthlyLumpSum = inputs.initialLumpSum / inputs.splitBuyMonths; // C12
  const contribution =
    (yearIndex === 1 ? inputs.initialLumpSum : 0) + 12 * monthlyContribution;

  const retirementYear = yearIndex - inputs.accumulationYears - inputs.holdingYears;
  const monthlyLivingCost = isWithdrawal
    ? inputs.monthlyLivingCost * (1 + inputs.livingCostGrowthRate) ** (retirementYear - 1)
    : 0;
  const requiredLivingCost = monthlyLivingCost * 12;

  // 매월: 수익 반영 → 월말 매수 → 생활비 인출. 잔액은 0 아래로 내려가지 않는다.
  const monthEndBalances: number[] = [];
  let balance = openingBalance;
  let investedBalanceSum = 0;
  for (let month = 1; month <= 12; month++) {
    investedBalanceSum += balance;
    const lumpSum = yearIndex === 1 && month <= inputs.splitBuyMonths ? monthlyLumpSum : 0;
    balance = Math.max(
      0,
      balance * (1 + monthlyReturn) + monthlyContribution + lumpSum - monthlyLivingCost,
    );
    monthEndBalances.push(balance);
  }
  const investmentGain = investedBalanceSum * monthlyReturn;
  const balanceBeforeTax = balance;

  const costRatio =
    isWithdrawal && openingBalance > 0
      ? openingCostBasis / (openingBalance * (1 + annualReturn))
      : 0;

  let livingCostSale = 0;
  if (isWithdrawal) {
    livingCostSale =
      balanceBeforeTax > 0
        ? requiredLivingCost
        : Math.min(requiredLivingCost, Math.max(0, openingBalance + investmentGain));
  }
  const livingCostSaleGain = isWithdrawal
    ? livingCostSale - openingCostBasis + balanceBeforeTax * costRatio
    : 0;

  // 세금을 내기 위한 매도에도 양도세가 붙으므로 그만큼 늘려 매도한다.
  const taxSale = Math.min(
    balanceBeforeTax,
    (Math.max(0, livingCostSaleGain - annualDeduction) * taxRate) /
      (1 - taxRate * (1 - costRatio)),
  );
  const totalSale = livingCostSale + taxSale;
  const realizedGain = livingCostSaleGain + taxSale * (1 - costRatio);
  const capitalGainsTax = Math.max(0, realizedGain - annualDeduction) * taxRate;

  const endBalance = Math.max(0, balanceBeforeTax - taxSale);
  monthEndBalances[11] = endBalance;
  const netWithdrawal = Math.max(0, Math.min(requiredLivingCost, totalSale - capitalGainsTax));

  return {
    age: inputs.startAge + yearIndex - 1,
    year: inputs.startYear + yearIndex - 1,
    phase,
    annualReturn,
    contribution,
    investmentGain,
    requiredLivingCost,
    netWithdrawal,
    endBalance,
    shortfall: roundTo6(requiredLivingCost - netWithdrawal),
    yearIndex,
    monthlyReturn,
    monthlyLivingCost,
    capitalGainsTax,
    monthEndBalances,
    balanceBeforeTax,
    openingCostBasis,
    costRatio,
    livingCostSaleGain,
    taxSale,
    totalSale,
    realizedGain,
    livingCostSale,
    closingCostBasis: isWithdrawal ? endBalance * costRatio : openingCostBasis + contribution,
  };
}

function phaseOf(inputs: CalculatorInputs, yearIndex: number): Phase {
  if (yearIndex <= inputs.accumulationYears) return '적립';
  if (yearIndex <= inputs.accumulationYears + inputs.holdingYears) return '거치';
  return '인출';
}

function summarize(inputs: CalculatorInputs, rows: YearRow[]): Summary {
  const sum = (pick: (row: YearRow) => number) =>
    rows.reduce((total, row) => total + pick(row), 0);
  const balanceAt = (yearIndex: number) => rows[yearIndex - 1]!.endBalance;

  return {
    totalContribution: sum((row) => row.contribution),
    balanceAfterAccumulation: balanceAt(inputs.accumulationYears),
    balanceBeforeRetirement: balanceAt(inputs.accumulationYears + inputs.holdingYears),
    totalNetWithdrawal: sum((row) => row.netWithdrawal),
    finalBalance: balanceAt(rows.length),
    totalShortfall: sum((row) => row.shortfall),
    firstShortfallYear: rows.find((row) => row.shortfall > 0)?.year ?? null,
    totalTax: sum((row) => row.capitalGainsTax),
    totalSale: sum((row) => row.totalSale),
  };
}

function roundTo6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
