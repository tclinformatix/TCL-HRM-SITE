/**
 * Which servers the tests use. The addresses live in one file, ../environments.json,
 * shared with the Python system tests. To add a server, add an entry there.
 *
 *   E2E_TARGET=old | new | staging | <any entry>   (default: old)
 *   E2E_BASE_URL=http://host:port                  overrides the frontend for a one-off address
 */
const TARGETS = require('../environments.json');

function target(env = process.env) {
  const name = (env.E2E_TARGET || 'old').toLowerCase();
  if (!TARGETS[name]) {
    throw new Error(`E2E_TARGET=${env.E2E_TARGET} is unknown. Use one of: ${Object.keys(TARGETS).join(', ')}.`);
  }
  return TARGETS[name];
}

const baseUrl = (env = process.env) => env.E2E_BASE_URL || env.BASE_URL || target(env).frontend;

const isLocal = (url) => ['localhost', '127.0.0.1'].includes(new URL(url).hostname);

module.exports = { TARGETS, target, baseUrl, isLocal };
