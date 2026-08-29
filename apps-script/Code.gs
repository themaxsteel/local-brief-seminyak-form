/**
 * The Local Brief: Seminyak — registration endpoint.
 *
 * Receives a JSON POST from dist/index.html and appends one row to the
 * bound spreadsheet. Deployed as a Web App with:
 *   Execute as:  Me
 *   Who has access: Anyone
 *
 * "Anyone" is required — visitors are not signed in to Google. It exposes
 * the /exec URL, which is why the checks below exist.
 */

// Tab inside the spreadsheet. Created automatically if missing.
var SHEET_NAME = 'Registrations';

// A form this long cannot honestly be completed faster than this.
// Enforced server-side; the client sends its own elapsed time, which is
// spoofable, so treat this as a filter for lazy bots, not a guarantee.
var MIN_FILL_SECONDS = 3;

// Apps Script does not expose the caller's IP address, so per-visitor rate
// limiting is not possible here. What we can do is cap the total volume
// across all callers, which is what actually stops a script hammering the
// endpoint. Genuine traffic for a 50-seat event will never come close.
var FLOOD_MAX_PER_MINUTE = 15;

var HEADERS = [
  'Timestamp', 'Full Name', 'Job Title', 'WhatsApp', 'Email',
  'Property / Company', 'Property Type', 'Biggest Headache', 'Consent'
];

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: 'Empty request.' });
    }

    var d;
    try {
      d = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return json({ ok: false, error: 'Malformed request.' });
    }

    // ---- Bot filters -----------------------------------------------------
    // Honeypot: the field is off-screen, so a human never fills it.
    if (str(d.companyWebsite)) {
      // Reply as if it worked. Telling a bot it was caught only teaches it.
      return json({ ok: true });
    }
    if (Number(d.elapsed) < MIN_FILL_SECONDS) {
      return json({ ok: true });
    }
    if (isFlooding()) {
      return json({ ok: false, error: 'Too many submissions right now. Please try again in a minute.' });
    }

    // ---- Required fields (re-checked; the browser can be bypassed) -------
    var missing = [];
    if (!str(d.fullName)) { missing.push('Full Name'); }
    if (!str(d.whatsapp)) { missing.push('WhatsApp Number'); }
    if (!str(d.email)) { missing.push('Email'); }
    if (!str(d.company)) { missing.push('Property / Company Name'); }
    if (!str(d.propertyType)) { missing.push('Property Type'); }
    if (missing.length) {
      return json({ ok: false, error: 'Please complete: ' + missing.join(', ') });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str(d.email))) {
      return json({ ok: false, error: 'Please enter a valid email address.' });
    }

    // ---- Append, guarded against concurrent writes -----------------------
    // Two submissions landing together could both pass the duplicate check
    // and both append. The lock serialises check-then-write.
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) {
      return json({ ok: false, error: 'Server busy. Please try again.' });
    }

    try {
      var sheet = getSheet();
      var dupe = findDuplicate(sheet, str(d.email), str(d.whatsapp));
      if (dupe) {
        return json({
          ok: false,
          error: dupe === 'email'
            ? 'This email address is already registered.'
            : 'This WhatsApp number is already registered.'
        });
      }

      sheet.appendRow([
        new Date(),
        str(d.fullName),
        str(d.jobTitle),
        // Leading apostrophe stops Sheets turning +62812... into a number
        // and eating the leading + and any leading zero.
        "'" + str(d.whatsapp),
        str(d.email),
        str(d.company),
        str(d.propertyType),
        str(d.headache),
        str(d.consent)
      ]);
    } finally {
      lock.releaseLock();
    }

    return json({ ok: true });

  } catch (err) {
    // Never leak a stack trace to the page.
    console.error(err);
    return json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

/** Health check: open the /exec URL in a browser to confirm it is live. */
function doGet() {
  return json({ ok: true, service: 'The Local Brief: Seminyak', time: new Date().toISOString() });
}

// ---- helpers ------------------------------------------------------------

function str(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Indonesian numbers arrive as 0812…, +62812… and 62812… for the same
 * phone. Fold them all to the 62… form before comparing.
 */
function normalisePhone(v) {
  var digits = str(v).replace(/\D/g, '');
  if (digits.indexOf('0') === 0) { return '62' + digits.slice(1); }
  return digits;
}

/** Returns 'email', 'phone', or null. */
function findDuplicate(sheet, email, phone) {
  var last = sheet.getLastRow();
  if (last < 2) { return null; }

  var wantEmail = email.toLowerCase();
  var wantPhone = normalisePhone(phone);

  // Columns D (WhatsApp) and E (Email), data rows only.
  var rows = sheet.getRange(2, 4, last - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (str(rows[i][1]).toLowerCase() === wantEmail) { return 'email'; }
    if (wantPhone && normalisePhone(rows[i][0]) === wantPhone) { return 'phone'; }
  }
  return null;
}

/** Rolling one-minute counter held in the script cache. */
function isFlooding() {
  var cache = CacheService.getScriptCache();
  var key = 'rate_' + Math.floor(Date.now() / 60000);
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 120);
  return n > FLOOD_MAX_PER_MINUTE;
}
