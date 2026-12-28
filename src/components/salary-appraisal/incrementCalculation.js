export const MAX_INCREMENT_PERCENTAGE = 500;

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Work out the increment from the final salary the user enters.
 *
 * The API saves that salary exactly; the percentage (2 decimals) is only derived from it.
 */
export function calculateIncrement(currentSalary, finalSalaryInput) {
  const baseSalary = Number(currentSalary) || 0;
  const isBlank =
    finalSalaryInput === '' || finalSalaryInput === null || finalSalaryInput === undefined;
  const finalSalary = isBlank ? NaN : Number(finalSalaryInput);
  const result = {
    baseSalary,
    finalSalary: null,
    incrementAmount: 0,
    percent: 0,
    isValid: false,
    error: '',
  };

  if (isBlank) return result;
  if (!Number.isFinite(finalSalary)) return { ...result, error: 'Enter a valid final salary.' };
  if (baseSalary <= 0) {
    return { ...result, error: 'The current salary is not available, so the increment cannot be calculated.' };
  }
  if (finalSalary <= baseSalary) {
    return { ...result, error: 'Final salary must be greater than the current salary.' };
  }

  const incrementAmount = round2(finalSalary - baseSalary);
  const percent = round2((incrementAmount / baseSalary) * 100);
  if (percent > MAX_INCREMENT_PERCENTAGE) {
    return { ...result, error: `The increment cannot exceed ${MAX_INCREMENT_PERCENTAGE}%.` };
  }

  return {
    baseSalary,
    finalSalary,
    incrementAmount,
    percent,
    isValid: true,
    error: '',
  };
}
