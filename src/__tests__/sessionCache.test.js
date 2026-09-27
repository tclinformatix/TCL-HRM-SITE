import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAllUserCaches, registerCacheClearer } from '@/utils/sessionCache'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('clearAllUserCaches', () => {
  it('runs registered clearers and removes identity keys', () => {
    const clearer = vi.fn()
    const unregister = registerCacheClearer(clearer)
    localStorage.setItem('super_user', 'true')
    localStorage.setItem('employee_id', 'TCL1')
    localStorage.setItem('__REBACK_NEXT_CONFIG__', '{"theme":"dark"}')

    clearAllUserCaches()

    expect(clearer).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('super_user')).toBeNull()
    expect(localStorage.getItem('employee_id')).toBeNull()
    // Layout preferences are not about the user's identity and stay.
    expect(localStorage.getItem('__REBACK_NEXT_CONFIG__')).not.toBeNull()
    unregister()
  })

  it('keeps going when a clearer throws', () => {
    const unregisterBad = registerCacheClearer(() => {
      throw new Error('boom')
    })
    const good = vi.fn()
    const unregisterGood = registerCacheClearer(good)
    expect(() => clearAllUserCaches()).not.toThrow()
    expect(good).toHaveBeenCalled()
    unregisterBad()
    unregisterGood()
  })
})
