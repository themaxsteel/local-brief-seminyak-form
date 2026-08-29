/**
 * Writes dist/config.js from the APPS_SCRIPT_URL environment variable.
 *
 * Why this exists: dist/config.js is gitignored, because it holds write
 * access to the registration spreadsheet and this repo is public. That works
 * for Hostinger, where the file is uploaded by hand — but Vercel deploys from
 * Git, so a file that is not in the repo never reaches the server. This
 * regenerates it at build time from a value stored in Vercel's dashboard.
 *
 * Vercel:     Settings > Environment Variables > APPS_SCRIPT_URL
 * Hostinger:  no build step — copy config.example.js to config.js by hand.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const url = (process.env.APPS_SCRIPT_URL || '').trim();
const out = path.join(__dirname, '..', 'dist', 'config.js');

if (!url) {
  console.error(
    '\n  APPS_SCRIPT_URL is not set.\n\n' +
    '  Add it in Vercel: Settings > Environment Variables.\n' +
    '  Value is the Apps Script Web App URL, ending in /exec.\n'
  );
  // Fail the build rather than publish a form that silently cannot submit.
  process.exit(1);
}

if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
  console.error(
    '\n  APPS_SCRIPT_URL does not look like an Apps Script Web App URL.\n' +
    '  Expected: https://script.google.com/macros/s/<id>/exec\n' +
    '  Got:      ' + url + '\n'
  );
  process.exit(1);
}

fs.writeFileSync(
  out,
  '// Generated at build time by scripts/gen-config.js — do not edit.\n' +
  'window.TLB_CONFIG = ' + JSON.stringify({ endpoint: url }) + ';\n'
);

console.log('Wrote dist/config.js (endpoint ...' + url.slice(-12) + ')');
