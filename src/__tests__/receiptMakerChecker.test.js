import { describe, expect, it } from 'vitest'
import { allowedActions } from '@/app/(admin)/accounting/receipt-management/utils/helper'

const keys = (receipt) => allowedActions(receipt).map((a) => a.key)

describe('receipt lifecycle actions (maker-checker)', () => {
  it('offers Approve to a checker on a submitted receipt', () => {
    expect(keys({ status: 'SUBMITTED', is_submitter: false })).toEqual(['approve', 'reject', 'cancel'])
  })

  it('does not offer Approve to the person who submitted it', () => {
    const list = keys({ status: 'SUBMITTED', is_submitter: true })
    expect(list).not.toContain('approve')
    expect(list).toEqual(['reject', 'cancel'])
  })

  it('still lets the submitter post or reverse later states', () => {
    expect(keys({ status: 'APPROVED', is_submitter: true })).toContain('post')
    expect(keys({ status: 'POSTED', is_submitter: true })).toEqual(['reverse'])
  })

  it('leaves signatory-chain receipts to the chain', () => {
    expect(keys({ status: 'SUBMITTED', signatory_details: { 1: {} } })).toEqual(['cancel'])
  })
})
