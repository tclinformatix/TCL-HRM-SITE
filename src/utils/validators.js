export const isValidIPv4 = (value) => {
  const parts = String(value || '').split('.')
  if (parts.length !== 4) return false

  return parts.every((part) => {
    if (!/^\d+$/.test(part)) return false
    const n = Number(part)
    return n >= 0 && n <= 255
  })
}

export const isValidIPv6 = (value) => {
  const ip = String(value || '')
  if (!ip.includes(':')) return false

  try {
    const parsed = new URL(`http://[${ip}]`)
    return parsed.hostname === `[${ip}]`
  } catch {
    return false
  }
}

export const isValidIpAddress = (value) => {
  if (!value) return true
  return isValidIPv4(value) || isValidIPv6(value)
}
