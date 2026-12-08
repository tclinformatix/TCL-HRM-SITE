import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import BulkDisburseModal from '../BulkDisburseModal'
import DisburseModal from '../DisburseModal'

const captured = vi.hoisted(() => ({}))
vi.mock('@/components/ui/AppModal', () => ({
  default: (props) => { captured.modal = props; return <div>{props.children}</div> },
}))
vi.mock('@/components/accounting/PaymentMethodFields', () => ({
  default: (props) => { captured.fields = props; return null },
}))
vi.mock('@/components/wrappers/IconifyIcon', () => ({ default: () => null }))

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let root
beforeEach(() => { root = createRoot(document.createElement('div')) })
afterEach(() => act(() => root.unmount()))

const render = (node) => act(async () => root.render(node))
const choose = (patch) => act(async () => captured.fields.onChange({
  ...captured.fields.value, method: 'CHEQUE', cheque_book_id: 'B', ...patch,
}))
const submit = () => act(async () => captured.modal.onSubmit())

describe('DisburseModal', () => {
  const open = async (props) => {
    const onConfirm = vi.fn()
    await render(<DisburseModal show onHide={() => {}} onConfirm={onConfirm}
      subject={{ outstanding: '500', employeeName: 'A' }} {...props} />)
    return onConfirm
  }

  it('waits for a page, then sends it with its number', async () => {
    const onConfirm = await open({ chooseChequePage: true })
    expect(captured.fields.leafCount).toBe(1)
    await choose({})
    expect(captured.modal.submitDisabled).toBe(true)
    await choose({ cheque_leaf_id: '7', cheque_leaf_labels: { 7: 'CB7' } })
    expect(captured.modal.submitDisabled).toBe(false)
    await submit()
    expect(onConfirm.mock.calls[0][0].cheque)
      .toMatchObject({ cheque_leaf_id: '7', cheque_number: 'CB7' })
  })

  it('offers no page unless asked to', async () => {
    const onConfirm = await open({})
    expect(captured.fields.leafCount).toBeNull()
    await choose({ cheque_number: '99' })
    expect(captured.modal.submitDisabled).toBe(false)
    await submit()
    expect(onConfirm.mock.calls[0][0].cheque.cheque_number).toBe('99')
    expect(onConfirm.mock.calls[0][0].cheque).not.toHaveProperty('cheque_leaf_id')
  })
})

describe('BulkDisburseModal', () => {
  const rows = [
    { id: 1, employeeName: 'A', outstanding: '500' },
    { id: 2, employeeName: 'B', outstanding: '300' },
  ]
  const open = async (props) => {
    const onDisburseBatch = vi.fn().mockResolvedValue({})
    await render(<BulkDisburseModal show onHide={() => {}} rows={rows}
      onDisburseBatch={onDisburseBatch} {...props} />)
    return onDisburseBatch
  }

  it('needs one page per row and hands out the lowest page first', async () => {
    const send = await open({ chooseChequePage: true })
    expect(captured.fields.leafCount).toBe(2)
    expect(captured.fields.value.cheque_mode).toBe('PER_EMPLOYEE')
    const cheque_leaf_labels = { 7: '10', 8: '9' }
    await choose({ cheque_leaf_ids: ['7'], cheque_leaf_labels })
    expect(captured.modal.submitDisabled).toBeTruthy()
    await choose({ cheque_leaf_ids: ['7', '8'], cheque_leaf_labels })
    expect(captured.modal.submitDisabled).toBeFalsy()
    await submit()
    expect(send.mock.calls[0][0].map((i) => [i.id, i.cheque.cheque_leaf_id, i.cheque.cheque_number]))
      .toEqual([[1, '8', '9'], [2, '7', '10']])
  })

  it('leaves the page to ERP unless asked to', async () => {
    const send = await open({})
    expect(captured.fields.leafCount).toBeNull()
    await choose({})
    await submit()
    for (const item of send.mock.calls[0][0]) {
      expect(item.cheque).not.toHaveProperty('cheque_leaf_id')
      expect(item.cheque.cheque_number).toBe('')
    }
  })
})
