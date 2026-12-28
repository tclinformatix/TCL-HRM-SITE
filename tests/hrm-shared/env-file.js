/**
 * Lets the browser tests use the same settings file as the system tests: tests/hrm-system-tests/.env.
 * A value already set in the shell wins. Without E2E_USERNAME, the HR account signs in.
 */
const fs = require('fs');
const path = require('path');

const FILE = path.resolve(__dirname, '../hrm-system-tests/.env');
const WANTED = ['E2E_TARGET', 'E2E_USERNAME', 'E2E_PASSWORD', 'SKIP_WEBSERVER', 'FLOW_HR_USERNAME', 'FLOW_HR_PASSWORD']; // gitleaks:allow (names of settings, no values)

function parse(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return values;
}

function loadEnvFile(file = FILE, env = process.env) {
  if (!fs.existsSync(file)) return; // CI passes everything as variables
  const values = parse(fs.readFileSync(file, 'utf8'));
  for (const key of WANTED) if (values[key] && !env[key]) env[key] = values[key];
  // the account comes as a pair, so a user id is never sent with another account's password
  if (!env.E2E_USERNAME && !env.E2E_PASSWORD && env.FLOW_HR_USERNAME) {
    env.E2E_USERNAME = env.FLOW_HR_USERNAME;
    env.E2E_PASSWORD = env.FLOW_HR_PASSWORD;
  }
}

module.exports = { loadEnvFile, parse };
