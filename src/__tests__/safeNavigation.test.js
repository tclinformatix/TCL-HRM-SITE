import { describe, expect, it, vi } from 'vitest'
import { openExternal, safeHref, safeRedirectPath } from '@/utils/safeNavigation'

describe('safeRedirectPath', () => {
  it('keeps same-site paths', () => {
    expect(safeRedirectPath('/payroll/runs?x=1')).toBe('/payroll/runs?x=1')
    expect(safeRedirectPath(encodeURIComponent('/employees/42'))).toBe('/employees/42')
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    encodeURIComponent('javascript:alert(document.cookie)'),
    'https://evil.example/phish',
    '//evil.example',
    '/\\evil.example',
    'data:text/html,<script>alert(1)</script>',
    '/auth/sign-in',
    '/ok\u0000',
    '',
    null,
    undefined,
    42,
  ])('rejects %s', (value) => {
    expect(safeRedirectPath(value)).toBe('/dashboards/analytics')
  })

  it('rejects malformed escapes', () => {
    expect(safeRedirectPath('%E0%A4%A')).toBe('/dashboards/analytics')
  })
})

describe('safeHref', () => {
  it.each([
    ['https://example.com/a', 'https://example.com/a'],
    ['http://example.com', 'http://example.com/'],
    ['mailto:hr@example.com', 'mailto:hr@example.com'],
    ['tel:+8801700000000', 'tel:+8801700000000'],
    ['/leave-management/12', '/leave-management/12'],
  ])('allows %s', (value, expected) => {
    expect(safeHref(value)).toBe(expected)
  })

  // A protocol-relative "//host" is an ordinary external link (like https://host),
  // not a script vector, so it is allowed like any other http(s) URL.
  it('treats a protocol-relative URL as an external link', () => {
    expect(safeHref('//example.org/a')).toMatch(/^https?:\/\/example\.org\/a$/)
  })

  it.each(['javascript:alert(1)', ' javascript:alert(1)', 'vbscript:x', 'data:text/html,x', '', null])(
    'neutralises %s',
    (value) => {
      expect(safeHref(value)).toBe('#')
    },
  )
})

describe('openExternal', () => {
  it('opens safe URLs without an opener', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    openExternal('https://example.com/x')
    expect(open).toHaveBeenCalledWith('https://example.com/x', '_blank', 'noopener,noreferrer')
  })

  it('refuses script URLs', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    expect(openExternal('javascript:alert(1)')).toBeNull()
    expect(open).not.toHaveBeenCalled()
  })
})
