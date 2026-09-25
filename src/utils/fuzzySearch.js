/**
 * Typo-tolerant search over rows already in memory.
 *
 * The same rules as the server's `FuzzySearch` (HRM `system_manager/utils/fuzzy_search.py`),
 * so a list searched in the browser finds what the same words would find on the server:
 *
 *   - every word of the query must match (AND across words);
 *   - a word matches a row if it is contained in one of its fields, or — for words of three
 *     letters or more — sounds like a word of a name field (soundex: "toton" finds Tutan);
 *   - only when that finds nobody, a trigram similarity of at least 0.4 is accepted too,
 *     which catches a wrong first letter ("Rutan") that soundex cannot;
 *   - results are ranked: literal hits over sound-alikes over near-misses, and an exact
 *     ID first.
 *
 * Use it where the whole list is already loaded — the disbursement window, the records
 * sheet. A list the server pages should send `search` to the server instead.
 *
 *     const rows = fuzzyFilter(employees, query, (e) => ({
 *       fuzzy: [e.employee_full_name],          // names: contained, sound-alike, near-miss
 *       literal: [e.id, e.location_name],       // codes and labels: contained only
 *       exact: e.id,                            // a pasted ID ranks first
 *     }))
 */

const MIN_FUZZY_LENGTH = 3
const THRESHOLD = 0.4
const MAX_TOKENS = 24
const CONTAINS_BONUS = 2
const PHONETIC_BONUS = 1
const EXACT_BONUS = 10
const STRIP = /^[.,;:!?'"()[\]{}]+|[.,;:!?'"()[\]{}]+$/g

const normalise = (value) => String(value ?? '').toLowerCase()

export const tokenize = (query) => String(query || '')
  .trim()
  .split(/\s+/)
  .map((word) => word.replace(STRIP, '').toLowerCase())
  .filter(Boolean)
  .slice(0, MAX_TOKENS)

const SOUNDEX_GROUPS = ['bfpv', 'cgjkqsxz', 'dt', 'l', 'mn', 'r']
const SOUNDEX_CODES = Object.fromEntries(SOUNDEX_GROUPS.flatMap(
  (letters, index) => letters.split('').map((letter) => [letter, index + 1])))

/** PostgreSQL fuzzystrmatch's soundex: first letter, then three digits. */
export const soundex = (word) => {
  const letters = normalise(word).replace(/[^a-z]/g, '')
  if (!letters) return ''
  let code = letters[0].toUpperCase()
  let previous = SOUNDEX_CODES[letters[0]] || 0
  for (let i = 1; i < letters.length && code.length < 4; i += 1) {
    const char = letters[i]
    const digit = SOUNDEX_CODES[char] || 0
    if (digit && digit !== previous) code += digit
    // h and w do not separate two letters with the same code; vowels do.
    if (char !== 'h' && char !== 'w') previous = digit
  }
  return code.padEnd(4, '0')
}

/** pg_trgm's trigrams of one word: padded with two spaces in front and one behind. */
const trigrams = (word) => {
  const padded = `  ${word} `
  const set = new Set()
  for (let i = 0; i < padded.length - 2; i += 1) set.add(padded.slice(i, i + 3))
  return set
}

const similarity = (a, b) => {
  const left = trigrams(a)
  const right = trigrams(b)
  let shared = 0
  left.forEach((gram) => { if (right.has(gram)) shared += 1 })
  return shared / (left.size + right.size - shared || 1)
}

/** Best similarity of `token` to any word of `text` — close to pg_trgm's word_similarity. */
const wordSimilarity = (token, text) => normalise(text)
  .split(/[^a-z0-9]+/)
  .filter(Boolean)
  .reduce((best, word) => Math.max(best, similarity(token, word)), 0)

const phoneticsOf = (text) => new Set(
  normalise(text).split(/[^a-z]+/).filter(Boolean).map(soundex))

/**
 * How well `tokens` match one row's fields: a score above zero, or zero for no match.
 * `nearMisses` also accepts a trigram near-miss for a word that matched nothing else.
 */
const scoreRow = (tokens, fields, nearMisses) => {
  const fuzzy = (fields.fuzzy || []).map(normalise)
  const literal = (fields.literal || []).map(normalise)
  const everything = [...fuzzy, ...literal]
  const phonetics = new Set()
  fuzzy.forEach((text) => phoneticsOf(text).forEach((code) => phonetics.add(code)))

  let score = 0
  for (const token of tokens) {
    const scored = token.length >= MIN_FUZZY_LENGTH
    const contains = everything.some((text) => text.includes(token))
    const soundsLike = scored && phonetics.has(soundex(token))
    const closeness = scored
      ? fuzzy.reduce((best, text) => Math.max(best, wordSimilarity(token, text)), 0)
      : 0
    const nearMiss = nearMisses && closeness >= THRESHOLD
    if (!contains && !soundsLike && !nearMiss) return 0
    score += (contains ? CONTAINS_BONUS : 0) + (soundsLike ? PHONETIC_BONUS : 0) + closeness
  }
  if (fields.exact != null && normalise(fields.exact) === tokens.join(' ')) score += EXACT_BONUS
  return score
}

/**
 * `rows` narrowed to `query` and ranked best first; `rows` itself for an empty query.
 * `fieldsOf(row)` returns `{ fuzzy, literal, exact }` — see the module comment.
 */
export const fuzzyFilter = (rows, query, fieldsOf) => {
  const tokens = tokenize(query)
  if (!tokens.length) return rows

  const rank = (nearMisses) => rows
    .map((row, index) => ({ row, index, score: scoreRow(tokens, fieldsOf(row), nearMisses) }))
    .filter((entry) => entry.score > 0)
    // Ties keep the list's own order, so equal matches do not shuffle.
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.row)

  const found = rank(false)
  return found.length ? found : rank(true)
}

/** Does `row` match `query`? For filters that only need yes or no. */
export const fuzzyMatches = (row, query, fieldsOf) => {
  const tokens = tokenize(query)
  if (!tokens.length) return true
  return scoreRow(tokens, fieldsOf(row), false) > 0
}

export default fuzzyFilter
