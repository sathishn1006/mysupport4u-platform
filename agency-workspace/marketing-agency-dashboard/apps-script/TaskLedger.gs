/**
 * MySupport4U Task Ledger endpoint.
 * Configure SPREADSHEET_ID, SHEET_TAB, and SHARED_SECRET in Apps Script
 * Project Settings > Script properties. Do not put credentials in this file.
 * Visible task fields are stored in columns A-D. Hidden columns E-F retain
 * the stable task ID and complete task snapshot for dashboard analytics.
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
    if (operation !== 'create' && operation !== 'update') {
      return jsonResponse({ ok: false, error: 'Unsupported operation.' });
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
    var snapshotCol = column(['task snapshot']);
    if (snapshotCol >= 0 && cells[snapshotCol]) {
      try { tasks[tasks.length - 1] = Object.assign(tasks[tasks.length - 1], JSON.parse(cells[snapshotCol])); }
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
  var snapshotHeader = sheet.getMaxColumns() >= 6 ? sheet.getRange(1, 6).getDisplayValue() : '';
  if (snapshotHeader && snapshotHeader !== 'Task Snapshot') return jsonResponse({ ok:false, error:'Column F is already in use. No sheet changes were made.' });
  if (!snapshotHeader && hasColumnSixData(sheet)) return jsonResponse({ ok:false, error:'Column F contains data but has no task snapshot header. No sheet changes were made.' });
  if (idHeader && idHeader !== 'Internal Task ID') {
    return jsonResponse({ ok: false, error: 'Column E is already in use. No sheet changes were made.' });
  }
  if (!idHeader && hasColumnFiveData(sheet)) {
    return jsonResponse({ ok: false, error: 'Column E contains data but has no internal ID header. No sheet changes were made.' });
  }
  return jsonResponse({
    ok: true,
    detail: 'Apps Script endpoint can read the configured Task Ledger. No sheet cells or formatting were changed.',
    taskIdColumn: idHeader === 'Internal Task ID' ? 'present' : 'will be initialized on the first real task',
    taskSnapshotColumn: snapshotHeader === 'Task Snapshot' ? 'present' : 'will be initialized on the first real task',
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

function ensureSnapshotColumn(sheet) {
  if (sheet.getMaxColumns() < 6) sheet.insertColumnAfter(sheet.getMaxColumns());
  var header = sheet.getRange(1, 6).getDisplayValue();
  if (header && header !== 'Task Snapshot') throw new Error('Column F is already in use. No row was written.');
  if (!header && hasColumnSixData(sheet)) throw new Error('Column F contains data but has no task snapshot header. No row was written.');
  if (!header) sheet.getRange(1, 6).setValue('Task Snapshot');
  sheet.hideColumns(6);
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
  if (snapshot.length > 49000) throw new Error('Task snapshot exceeds the Google Sheets cell limit.');
  sheet.getRange(row, 1, 1, 6).setValues([[
    String(input.timestamp), String(input.agentName), String(input.taskPerformed), 'Running', String(input.taskId), snapshot
  ]]);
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
  if (snapshot.length > 49000) throw new Error('Task snapshot exceeds the Google Sheets cell limit.');
  sheet.getRange(row, 6).setValue(snapshot);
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
  if (!recipient || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(recipient)) {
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
      try { snapshot = JSON.parse(row[5] || '{}'); } catch (ignored) {}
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
