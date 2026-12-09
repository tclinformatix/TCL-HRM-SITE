import { apiEndpoints } from '@/utils/api';
import { secureTokenManager } from '@/utils/secureTokenManager';

/**
 * Low-level JSON POST helper for public & forced-change auth endpoints.
 *
 * Unlike `http` (`authenticatedFetch`), public auth calls intentionally do NOT
 * trigger silent JWT refresh or redirect-to-login on HTTP 401 — because a 401
 * during sign-in or forced password change carries actionable domain status
 * (`Email not verified`, `Invalid credentials`, wrong current password).
 */
async function postAuthJson(url, body, { credentials, withBearer = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (withBearer) {
    const token = secureTokenManager.getToken('access_token');
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    method: 'POST',
    ...(credentials ? { credentials } : {}),
    headers,
    body: JSON.stringify(body),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  return { ok: response.ok, status: response.status, data };
}

export const authApi = {
  login: (payload) =>
    postAuthJson(apiEndpoints.auth.login, payload, { credentials: 'include' }),

  signup: (payload) =>
    postAuthJson(apiEndpoints.auth.signup, payload),

  verifyEmail: (payload) =>
    postAuthJson(apiEndpoints.auth.verifyEmail, payload),

  resendVerification: (payload) =>
    postAuthJson(apiEndpoints.auth.resendVerification, payload),

  requestPasswordReset: (payload) =>
    postAuthJson(apiEndpoints.auth.passwordResetRequest, payload),

  confirmPasswordReset: (payload) =>
    postAuthJson(apiEndpoints.auth.passwordResetConfirm, payload),

  changePassword: (payload) =>
    postAuthJson(
      apiEndpoints.auth.login.replace('/login/', '/change-password/'),
      payload,
      { credentials: 'include', withBearer: true }
    ),
};

export default authApi;
