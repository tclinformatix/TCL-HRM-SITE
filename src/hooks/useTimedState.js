import { useState, useEffect } from 'react'

/**
 * useTimedState
 * A custom hook that works like useState but automatically clears the value
 * after a specified delay if it's truthy.
 * 
 * @param {any} initialValue - The initial state value.
 * @param {number} delay - Time in milliseconds before clearing the state.
 * @returns {[any, function]} - Returns state and setter.
 */
export const useTimedState = (initialValue = '', delay = 5000) => {
  const [state, setState] = useState(initialValue)

  useEffect(() => {
    if (state) {
      const timer = setTimeout(() => {
        setState(initialValue)
      }, delay)
      return () => clearTimeout(timer)
    }
  }, [state, delay, initialValue])

  return [state, setState]
}

export default useTimedState
