import { vi } from 'vitest'

// react-hot-toast touches the DOM on import in ways jsdom does not need.
vi.mock('react-hot-toast', () => ({ toast: { dismiss: vi.fn() }, default: { dismiss: vi.fn() } }))

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
  dismissToast: vi.fn(),
  default: vi.fn(),
}))

// Backends the app talks to, as BaseURL.jsx would resolve them.
vi.mock('@/components/utils/BaseURL', () => ({
  default: 'http://hrm.test',
  ERP_BASE_URL: 'http://erp.test',
}))
