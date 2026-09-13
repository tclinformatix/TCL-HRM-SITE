'use client'

/**
 * Fitting a line to a series, and continuing it past the end.
 *
 * Domain-neutral, and shared by every analytics area that projects: HR
 * continues a headcount series, Finance continues income and expenditure.
 * These two functions were written for the HR page and lived in
 * `workspace/hr/hrAnalytics.js`; they are here for the same reason `delta` is
 * in `comparison.js` -- nothing in them is about a workforce, and a second copy
 * would be a second place for the honesty rule below to drift.
 *
 * ## The rule
 *
 * **A projection is never presented as a measurement.** Every forecast carries
 * the method that produced it and a `confidence`, and returns `null` rather
 * than a number when the inputs cannot support one. Three conditions produce
 * `null`, and each is a real way to mislead:
 *
 *   * too few points to fit anything -- a two-point "trend" is a line through
 *     noise;
 *   * a fit so poor the slope is meaningless (`r²` below `MIN_FIT`), which is
 *     what a ledger looks like when postings arrive in irregular batches;
 *   * a source that has disclaimed its own coverage, which the caller checks
 *     before asking.
 *
 * A caller that ignores the `null` and draws a line anyway has defeated the
 * whole module, so the components that use it treat `null` as "draw no tail"
 * rather than as "draw a flat one".
 */

/** Below this r², a fitted slope says nothing and no projection is offered. */
export const MIN_FIT = 0.3

/** Fewer points than this and there is no trend to fit. */
export const MIN_POINTS = 4

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

/**
 * Least-squares fit over a series, with the goodness of fit reported.
 *
 * `r2` is returned rather than kept private because it is what decides whether
 * anything downstream is allowed to speak. A slope without it is a number that
 * looks equally confident whether the points lie on a line or scatter across
 * the card.
 *
 * @param {number[]} values  in order; nulls are skipped, not treated as zero --
 *                           a bucket with no data is not a bucket with none of
 *                           the thing being measured.
 */
export function fitTrend(values) {
  const points = (values || [])
    .map((value, index) => ({ x: index, y: value }))
    .filter((point) => isNumber(point.y))

  if (points.length < MIN_POINTS) {
    return { ok: false, reason: 'not-enough-points', points: points.length }
  }

  const n = points.length
  const meanX = points.reduce((sum, p) => sum + p.x, 0) / n
  const meanY = points.reduce((sum, p) => sum + p.y, 0) / n

  let covariance = 0
  let varianceX = 0
  points.forEach((p) => {
    covariance += (p.x - meanX) * (p.y - meanY)
    varianceX += (p.x - meanX) ** 2
  })

  if (varianceX === 0) return { ok: false, reason: 'no-variance', points: n }

  const slope = covariance / varianceX
  const intercept = meanY - slope * meanX

  let residual = 0
  let total = 0
  points.forEach((p) => {
    residual += (p.y - (intercept + slope * p.x)) ** 2
    total += (p.y - meanY) ** 2
  })
  const r2 = total === 0 ? 1 : 1 - residual / total

  return {
    ok: true,
    slope,
    intercept,
    r2,
    points: n,
    lastX: points[points.length - 1].x,
    predict: (x) => intercept + slope * x,
    confidence: r2 >= 0.7 ? 'strong' : r2 >= MIN_FIT ? 'moderate' : 'weak',
  }
}

/**
 * Continue a series `steps` buckets past its end.
 *
 * Returns `null` when the fit is too poor to project from, so the caller draws
 * no dashed tail rather than a confident-looking line through noise.
 *
 * `floor` and `ceiling` clamp the result into the range the quantity can
 * actually take -- a headcount cannot go negative and a rate cannot exceed 100,
 * and an unclamped linear extrapolation happily produces both. Money is the
 * case with NO natural floor: expenditure cannot go negative but a result can,
 * so a finance caller passes `floor: 0` for the first and nothing for the
 * second.
 */
export function forecast(values, steps = 3, { floor = null, ceiling = null } = {}) {
  const trend = fitTrend(values)
  if (!trend.ok || trend.r2 < MIN_FIT) return null

  const clamp = (value) => {
    let out = value
    if (isNumber(floor)) out = Math.max(out, floor)
    if (isNumber(ceiling)) out = Math.min(out, ceiling)
    return out
  }

  const projected = []
  for (let step = 1; step <= steps; step += 1) {
    projected.push(clamp(trend.predict(trend.lastX + step)))
  }

  return {
    projected,
    slope: trend.slope,
    r2: trend.r2,
    confidence: trend.confidence,
    perBucket: trend.slope,
    method: `Least-squares trend over ${trend.points} points (r²=${trend.r2.toFixed(2)}).`,
  }
}

/**
 * A series and its projection as two aligned arrays, ready for `TrendChart`.
 *
 * The alignment is the fiddly part and every caller was getting it slightly
 * wrong. The tail must be `null` across the whole historical region -- Apex
 * draws a gap for `null` and a baseline mark for `0`, so a zero-padded tail
 * draws a second line along the floor of the chart -- and it must REPEAT the
 * last actual point so the dashed segment starts where the solid one ends
 * instead of floating away from it.
 *
 * Returns `{ categories, actual, projected }` with `projected: null` when there
 * is nothing worth drawing.
 */
export function withForecast(values, labels, steps = 3, options = {}) {
  const projection = forecast(values, steps, options)
  if (!projection) {
    return { categories: [...labels], actual: [...values], projected: null, projection: null }
  }

  const lastIndex = values.length - 1
  return {
    categories: [...labels, ...projection.projected.map((_, index) => `+${index + 1}`)],
    actual: [...values, ...projection.projected.map(() => null)],
    projected: [
      ...values.map((_, index) => (index === lastIndex ? values[index] : null)),
      ...projection.projected,
    ],
    projection,
  }
}
