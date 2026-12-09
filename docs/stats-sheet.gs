/**
 * Venezia – anonyme Statistik ins Google Sheet.
 *
 * Diese Datei gehört NICHT zum Website-Build. Sie wird einmalig in den
 * Apps-Script-Editor des Google Sheets kopiert (Erweiterungen → Apps Script).
 *
 * Die Website schickt beim Absenden einer Reservierung/Bestellung einen
 * kleinen JSON-Text (ohne Name, Telefon oder Notiz). Hier wird daraus eine
 * Zeile angehängt. Es werden ausschließlich anonyme Daten gespeichert.
 *
 * Einrichtung:
 *  1. Sheet-Kopfzeile (Zeile 1): Empfangen | Typ | Datum | Uhrzeit | Gerichte | Summe
 *  2. Bereitstellen → Als Web-App → „Ausführen als: ich", „Zugriff: Jeder".
 *  3. Die /exec-URL in den Admin (📊 Statistik-Tabelle) bzw. site.json "statsUrl" eintragen.
 */

var MAX_LEN = 300; // Schutz vor übergroßen Feldern

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    var d = JSON.parse(raw);

    // Honeypot: ist dieses Feld gefüllt, war es vermutlich ein Bot → ignorieren.
    if (d.hp) return ok();

    var type = clean(d.type);
    // Nur erwartete Vorgangsarten zulassen.
    if (type !== 'Reservierung' && type !== 'Bestellung') return ok();

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    sheet.appendRow([
      new Date(),        // Empfangen (Server-Zeitstempel)
      type,              // Typ
      clean(d.date),     // Datum (vom Gast gewählt)
      clean(d.time),     // Uhrzeit
      clean(d.items),    // Gerichte (nur bei Bestellung)
      clean(d.total)     // Summe (nur bei Bestellung)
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

function clean(v) {
  return String(v == null ? '' : v).slice(0, MAX_LEN);
}

function ok() {
  return ContentService.createTextOutput('ok').setMimeType(ContentService.MimeType.TEXT);
}
