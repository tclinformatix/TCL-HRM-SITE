/**
 * Convert a verb to its -ing form following English grammar rules
 * @param {string} verb - The base verb
 * @returns {string} The verb in -ing form
 */
export const toIngForm = (verb) => {
  if (!verb) return ''

  const word = verb.toLowerCase().trim()

  // Rule 1: Words ending in 'e' (except 'ee', 'oe', 'ye')
  if (word.endsWith('e') && !word.endsWith('ee') && !word.endsWith('oe') && !word.endsWith('ye')) {
    return word.slice(0, -1) + 'ing'
  }

  // Rule 2: Words ending in consonant-vowel-consonant (CVC) - double the last consonant
  // Common vowels: a, e, i, o, u
  if (word.length >= 3) {
    const lastChar = word[word.length - 1]
    const middleChar = word[word.length - 2]
    const thirdLastChar = word[word.length - 3]

    const vowels = 'aeiou'
    const consonants = 'bcdfghjklmnpqrstvwxyz'

    if (consonants.includes(lastChar) && vowels.includes(middleChar) && consonants.includes(thirdLastChar)) {
      // Special case: don't double 'w', 'x', 'y'
      if (!['w', 'x', 'y'].includes(lastChar)) {
        return word + lastChar + 'ing'
      }
    }
  }

  // Default: just add 'ing'
  return word + 'ing'
}
