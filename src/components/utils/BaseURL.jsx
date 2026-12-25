// On a dev network, HRM follows the host the app was opened from.
//
// The refresh token is a SameSite=Lax cookie, which the browser only stores
// and sends between pages and APIs of the same site. Opening the app at
// localhost:3000 while HRM is configured as 192.168.x.x:8000 (or the other way
// round) makes them different sites: the cookie never arrives, every refresh
// fails, and the user is signed out whenever the 30-minute access token runs
// out or a new tab opens. Only loopback/private addresses are rewritten, so a
// real hostname (production) is never touched. Set
// NEXT_PUBLIC_BACKEND_API_FOLLOW_HOST=false to pin the configured address.
const LOCAL_HOST = /^(localhost|127(\.\d{1,3}){3}|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})$/;

const followPageHost = (url) => {
  if (typeof window === 'undefined' || !window.location?.hostname) return url;
  if (process.env.NEXT_PUBLIC_BACKEND_API_FOLLOW_HOST === 'false') return url;
  try {
    const parsed = new URL(url);
    const pageHost = window.location.hostname;
    if (parsed.hostname === pageHost || !LOCAL_HOST.test(parsed.hostname) || !LOCAL_HOST.test(pageHost)) {
      return url;
    }
    parsed.hostname = pageHost;
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch (e) {
    return url;
  }
};

const BaseURL = followPageHost(
  process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.BACKEND_API_URL || 'http://192.168.11.93:8000',
);

export default BaseURL;

export const ERP_BASE_URL = followPageHost(
  process.env.NEXT_PUBLIC_BACKEND_ERP_API_URL || process.env.BACKEND_ERP_API_URL || 'http://192.168.11.93:4000',
);

// Nexora AI is a separate microservice on its own port, deployed and scaled
// independently, so the browser has to be told where to find it. A pinned
// address only ever works from one place: `127.0.0.1:8100` means "the machine
// the browser is running on", so opening the app by LAN IP from a phone or a
// second laptop sends the chat at *that device* rather than at the server.
//
// In order of preference:
//   1. NEXT_PUBLIC_NEXORA_AI_API_URL when set. Production needs this -- there
//      the assistant has its own hostname, not a port on this one.
//   2. Whatever host the app itself was opened from. Browse via localhost and
//      it stays localhost; browse via 192.168.x.x and it follows along.
//   3. Loopback, for server rendering, where there is no location to read.
//
// Resolved on each call rather than once at import, because during server
// rendering step 2 is unavailable and a module-level constant would bake the
// step 3 fallback into every later call from the browser.
const NEXORA_AI_PORT = process.env.NEXT_PUBLIC_NEXORA_AI_API_PORT || '8100';

export const getNexoraAiBaseUrl = () => {
  const configured = process.env.NEXT_PUBLIC_NEXORA_AI_API_URL;
  if (configured) return configured.replace(/\/+$/, '');

  if (typeof window !== 'undefined' && window.location?.hostname) {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:${NEXORA_AI_PORT}`;
  }

  return `http://127.0.0.1:${NEXORA_AI_PORT}`;
};
