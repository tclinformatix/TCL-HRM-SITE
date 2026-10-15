/**
 * How an advance is repaid, in words.
 *
 * Advances are now repaid in full from one pay period's salary. Ones raised before that
 * still recover in instalments and keep being described that way.
 */
export const isSinglePeriod = (advance) => Number(advance?.recovery_installments || 1) <= 1

export const recoveryPlanLabel = (advance) => (isSinglePeriod(advance)
  ? 'Single period'
  : `${advance.recovery_installments} instalments`)
