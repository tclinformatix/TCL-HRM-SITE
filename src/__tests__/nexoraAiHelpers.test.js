import { describe, expect, it } from 'vitest'
import {
  attachmentViewKind,
  conversationToOpen,
  newIdempotencyKey,
  parseFrame,
  readErrorMessage,
  visibleFindings,
} from '@/utils/nexoraAiHelpers'
import { USER_LOCAL_KEYS, clearAllUserCaches } from '@/utils/sessionCache'

const FALLBACK = 'That could not be completed, and nothing was changed. Please try again.'

describe('readErrorMessage', () => {
  it('reads the service’s own error', () => {
    expect(readErrorMessage({ error: 'Already Pending' }, FALLBACK)).toBe('Already Pending')
  })

  it('reads DRF detail and message', () => {
    expect(readErrorMessage({ detail: 'Not found.' }, FALLBACK)).toBe('Not found.')
    expect(readErrorMessage({ message: 'Try later.' }, FALLBACK)).toBe('Try later.')
  })

  it('turns serializer field errors into a sentence', () => {
    // The body that used to be shown as "That could not be completed (400)".
    expect(
      readErrorMessage(
        { idempotency_key: ['Ensure this field has no more than 64 characters.'] },
        FALLBACK,
      ),
    ).toBe('idempotency key: Ensure this field has no more than 64 characters.')
  })

  it('does not label non-field errors', () => {
    expect(readErrorMessage({ non_field_errors: ['Dates overlap.'] }, FALLBACK)).toBe('Dates overlap.')
  })

  it('falls back when there is nothing to read, and never to a status code', () => {
    for (const body of [{}, null, undefined, [], { error: '' }]) {
      const message = readErrorMessage(body, FALLBACK)
      expect(message).toBe(FALLBACK)
      expect(message).not.toMatch(/\(\d{3}\)/)
    }
  })
})

describe('newIdempotencyKey', () => {
  it('fits the server column whatever the option id is', () => {
    // 128 server-side; the old key was card id + option id + timestamp.
    expect(newIdempotencyKey().length).toBeLessThanOrEqual(64)
  })

  it('is different for every click', () => {
    const keys = new Set(Array.from({ length: 50 }, () => newIdempotencyKey()))
    expect(keys.size).toBe(50)
  })
})

describe('conversationToOpen', () => {
  const rows = [{ id: 'newest' }, { id: 'older' }]

  it('opens a new chat when nothing is remembered — the state after sign-in', () => {
    expect(conversationToOpen(rows, null)).toBeNull()
    expect(conversationToOpen(rows, '')).toBeNull()
  })

  it('never falls back to the most recent thread', () => {
    expect(conversationToOpen(rows, 'someone-elses-thread')).toBeNull()
  })

  it('returns to the thread in progress after a reload', () => {
    expect(conversationToOpen(rows, 'older')).toBe('older')
  })

  it('copes with an empty list', () => {
    expect(conversationToOpen([], 'older')).toBeNull()
    expect(conversationToOpen(undefined, 'older')).toBeNull()
  })

  it('is forgotten on sign-in and sign-out', () => {
    expect(USER_LOCAL_KEYS).toContain('nexora_ai_last_conversation')
    localStorage.setItem('nexora_ai_last_conversation', 'older')
    clearAllUserCaches()
    expect(localStorage.getItem('nexora_ai_last_conversation')).toBeNull()
  })
})

describe('parseFrame', () => {
  it('reads an event and its JSON', () => {
    expect(parseFrame('event: delta\ndata: {"text":"Hi"}')).toEqual({
      event: 'delta',
      data: { text: 'Hi' },
    })
  })

  it('defaults the event name', () => {
    expect(parseFrame('data: {"a":1}')).toEqual({ event: 'message', data: { a: 1 } })
  })

  it('ignores a frame with no data or broken JSON', () => {
    expect(parseFrame('event: ping')).toBeNull()
    expect(parseFrame('data: {not json')).toBeNull()
  })
})

describe('work breakdowns on imported BOQ rows', () => {
  const rows = [{ item_name: 'Piling' }, { item_name: 'Brick work' }]
  const keyOf = (row, index) => `c-${index}`

  it('applies the one choice to every row', async () => {
    const { withWorkBreakdowns } = await import('@/utils/nexoraAiHelpers')
    const out = withWorkBreakdowns(rows, keyOf, {}, 'WB-011')
    expect(out.map((row) => row.work_breakdown_code)).toEqual(['WB-011', 'WB-011'])
  })

  it('lets a row’s own choice win over the one for all', async () => {
    const { withWorkBreakdowns } = await import('@/utils/nexoraAiHelpers')
    const out = withWorkBreakdowns(rows, keyOf, { 'c-1': 'WB-012' }, 'WB-011')
    expect(out.map((row) => row.work_breakdown_code)).toEqual(['WB-011', 'WB-012'])
  })

  it('counts the rows that still have none, which blocks the import', async () => {
    const { missingWorkBreakdowns, withWorkBreakdowns } = await import('@/utils/nexoraAiHelpers')
    expect(missingWorkBreakdowns(withWorkBreakdowns(rows, keyOf))).toBe(2)
    expect(missingWorkBreakdowns(withWorkBreakdowns(rows, keyOf, { 'c-0': 'WB-011' }))).toBe(1)
    expect(missingWorkBreakdowns(withWorkBreakdowns(rows, keyOf, {}, 'WB-011'))).toBe(0)
    expect(missingWorkBreakdowns([{ work_breakdown_code: '   ' }])).toBe(1)
  })

  it('does not change the rows it was given', async () => {
    const { withWorkBreakdowns } = await import('@/utils/nexoraAiHelpers')
    withWorkBreakdowns(rows, keyOf, {}, 'WB-011')
    expect(rows[0].work_breakdown_code).toBeUndefined()
  })
})

describe('visibleFindings', () => {
  const display = { columns: ['Item'], rows: [['Brick']] }

  it('keeps a tabled result with its rows', () => {
    const [finding] = visibleFindings([{ tool: 'boq_summary', text: 'x', display, show: true }])
    expect(finding.display).toBe(display)
  })

  it('drops a result the reply already carries in full', () => {
    expect(visibleFindings([{ tool: 'leave_balance', text: 'Casual: 4', show: false }])).toEqual([])
  })

  it('keeps the text of a message stored before `show` existed', () => {
    expect(visibleFindings([{ tool: 'leave_balance', text: ' Casual: 4 ' }]))
      .toEqual([{ tool: 'leave_balance', text: 'Casual: 4' }])
  })

  it('ignores empty findings and a display with no rows', () => {
    expect(visibleFindings([null, { tool: 't', text: '' }, { tool: 't', text: '', display: { rows: [] } }]))
      .toEqual([])
    expect(visibleFindings(undefined)).toEqual([])
  })
})

describe('attachmentViewKind', () => {
  it('previews PDFs, images and text in the app', () => {
    expect(attachmentViewKind({ content_type: 'application/pdf' })).toBe('pdf')
    expect(attachmentViewKind({ content_type: 'image/jpeg' })).toBe('image')
    expect(attachmentViewKind({ content_type: 'text/plain; charset=utf-8' })).toBe('text')
    expect(attachmentViewKind({ content_type: 'TEXT/CSV' })).toBe('text')
  })

  it('downloads what the browser cannot show', () => {
    expect(attachmentViewKind({
      content_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })).toBeNull()
    expect(attachmentViewKind({ content_type: 'application/vnd.ms-excel' })).toBeNull()
  })

  it('never previews something that could run script', () => {
    expect(attachmentViewKind({ content_type: 'text/html' })).toBeNull()
    expect(attachmentViewKind({ content_type: 'image/svg+xml' })).toBeNull()
    expect(attachmentViewKind({})).toBeNull()
    expect(attachmentViewKind(null)).toBeNull()
  })
})
