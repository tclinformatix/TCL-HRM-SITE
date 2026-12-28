/**
 * Sign-in tokens for browser tests whose server answers are faked. No server accepts them.
 *
 * They are built while the test runs, so no token is written in the code: the secret scan cannot
 * tell a made-up token from a real one.
 */
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

const fakeToken = (userId, employeeId, username, name, isSuperUser, signature) =>
  [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({
      user_id: userId,
      employee_id: employeeId,
      username,
      name,
      email: `${username}@tcl.com`,
      super_user: isSuperUser,
      is_superuser: isSuperUser,
      iat: 1700000000,
      exp: 2524608400, // 2050
    }),
    signature,
  ].join('.');

export const FAKE_ADMIN_TOKEN = fakeToken(1, 'TCL10001', 'admin', 'Super Admin', true, 'e2e_mock_signature_for_playwright');
export const FAKE_VIEWER_TOKEN = fakeToken(2, 'TCL10099', 'viewer', 'Read Only User', false, 'e2e_mock_signature_readonly');
