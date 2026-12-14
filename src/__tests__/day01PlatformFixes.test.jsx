import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mockGetMyProfile = vi.fn();
const mockUpdateProfilePicture = vi.fn();
const mockUpdateProfile = vi.fn();

vi.mock('@/utils/profileApi', () => ({
  default: {
    getMyProfile: (...args) => mockGetMyProfile(...args),
    updateProfilePicture: (...args) => mockUpdateProfilePicture(...args),
    updateProfile: (...args) => mockUpdateProfile(...args),
  },
}));

const mockChangePasswordApi = vi.fn();
vi.mock('@/app/(other)/auth/_shared/authApi', () => ({
  authApi: {
    changePassword: (...args) => mockChangePasswordApi(...args),
  },
  default: {
    changePassword: (...args) => mockChangePasswordApi(...args),
  },
}));

const mockFetchNotificationsWS = vi.fn();
const mockMarkAsRead = vi.fn();
let mockNotificationContextValue = {};
vi.mock('@/context/AppNotificationContext', () => ({
  useAppNotifications: () => mockNotificationContextValue,
}));

vi.mock('@/app/(admin)/notifications/components/NotificationFilters', () => ({
  default: ({ hasUnread }) => (
    <div data-testid="notification-filters" data-has-unread={String(hasUnread)} />
  ),
}));

vi.mock('@/app/(admin)/notifications/hooks/useNotificationTableConfig', () => ({
  useNotificationTableConfig: () => ({ columns: [], actions: [] }),
}));

vi.mock('@/components/table/SmartTableSection', () => ({
  default: () => <div data-testid="smart-table" />,
}));

vi.mock('@/components/ui/PageTitle', () => ({
  default: ({ title }) => <h1>{title}</h1>,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { showToast } from '@/utils/toast';
import { useProfileDetails } from '@/hooks/useProfileDetails';
import MyProfilePage from '@/components/views/MyProfilePage';
import ChangePassword from '@/app/(other)/auth/change-password/components/ChangePassword';
import AllNotificationsPage from '@/app/(admin)/notifications/page';
import { POST as pdfPreviewPost } from '@/app/api/pdf-preview/route';

let container;
let root;

const mount = async (element) => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(element);
  });
  return container;
};

const unmount = async () => {
  if (root) {
    await act(async () => {
      root.unmount();
    });
    root = null;
  }
  if (container) {
    container.remove();
    container = null;
  }
};

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(async () => {
  await unmount();
  vi.restoreAllMocks();
});

describe('D1-01: ChangePassword security & UX fixes', () => {
  it('hides dashboard navigation links during forced password change (?required=1)', async () => {
    window.history.replaceState({}, '', '/auth/change-password?required=1');
    const el = await mount(<ChangePassword />);

    expect(el.textContent).not.toContain('Back to Dashboard');
    expect(el.querySelector('a[href="/dashboards/analytics"]')).toBeNull();
  });

  it('does not show a fake "reset instructions have been sent" toast when clicking Forgot current password?', async () => {
    window.history.replaceState({}, '', '/auth/change-password');
    const el = await mount(<ChangePassword />);

    const forgotBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Forgot current password?')
    );
    expect(forgotBtn).toBeTruthy();

    await act(async () => {
      forgotBtn.click();
    });

    const toastCalls = showToast.mock.calls.map(([msg]) => String(msg));
    expect(toastCalls.some((m) => /instructions have been sent/i.test(m))).toBe(false);
    // Should open a confirmation modal explaining sign-out to reset password
    expect(document.body.textContent).toMatch(/reset.*password/i);
  });
});

describe('D1-03: Profile double-fetch, object URL leak, dark mode & fallback fixes', () => {
  it('updateProfilePicture refetches once on originating hook and still syncs sibling hook instances', async () => {
    mockGetMyProfile.mockResolvedValue({ full_name: 'Alice', picture: '/p1.png' });
    mockUpdateProfilePicture.mockResolvedValue({ picture: '/p2.png' });

    let primaryApi;
    function Primary() {
      primaryApi = useProfileDetails();
      return null;
    }
    function Sibling() {
      useProfileDetails();
      return null;
    }

    await mount(
      <>
        <Primary />
        <Sibling />
      </>
    );

    // 2 initial mounts -> 2 calls
    expect(mockGetMyProfile).toHaveBeenCalledTimes(2);
    mockGetMyProfile.mockClear();

    await act(async () => {
      await primaryApi.updateProfilePicture(new File(['img'], 'a.png', { type: 'image/png' }));
    });

    // Primary refetches once + Sibling refetches once = 2 total (NOT 3 from primary double-fetching itself)
    expect(mockGetMyProfile).toHaveBeenCalledTimes(2);
  });

  it('updateProfile allows originating hook recovery fetch when the initial post-mutation GET fails', async () => {
    mockGetMyProfile.mockResolvedValueOnce({ full_name: 'Alice', picture: '/p1.png' });
    mockUpdateProfile.mockResolvedValue({ full_name: 'Alice Updated' });

    let primaryApi;
    function Primary() {
      primaryApi = useProfileDetails();
      return null;
    }

    await mount(<Primary />);
    expect(mockGetMyProfile).toHaveBeenCalledTimes(1);
    mockGetMyProfile.mockClear();

    // First post-mutation GET fails; self-event retry succeeds and recovers profile
    mockGetMyProfile
      .mockRejectedValueOnce(new Error('Transient failure'))
      .mockResolvedValueOnce({ full_name: 'Alice Updated', picture: '/p1.png' });

    await act(async () => {
      await primaryApi.updateProfile({ full_name: 'Alice Updated' });
    });

    expect(mockGetMyProfile).toHaveBeenCalledTimes(2);
    expect(primaryApi.profile?.full_name).toBe('Alice Updated');
    expect(primaryApi.hasError).toBe(false);
  });

  it('renders dark-mode-safe cards (no hardcoded bg-white) and does not fabricate Active when employee_status is absent', async () => {
    mockGetMyProfile.mockResolvedValue({
      full_name: 'Bob',
      employee_id: 'EMP-10',
      employee_status: null,
      picture: null,
    });

    const el = await mount(<MyProfilePage />);

    const cards = Array.from(el.querySelectorAll('.card'));
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((c) => !c.classList.contains('bg-white'))).toBe(true);
    expect(el.textContent).not.toContain('Active');
  });

  it('revokes object URL created during avatar preview upload', async () => {
    mockGetMyProfile.mockResolvedValue({ full_name: 'Alice', picture: '/p1.png' });
    mockUpdateProfilePicture.mockResolvedValue({ picture: '/p2.png' });

    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const createSpy = vi.fn().mockReturnValue('blob:mock-avatar-1');
    const revokeSpy = vi.fn();
    URL.createObjectURL = createSpy;
    URL.revokeObjectURL = revokeSpy;

    try {
      const el = await mount(<MyProfilePage />);
      const fileInput = el.querySelector('input[type="file"]');
      const file = new File(['abc'], 'photo.png', { type: 'image/png' });

      await act(async () => {
        Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      });

      await unmount();
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(revokeSpy).toHaveBeenCalledWith('blob:mock-avatar-1');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });
});

describe('D1-04: Notifications hasUnread pagination fix', () => {
  it('sets hasUnread=true when totalUnreadCount > 0 even if current page rows are all read', async () => {
    mockNotificationContextValue = {
      allNotifications: [{ id: 1, read: true, notification: { title: 'Old' } }],
      allNotificationsData: { count: 25, total_pages: 2 },
      unreadNotifications: [],
      unreadNotificationsData: { count: 3, total_pages: 1 },
      unreadCount: 3,
      loading: false,
      fetchNotificationsWS: mockFetchNotificationsWS,
      markAsRead: mockMarkAsRead,
    };

    const el = await mount(<AllNotificationsPage />);
    const filters = el.querySelector('[data-testid="notification-filters"]');
    expect(filters?.getAttribute('data-has-unread')).toBe('true');
  });
});

describe('D1-05: PDF preview proxy cookie TTL', () => {
  it('sets Max-Age=300 on the HttpOnly ticket cookie', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { 'content-disposition': 'inline; filename="sample.pdf"' },
        })
      )
    );

    const formData = new FormData();
    formData.set('source', 'voucher');
    formData.set('id', '42');
    formData.set('token', 'test-token');

    const req = {
      url: 'http://localhost:3000/api/pdf-preview',
      formData: async () => formData,
    };

    const res = await pdfPreviewPost(req);
    expect(res.status).toBe(303);
    const setCookie = res.headers.get('Set-Cookie') || '';
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Strict');
    expect(setCookie).toContain('Max-Age=300');
  });
});
