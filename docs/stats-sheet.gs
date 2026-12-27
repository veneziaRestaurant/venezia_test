/**
 * Venezia – anonyme Statistik ins Google Sheet + Lese-Schnittstelle fürs Dashboard.
 *
 * Diese Datei gehört NICHT zum Website-Build. Sie wird einmalig in den
 * Apps-Script-Editor des Google Sheets kopiert (Erweiterungen → Apps Script).
 *
 * 1) SCHREIBEN (Website): Beim Absenden einer Reservierung/Bestellung schickt die
 *    Website einen kleinen JSON-Text – OHNE Name, Telefon oder Notiz. Hier wird
 *    daraus eine Zeile angehängt.
 * 2) LESEN (Dashboard): Das Dashboard schickt {action:"dashboard", key:"…"} und
 *    bekommt alle Zeilen als JSON – aber nur mit dem richtigen Schlüssel.
 * 3) LÖSCHEN (Dashboard): {action:"delete", key, row, received} löscht eine Zeile,
 *    z. B. einen Test-Eintrag. Der Zeitstempel muss passen – so wird nie die falsche Zeile gelöscht.
 *
 * Einrichtung:
 *  1. Diesen Inhalt in den Apps-Script-Editor einfügen und speichern.
 *  2. Oben die Funktion „schluesselErzeugen“ auswählen → Ausführen → Zugriff erlauben.
 *     Der Dashboard-Schlüssel steht danach im Ausführungsprotokoll (unten).
 *  3. Bereitstellen → Neue Bereitstellung → Web-App, „Ausführen als: Ich", „Zugriff: Jeder".
 *  4. Die /exec-URL in den Website-Admin (📊 Statistik-Tabelle) und ins Dashboard eintragen.
 *  Nach jeder Änderung an diesem Skript: Bereitstellen → Bereitstellungen verwalten →
 *  Bearbeiten (Stift) → Version „Neue Version" → Bereitstellen. Die URL bleibt gleich.
 */

var MAX_LEN = 300; // Schutz vor übergroßen Feldern
var HEADER = ['Empfangen', 'Typ', 'Datum', 'Uhrzeit', 'Gerichte', 'Summe', 'Personen', 'Art', 'Sprache', 'DatumISO'];

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    var d = JSON.parse(raw);

    if (d.action === 'dashboard') return dashboard(d.key);
    if (d.action === 'delete') return removeRow(d.key, d.row, d.received);

    // Honeypot: ist dieses Feld gefüllt, war es vermutlich ein Bot → ignorieren.
    if (d.hp) return ok();

    var type = clean(d.type);
    // Nur erwartete Vorgangsarten zulassen.
    if (type !== 'Reservierung' && type !== 'Bestellung') return ok();

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    ensureHeader(sheet);
    var iso = /^\d{4}-\d{2}-\d{2}$/.test(String(d.iso)) ? String(d.iso) : '';
    var persons = /^\d{1,3}$/.test(String(d.persons)) ? Number(d.persons) : '';
    var mode = ['table', 'pickup', 'dinein'].indexOf(String(d.mode)) >= 0 ? String(d.mode) : '';
    // Das Apostroph verhindert, dass Google Sheets Datum/Uhrzeit eigenmächtig umwandelt.
    sheet.appendRow([
      new Date(),             // Empfangen (Server-Zeitstempel)
      type,                   // Typ
      "'" + clean(d.date),    // Datum (Text in der Sprache des Gastes)
      "'" + clean(d.time),    // Uhrzeit
      clean(d.items),         // Gerichte (nur bei Bestellung)
      clean(d.total),         // Summe (nur bei Bestellung)
      persons,                // Personen
      mode,                   // Art: table | pickup | dinein
      clean(d.lang).slice(0, 10), // Sprache der Seite
      iso ? "'" + iso : ''    // DatumISO (für das Dashboard)
    ]);
    return ok();
  } catch (err) {
    // Fehler nie nach außen geben – die Website liest die Antwort ohnehin nicht.
    return ok();
  }
}

// Optionaler GET: zeigt nur, dass die WebApp läuft (keine Daten).
function doGet() {
  return ContentService.createTextOutput('ok').setMimeType(ContentService.MimeType.TEXT);
}

/** Liefert alle Zeilen als JSON – nur mit gültigem Dashboard-Schlüssel. */
function dashboard(key) {
  if (!validKey(key)) return json({ ok: false, error: 'key' });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheets()[0];
  var tz = ss.getSpreadsheetTimeZone();
  var range = sheet.getDataRange();
  var values = range.getValues();
  var shown = range.getDisplayValues();
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var v = values[i], s = shown[i];
    if (!v[0] && !v[1]) continue;
    rows.push({
      row: i + 1, // Zeilennummer im Sheet (für das Löschen)
      received: v[0] instanceof Date ? v[0].toISOString() : String(s[0]),
      type: String(v[1]),
      // Hat Sheets den Text früher in ein Datum umgewandelt, liefern wir YYYY-MM-DD.
      date: v[2] instanceof Date ? Utilities.formatDate(v[2], tz, 'yyyy-MM-dd') : String(s[2]),
      time: String(s[3]),
      items: String(s[4]),
      total: String(s[5]),
      persons: String(s[6] || ''),
      mode: String(s[7] || ''),
      lang: String(s[8] || ''),
      iso: v[9] instanceof Date ? Utilities.formatDate(v[9], tz, 'yyyy-MM-dd') : String(s[9] || '')
    });
  }
  return json({ ok: true, timezone: tz, generated: new Date().toISOString(), rows: rows });
}

/** Löscht eine Zeile – nur wenn Schlüssel UND Eingangszeitpunkt übereinstimmen. */
function removeRow(key, row, received) {
  if (!validKey(key)) return json({ ok: false, error: 'key' });
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var n = Number(row);
    if (!(n >= 2 && n <= sheet.getLastRow())) return json({ ok: false, error: 'gone' });
    var v = sheet.getRange(n, 1).getValue();
    var stamp = v instanceof Date ? v.toISOString() : String(sheet.getRange(n, 1).getDisplayValue());
    if (stamp !== String(received)) return json({ ok: false, error: 'moved' }); // Tabelle hat sich verändert
    sheet.deleteRow(n);
    return json({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function validKey(key) {
  var expected = PropertiesService.getScriptProperties().getProperty('DASHBOARD_KEY');
  if (expected && String(key || '') === expected) return true;
  Utilities.sleep(800); // bremst Rateversuche
  return false;
}

/** Einmal im Editor ausführen: erzeugt den Dashboard-Schlüssel und zeigt ihn im Protokoll. */
function schluesselErzeugen() {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('DASHBOARD_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    props.setProperty('DASHBOARD_KEY', key);
  }
  Logger.log('Dashboard-Schlüssel: ' + key);
}

/** Bei Bedarf ausführen: macht den alten Schlüssel ungültig und erzeugt einen neuen. */
function schluesselErneuern() {
  PropertiesService.getScriptProperties().deleteProperty('DASHBOARD_KEY');
  schluesselErzeugen();
}

function ensureHeader(sheet) {
  var width = HEADER.length;
  var current = sheet.getRange(1, 1, 1, width).getValues()[0];
  if (String(current[width - 1]) !== HEADER[width - 1]) sheet.getRange(1, 1, 1, width).setValues([HEADER]);
}

function clean(v) {
  return String(v == null ? '' : v).slice(0, MAX_LEN);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ok() {
  return ContentService.createTextOutput('ok').setMimeType(ContentService.MimeType.TEXT);
}
