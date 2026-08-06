/**
 * Convert a verb to its -ing form following English grammar rules
 * @param {string} verb - The base verb
 * @returns {string} The verb in -ing form
 */
const conjugateSingleWord = (wordToConjugate) => {
  const trimmed = wordToConjugate.trim()
  if (!trimmed) return wordToConjugate

  const isAllUppercase = trimmed === trimmed.toUpperCase()
  const isCapitalized = trimmed[0] === trimmed[0].toUpperCase()

  const word = trimmed.toLowerCase()
  let result = ''

  // Rule 1: Words ending in 'e' (except 'ee', 'oe', 'ye')
  if (word.endsWith('e') && !word.endsWith('ee') && !word.endsWith('oe') && !word.endsWith('ye')) {
    result = word.slice(0, -1) + 'ing'
  }
  // Rule 2: Words ending in consonant-vowel-consonant (CVC) - double the last consonant
  // Common vowels: a, e, i, o, u
  else if (
    word.length >= 3 &&
    'bcdfghjklmnpqrstvwxyz'.includes(word[word.length - 1]) &&
    'aeiou'.includes(word[word.length - 2]) &&
    'bcdfghjklmnpqrstvwxyz'.includes(word[word.length - 3]) &&
    !['w', 'x', 'y'].includes(word[word.length - 1])
  ) {
    result = word + word[word.length - 1] + 'ing'
  }
  // Default: just add 'ing'
  else {
    result = word + 'ing'
  }

  // Restore original casing
  if (isAllUppercase) {
    return result.toUpperCase()
  }
  if (isCapitalized) {
    return result[0].toUpperCase() + result.slice(1)
  }
  return result
}

export const toIngForm = (verb) => {
  if (!verb) return ''

  // Split keeping spaces
  const words = verb.split(/(\s+)/)
  
  // Find the last word (non-whitespace element) from the end
  let lastWordIndex = -1
  for (let i = words.length - 1; i >= 0; i--) {
    if (words[i].trim() !== '') {
      lastWordIndex = i
      break
    }
  }

  if (lastWordIndex === -1) return verb // If no words found, return as-is

  const lastWord = words[lastWordIndex]
  
  // Conjugate the last word
  const conjugatedLastWord = conjugateSingleWord(lastWord)
  
  // Replace the last word in our array
  words[lastWordIndex] = conjugatedLastWord
  
  return words.join('')
}
