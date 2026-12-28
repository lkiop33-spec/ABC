/** 계산기 입력값. 금액은 천원, 비율은 소수(0.2 = 20%) 단위. 주석은 엑셀 셀 위치. */
export interface CalculatorInputs {
  initialLumpSum: number; // C6 초기 목돈
  splitBuyMonths: number; // C7 분할 매수 개월
  monthlyContribution: number; // C8 월 추가 적립금
  monthlyLivingCost: number; // C9 은퇴 첫해 월 생활비
  livingCostGrowthRate: number; // C10 생활비 연증가율
  startYear: number; // C11 시작 연도
  capitalGainsTaxRate: number; // C13 양도세율(지방세 포함)
  accumulationYears: number; // F6 적립 기간(년)
  holdingYears: number; // F7 거치 기간(년)
  withdrawalYears: number; // F8 인출 기간(년)
  accumulationReturn: number; // F9 적립기 연수익률
  holdingReturn: number; // F10 거치기 연수익률
  withdrawalReturn: number; // F11 인출기 연수익률
  annualDeduction: number; // F13 연 기본공제
  startAge: number; // L6 시작나이
  inflationRate: number; // 연 물가상승률 (엑셀에 없음. 실질가치 환산에만 쓴다)
}

/** 엑셀에 저장되어 있던 입력값 (monthlyLivingCost와 inflationRate는 따로 정한 값) */
export const DEFAULT_INPUTS: CalculatorInputs = {
  initialLumpSum: 30000,
  splitBuyMonths: 10,
  monthlyContribution: 500,
  monthlyLivingCost: 5000,
  livingCostGrowthRate: 0.02,
  startYear: 2027,
  capitalGainsTaxRate: 0.22,
  accumulationYears: 10,
  holdingYears: 10,
  withdrawalYears: 30,
  accumulationReturn: 0.2,
  holdingReturn: 0.2,
  withdrawalReturn: 0.1,
  annualDeduction: 2500,
  startAge: 35,
  inflationRate: 0.02,
};

/** 전체 기간(년). 엑셀 F12 */
export function totalYears(inputs: CalculatorInputs): number {
  return inputs.accumulationYears + inputs.holdingYears + inputs.withdrawalYears;
}
