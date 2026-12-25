/**
 * MySupport4U Task Ledger endpoint.
 * Configure SPREADSHEET_ID, SHEET_TAB, and SHARED_SECRET in Apps Script
 * Project Settings > Script properties. Do not put credentials in this file.
 * Visible task fields are stored in columns A-D. Column E stores the task ID.
 * Snapshot data is stored in either legacy column F or the existing F-I chunks.
 */
function doPost(e) {
  try {
    var input = JSON.parse(e && e.postData && e.postData.contents || '{}');
    var properties = PropertiesService.getScriptProperties();
    var expected = properties.getProperty('SHARED_SECRET') || '';
    var supplied = String(input.sharedSecret || '');
    if (expected.length < 32 || expected.length > 256 || supplied.length > 256 || !constantTimeEqual(supplied, expected)) {
      return jsonResponse({ ok: false, error: 'Unauthorized request.' });
    }

    var operation = String(input.operation || '');
    if (operation === 'validate') return validateLedger(properties);
    if (operation === 'list') return listRecords(properties);
    if (operation !== 'create' && operation !== 'update' && operation !== 'delete') {
      return jsonResponse({ ok: false, error: 'Unsupported operation.' });
    }
    if (operation === 'delete') {
      var deleteId = String(input.taskId || '');
      if (!/^[a-f0-9-]{36}$/i.test(deleteId)) throw new Error('Task ID is missing or invalid.');
      var deleteLock = LockService.getScriptLock();
      deleteLock.waitLock(10000);
      try {
        var deleteSheet = openLedger(properties);
        ensureTaskIdColumn(deleteSheet);
        var deleteRow = findTaskRow(deleteSheet, deleteId);
        if (!deleteRow) throw new Error('Task was not found in the Google Sheets ledger.');
        deleteSheet.deleteRow(deleteRow);
        return jsonResponse({ ok: true, detail: 'Task row permanently deleted from the Task Ledger.' });
      } finally {
        deleteLock.releaseLock();
      }
    }

    validateTask(input, operation);
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = openLedger(properties);
      ensureTaskIdColumn(sheet);
      ensureSnapshotColumn(sheet);
      return operation === 'create' ? createRecord(sheet, input) : updateRecord(sheet, input);
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return jsonResponse({ ok: false, error: safeError(error) });
  }
}


function listRecords(properties) {
  var sheet = openLedger(properties);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return jsonResponse({ ok: true, tasks: [] });

  var lastColumn = sheet.getLastColumn();
  var values = sheet.getRange(1, 1, lastRow, lastColumn).getDisplayValues();
  var headers = values[0].map(function (value) { return String(value || '').trim().toLowerCase(); });
  function column(names) {
    for (var i = 0; i < names.length; i++) {
      var index = headers.indexOf(names[i].toLowerCase());
      if (index >= 0) return index;
    }
    return -1;
  }
  var timestampCol = column(['timestamp', 'date']);
  var agentCol = column(['agent name', 'employee name', 'employee']);
  var taskCol = column(['task performed', 'task', 'task description']);
  var statusCol = column(['output status', 'status']);
  var idCol = column(['internal task id', 'task id', 'taskid']);
  var detailCol = column(['execution detail', 'details', 'execution notes']);
  if (timestampCol < 0 || agentCol < 0 || taskCol < 0 || statusCol < 0) {
    throw new Error('Task Ledger is missing one or more required columns.');
  }

  var tasks = [];
  for (var row = 1; row < values.length; row++) {
    var cells = values[row];
    if (!cells[taskCol] && !cells[agentCol]) continue;
    tasks.push({
      rowNumber: row + 1,
      timestamp: cells[timestampCol] || '',
      agentName: cells[agentCol] || 'AI employee',
      taskPerformed: cells[taskCol] || 'Task recorded',
      outputStatus: cells[statusCol] || 'Recorded',
      taskId: idCol >= 0 && cells[idCol] ? cells[idCol] : 'ledger-row-' + (row + 1),
      executionDetail: detailCol >= 0 ? cells[detailCol] || '' : ''
    });
    var snapshotText = readSnapshotFromCells(cells, headers);
    if (snapshotText) {
      try { tasks[tasks.length - 1] = Object.assign(tasks[tasks.length - 1], JSON.parse(snapshotText)); }
      catch (ignored) { tasks[tasks.length - 1].snapshotWarning = 'Saved task snapshot could not be parsed.'; }
    }
  }
  tasks.reverse();
  return jsonResponse({ ok: true, tasks: tasks, detail: 'Task history loaded from the Google Sheets ledger.' });
}

function validateLedger(properties) {
  var sheet = openLedger(properties);
  var headers = sheet.getRange(1, 1, 1, 4).getDisplayValues()[0];
  var expected = ['Timestamp', 'Agent Name', 'Task Performed', 'Output Status'];
  for (var i = 0; i < expected.length; i++) {
    if (headers[i] !== expected[i]) {
      return jsonResponse({ ok: false, error: 'Task Ledger headers do not match the required four visible columns.' });
    }
  }
  var idHeader = sheet.getMaxColumns() >= 5 ? sheet.getRange(1, 5).getDisplayValue() : '';
  var snapshotLayout = getSnapshotLayout(sheet);
  if (!snapshotLayout.ok) return jsonResponse({ ok:false, error:snapshotLayout.error });
  if (idHeader && idHeader !== 'Internal Task ID') {
    return jsonResponse({ ok: false, error: 'Column E is already in use. No sheet changes were made.' });
  }
  if (!idHeader && hasColumnFiveData(sheet)) {
    return jsonResponse({ ok: false, error: 'Column E contains data but has no internal ID header. No sheet changes were made.' });
  }
  return jsonResponse({
    ok: true,
    detail: 'Apps Script endpoint can read the configured Task Ledger. Existing snapshot columns F-I are recognised; no sheet cells or formatting were changed.',
    taskIdColumn: idHeader === 'Internal Task ID' ? 'present' : 'will be initialized on the first real task',
    taskSnapshotColumn: snapshotLayout.mode,
    dailyEmail: { recipientConfigured: Boolean(properties.getProperty('BOSS_EMAIL')), triggerInstalled: ScriptApp.getProjectTriggers().some(function(t){ return t.getHandlerFunction() === 'sendDailyAgencySummary'; }) }
  });
}

function openLedger(properties) {
  var spreadsheetId = properties.getProperty('SPREADSHEET_ID');
  var tabName = properties.getProperty('SHEET_TAB');
  if (!spreadsheetId || !tabName) throw new Error('SPREADSHEET_ID or SHEET_TAB is missing in Script Properties.');
  var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  var sheet = spreadsheet.getSheetByName(tabName);
  if (!sheet) throw new Error('Configured sheet tab was not found.');
  return sheet;
}

function validateTask(input, operation) {
  if (!/^[a-f0-9-]{36}$/i.test(String(input.taskId || ''))) throw new Error('Task ID is missing or invalid.');
  if (!String(input.timestamp || '') || !String(input.agentName || '').trim() || !String(input.taskPerformed || '').trim()) {
    throw new Error('Timestamp, agent name, and task description are required.');
  }
  if (String(input.agentName).length > 200 || String(input.taskPerformed).length > 4000) throw new Error('Task fields exceed the allowed length.');
  if (operation === 'create' && input.outputStatus !== 'Running') throw new Error('A task row can only be created when its status is Running.');
  if (operation === 'update' && !['Completed', 'Partially completed', 'Failed', 'Blocked'].includes(String(input.outputStatus || ''))) {
    throw new Error('Final status must be Completed, Partially completed, Failed, or Blocked.');
  }
}

function ensureTaskIdColumn(sheet) {
  var expected = ['Timestamp', 'Agent Name', 'Task Performed', 'Output Status'];
  var headers = sheet.getRange(1, 1, 1, 4).getDisplayValues()[0];
  for (var i = 0; i < expected.length; i++) {
    if (headers[i] !== expected[i]) throw new Error('Task Ledger headers do not match. No row was written.');
  }
  if (sheet.getMaxColumns() < 5) sheet.insertColumnAfter(sheet.getMaxColumns());
  var header = sheet.getRange(1, 5).getDisplayValue();
  if (header && header !== 'Internal Task ID') throw new Error('Column E is already in use. No row was written.');
  if (!header && hasColumnFiveData(sheet)) throw new Error('Column E contains data but has no internal ID header. No row was written.');
  if (!header) sheet.getRange(1, 5).setValue('Internal Task ID');
  sheet.hideColumns(5);
}

function getSnapshotLayout(sheet) {
  var maxColumns = sheet.getMaxColumns();
  var headers = maxColumns >= 9 ? sheet.getRange(1, 6, 1, 4).getDisplayValues()[0] : [];
  var expectedChunks = ['Task Snapshot 1', 'Task Snapshot 2', 'Task Snapshot 3', 'Task Snapshot 4'];
  if (headers.length === 4 && expectedChunks.every(function(h, i) { return String(headers[i] || '').trim() === h; })) {
    return { ok: true, mode: 'existing four-column snapshot layout (F-I)', columns: [6, 7, 8, 9] };
  }
  var header = maxColumns >= 6 ? String(sheet.getRange(1, 6).getDisplayValue() || '').trim() : '';
  if (header === 'Task Snapshot') return { ok: true, mode: 'legacy single-column snapshot (F)', columns: [6] };
  if (!header && !hasColumnSixData(sheet)) return { ok: true, mode: 'will initialize a single snapshot column on first task', columns: [6] };
  return { ok: false, error: 'Snapshot columns F-I have an unrecognised layout. No sheet changes were made.' };
}

function ensureSnapshotColumn(sheet) {
  var layout = getSnapshotLayout(sheet);
  if (!layout.ok) throw new Error(layout.error);
  if (layout.columns.length === 4) return;
  if (sheet.getMaxColumns() < 6) sheet.insertColumnsAfter(sheet.getMaxColumns(), 6 - sheet.getMaxColumns());
  var header = String(sheet.getRange(1, 6).getDisplayValue() || '').trim();
  if (!header) sheet.getRange(1, 6).setValue('Task Snapshot');
  sheet.hideColumns(6);
}

function writeSnapshot(sheet, row, snapshot) {
  var layout = getSnapshotLayout(sheet);
  if (!layout.ok) throw new Error(layout.error);
  if (snapshot.length > 190000) throw new Error('Task snapshot exceeds the supported four-cell storage limit.');
  if (layout.columns.length === 4) {
    var chunks = [snapshot.slice(0, 45000), snapshot.slice(45000, 90000), snapshot.slice(90000, 135000), snapshot.slice(135000, 180000)];
    sheet.getRange(row, 6, 1, 4).setValues([chunks]);
  } else {
    if (snapshot.length > 49000) throw new Error('Task snapshot exceeds the Google Sheets single-cell limit.');
    sheet.getRange(row, 6).setValue(snapshot);
  }
}

function readSnapshotFromCells(cells, headers) {
  var start = headers.indexOf('task snapshot 1');
  if (start >= 0 && headers[start + 1] === 'task snapshot 2' && headers[start + 2] === 'task snapshot 3' && headers[start + 3] === 'task snapshot 4') {
    return cells.slice(start, start + 4).join('');
  }
  var legacy = headers.indexOf('task snapshot');
  return legacy >= 0 ? String(cells[legacy] || '') : '';
}

function hasColumnSixData(sheet) {
  if (sheet.getMaxColumns() < 6 || sheet.getLastRow() < 2) return false;
  return sheet.getRange(2, 6, sheet.getLastRow() - 1, 1).getDisplayValues().some(function (row) { return row[0] !== ''; });
}

function hasColumnFiveData(sheet) {
  if (sheet.getMaxColumns() < 5 || sheet.getLastRow() < 2) return false;
  return sheet.getRange(2, 5, sheet.getLastRow() - 1, 1).getDisplayValues().some(function (row) { return row[0] !== ''; });
}

function findTaskRow(sheet, taskId) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  var found = sheet.getRange(2, 5, lastRow - 1, 1)
    .createTextFinder(taskId).matchEntireCell(true).findNext();
  return found ? found.getRow() : 0;
}

function createRecord(sheet, input) {
  var existingRow = findTaskRow(sheet, input.taskId);
  if (existingRow) {
    var existing = sheet.getRange(existingRow, 1, 1, 4).getDisplayValues()[0];
    if (existing[1] !== input.agentName || existing[2] !== input.taskPerformed) {
      throw new Error('Task ID already exists with different task details.');
    }
    return jsonResponse({ ok: true, duplicate: true, row: existingRow, detail: 'Existing task row reused. No duplicate was added.' });
  }
  var row = Math.max(sheet.getLastRow() + 1, 2);
  var snapshot = JSON.stringify(input.taskSnapshot || {});
  var layout = getSnapshotLayout(sheet);
  if (!layout.ok) throw new Error(layout.error);
  if (layout.columns.length === 4) {
    var chunks = [snapshot.slice(0,45000),snapshot.slice(45000,90000),snapshot.slice(90000,135000),snapshot.slice(135000,180000)];
    sheet.getRange(row, 1, 1, 9).setValues([[
      String(input.timestamp), String(input.agentName), String(input.taskPerformed), 'Running', String(input.taskId),
      chunks[0], chunks[1], chunks[2], chunks[3]
    ]]);
  } else {
    if (snapshot.length > 49000) throw new Error('Task snapshot exceeds the Google Sheets single-cell limit.');
    sheet.getRange(row, 1, 1, 6).setValues([[
      String(input.timestamp), String(input.agentName), String(input.taskPerformed), 'Running', String(input.taskId), snapshot
    ]]);
  }
  return jsonResponse({ ok: true, duplicate: false, row: row, detail: 'Task row created.' });
}

function updateRecord(sheet, input) {
  var row = findTaskRow(sheet, input.taskId);
  if (!row) throw new Error('Task row was not found. No new row was created.');
  var existing = sheet.getRange(row, 1, 1, 4).getDisplayValues()[0];
  if (existing[1] !== input.agentName || existing[2] !== input.taskPerformed) {
    throw new Error('Task ID and task details do not match the existing row.');
  }
  sheet.getRange(row, 4).setValue(String(input.outputStatus));
  var snapshot = JSON.stringify(input.taskSnapshot || {});
  writeSnapshot(sheet, row, snapshot);
  return jsonResponse({ ok: true, row: row, detail: 'Existing task row updated.' });
}

function constantTimeEqual(left, right) {
  var leftHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, left, Utilities.Charset.UTF_8);
  var rightHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, right, Utilities.Charset.UTF_8);
  var mismatch = left.length === right.length ? 0 : 1;
  for (var i = 0; i < leftHash.length; i++) mismatch |= (leftHash[i] ^ rightHash[i]);
  return mismatch === 0;
}

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function safeError(error) {
  var message = String(error && error.message || 'Request failed.');
  return message.slice(0, 240);
}


/**
 * Run once manually after setting BOSS_EMAIL in Script Properties.
 * Installs one daily trigger; repeated runs replace the previous trigger.
 */
function installDailyEmailTrigger() {
  var props = PropertiesService.getScriptProperties();
  var recipient = String(props.getProperty('BOSS_EMAIL') || '').trim();
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new Error('Set a valid BOSS_EMAIL in Script Properties first.');
  }
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'sendDailyAgencySummary') ScriptApp.deleteTrigger(trigger);
  });
  var hour = Number(props.getProperty('DAILY_EMAIL_HOUR') || 8);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) hour = 8;
  ScriptApp.newTrigger('sendDailyAgencySummary').timeBased().everyDays(1).atHour(hour).create();
  return 'Daily agency summary trigger installed.';
}

function sendDailyAgencySummary() {
  var props = PropertiesService.getScriptProperties();
  var recipient = String(props.getProperty('BOSS_EMAIL') || '').trim();
  if (!recipient) throw new Error('BOSS_EMAIL is not configured.');
  var sheet = openLedger(props);
  var lastRow = sheet.getLastRow();
  var records = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, Math.max(6, sheet.getLastColumn())).getDisplayValues();
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var todayTasks = [];
  records.forEach(function(row) {
    var date = String(row[0] || '').slice(0,10);
    if (date === today) {
      var snapshot = {};
      try {
        var rowHeaders = sheet.getRange(1, 1, 1, Math.max(6, sheet.getLastColumn())).getDisplayValues()[0].map(function(v){ return String(v || '').trim().toLowerCase(); });
        var snapshotText = readSnapshotFromCells(row, rowHeaders);
        snapshot = JSON.parse(snapshotText || '{}');
      } catch (ignored) {}
      todayTasks.push({ agent: row[1], task: row[2], status: row[3], snapshot: snapshot });
    }
  });
  var counts = { Completed:0, Running:0, Blocked:0, Failed:0, 'Partially completed':0 };
  todayTasks.forEach(function(item) { if (counts[item.status] !== undefined) counts[item.status]++; });
  var body = [
    'MySupport4U AI Marketing Agency — Daily status',
    'Date: ' + today,
    'Tasks recorded today: ' + todayTasks.length,
    'Completed: ' + counts.Completed,
    'In progress: ' + counts.Running,
    'Blocked: ' + counts.Blocked,
    'Partially completed: ' + counts['Partially completed'],
    'Failed: ' + counts.Failed,
    '',
    'Task details:',
    todayTasks.length ? todayTasks.map(function(item) {
      return '- ' + item.agent + ' | ' + item.status + ' | ' + item.task;
    }).join('\\n') : 'No tasks were recorded today.',
    '',
    'This email is generated from the connected Task Ledger. Missing structured KPI data is not estimated.'
  ].join('\\n');
  MailApp.sendEmail(recipient, 'MySupport4U daily agency report — ' + today, body);
  return 'Daily report sent to configured Boss email.';
}
