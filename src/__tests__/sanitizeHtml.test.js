import { describe, expect, it } from 'vitest'
import { sanitizeHtml } from '@/utils/sanitizeHtml'

describe('sanitizeHtml', () => {
  it('keeps rich-text formatting', () => {
    const html = '<p><strong>Payment</strong> within <em>30</em> days</p><ul><li>one</li></ul>'
    expect(sanitizeHtml(html)).toBe(html)
  })

  it.each([
    ['<img src=x onerror="alert(1)">', /onerror/],
    ['<script>alert(1)</script>', /script/],
    ['<a href="javascript:alert(1)">x</a>', /javascript:/],
    ['<iframe src="https://evil.example"></iframe>', /iframe/],
    ['<svg onload="alert(1)"></svg>', /onload/],
    ['<p style="background:url(javascript:alert(1))">x</p>', /style/],
    ['<form action="https://evil.example"><input name=p></form>', /form|input/],
  ])('strips %s', (html, forbidden) => {
    expect(sanitizeHtml(html)).not.toMatch(forbidden)
  })

  it('handles empty input', () => {
    expect(sanitizeHtml('')).toBe('')
    expect(sanitizeHtml(null)).toBe('')
  })
})
