'use client'

import { createContext, useContext } from 'react'

/**
 * The full-width element under the advance form's two columns, where the side card opens
 * wide content (the projected payslip). Null outside `AdvanceFormLayout`.
 */
export const AdvanceDetailSlot = createContext(null)

export const useAdvanceDetailSlot = () => useContext(AdvanceDetailSlot)
