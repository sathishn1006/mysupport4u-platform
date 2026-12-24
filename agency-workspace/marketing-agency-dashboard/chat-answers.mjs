function taskCompletionTime(task) {
  return task.completedAt || task.finishedAt || task.updatedAt || task.timestamp || '';
}

function taskEmployeeNames(task) {
  const assigned = (task.assignments || [])
    .map(item => item.employeeName || item.employee)
    .filter(Boolean);
  const completed = (task.specialistResults || [])
    .filter(item => !item.status || String(item.status).toLowerCase() === 'succeeded')
    .map(item => item.employeeName || item.employee)
    .filter(Boolean);
  return [...new Set(assigned.length ? assigned : completed)];
}

export function answerLatestCompletedTask(question, tasks) {
  const q = String(question || '').toLowerCase();
  const asksLatest = /latest|most recent/.test(q);
  const asksCompleted = /completed task|task.*completed|completed.*task/.test(q);
  const asksCombinedCounts = /how many/.test(q) && /(running|completed)/.test(q);
  if (!(asksLatest && asksCompleted) && !asksCombinedCounts) return null;

  const completed = tasks.filter(task => String(task.status || '').toLowerCase() === 'completed');
  const running = tasks.filter(task => ['running', 'in progress'].includes(String(task.status || '').toLowerCase()));
  const latest = completed
    .slice()
    .sort((a, b) => {
      const aTime = Date.parse(taskCompletionTime(a)) || 0;
      const bTime = Date.parse(taskCompletionTime(b)) || 0;
      return bTime - aTime;
    })[0];

  const lines = [
    \`Saved task records: \${tasks.length}.\`,
    \`Currently running: \${running.length}.\`,
    \`Completed: \${completed.length}.\`
  ];
  if (!latest) {
    lines.push('No completed task is recorded, so there is no latest completed task to show.');
    return lines.join('\n');
  }

  lines.push('', 'Latest completed task (from saved task records):');
  lines.push(\`Task: \${latest.title || latest.description || 'Task title not recorded'}\`);
  lines.push(\`Completion date: \${taskCompletionTime(latest) || 'Not recorded'}\`);
  const employees = taskEmployeeNames(latest);
  lines.push(\`Assigned employees: \${employees.length ? employees.join(', ') : 'Not recorded'}\`);
  lines.push(\`Final status: \${latest.status || 'Not recorded'}\`);
  lines.push(\`Google Sheets sync: \${latest.sheetSyncStatus || latest.googleSheetsStatus || latest.syncStatus || 'Not recorded in the task record'}\`);
  if (latest.id) lines.push(\`Task ID: \${latest.id}\`);
  return lines.join('\n');
}
