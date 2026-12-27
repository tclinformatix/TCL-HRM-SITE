/** Salaries are paid from Payroll Disbursement, and only once a run is approved. */
export const canDisburse = (run, mayPay) => Boolean(mayPay && run?.status === 'APPROVED');

export const disburseLink = (run) =>
  `/payroll/payroll-disbursement/${run.id}?company_id=${run.company_id}`;
