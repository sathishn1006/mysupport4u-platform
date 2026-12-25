let state = null;

const byId = id => document.getElementById(id);

const esc = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

// Improved Markdown display for AI answers
function friendlyMarkdown(value) {
  const lines = String(value ?? '')
    .replace(/\r/g, '')
    .split('\n');

  let html = '';
  let inList = false;
  let listType = '';
  let tableRows = [];

  const inline = text => esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );

  const closeList = () => {
    if (inList) {
      html += listType === 'ol' ? '</ol>' : '</ul>';
      inList = false;
      listType = '';
    }
  };

  const closeTable = () => {
    if (!tableRows.length) return;

    const rows = tableRows.filter(row =>
      !/^\s*\|?[\s:-]+\|[\s|:-]*$/.test(row)
    );

    if (rows.length) {
      html += '<div class="friendly-table-wrap"><table class="friendly-table">';

      rows.forEach((row, index) => {
        const cells = row
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(cell => cell.trim());

        const tag = index === 0 ? 'th' : 'td';

        html += '<tr>' +
          cells.map(cell => `<${tag}>${inline(cell)}</${tag}>`).join('') +
          '</tr>';
      });

      html += '</table></div>';
    }

    tableRows = [];
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      closeList();
      closeTable();
      continue;
    }

    if (line.startsWith('|') && line.includes('|', 1)) {
      closeList();
      tableRows.push(line);
      continue;
    }

    closeTable();

    if (/^[-*_]{3,}$/.test(line)) {
      closeList();
      html += '<hr>';
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);

    if (heading) {
      closeList();
      const level = heading[1].length;
      const label = heading[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const sectionClass = ({
        'verified-facts': 'result-section-verified',
        'information-supplied-by-the-client': 'result-section-supplied',
        'assumptions': 'result-section-assumptions',
        'recommendations': 'result-section-recommendations',
        'unknown-information': 'result-section-unknown',
        'missing-client-information-and-verification-limits': 'result-section-unknown',
        'cross-specialist-consistency-review': 'result-section-review',
        'specialist-execution-disclosure': 'result-section-review'
      })[label] || '';
      html += `<h${level}${sectionClass ? ` class="result-section ${sectionClass}"` : ''}>${inline(heading[2])}</h${level}>`;
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      if (!inList || listType !== 'ul') {
        closeList();
        html += '<ul>';
        inList = true;
        listType = 'ul';
      }

      html += `<li>${inline(line.replace(/^[-*+]\s+/, ''))}</li>`;
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      if (!inList || listType !== 'ol') {
        closeList();
        html += '<ol>';
        inList = true;
        listType = 'ol';
      }

      html += `<li>${inline(line.replace(/^\d+[.)]\s+/, ''))}</li>`;
      continue;
    }

    closeList();
    html += `<p>${inline(line)}</p>`;
  }

  closeList();
  closeTable();

  return html || '<p>No written result is available yet.</p>';
}

const friendlyStatus = status => ({
  Completed: 'Completed',
  Running: 'Running',
  'Awaiting clarification': 'Awaiting clarification',
  'Awaiting approval': 'Awaiting approval',
  'Partially completed': 'Partially completed',
  Pending: 'Pending',
  Failed: 'Failed'
})[status] || status || 'Status not available';

const initials = name =>
  name.split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();

const statusClass = value =>
  String(value || '').toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/(^-|-$)/g, '');

const statusPill = value =>
  `<span class="status ${statusClass(value)}">${esc(value)}</span>`;

const fmtDate = value => {
  if (!value) return 'No timestamp';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
};

const showBanner = (message, kind = 'info') => {
  const b = byId('banner');
  b.textContent = message;
  b.className = `banner ${kind}`;
  setTimeout(() => b.classList.add('hidden'), 8000);
};

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

function pageHead(kicker, title, description, button = '') {
  return `<div class="page-head"><div>
    <div class="eyebrow">${kicker}</div>
    <h1>${title}</h1>
    <p>${description}</p>
  </div>${button}</div>`;
}

function metric(label, value, note, icon) {
  return `<div class="metric">
    <div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div>
    <div class="metric-value">${value}</div>
    <div class="metric-note">${note}</div>
  </div>`;
}

function taskStatusCounts() {
  const cards = state.tasks;
  return {
    completed: cards.filter(t => t.status === 'Completed').length,
    running: cards.filter(t => t.status === 'Running').length,
    pending: cards.filter(t => t.status === 'Pending').length,
    failed: cards.filter(t => t.status === 'Failed').length
  };
}

function renderDashboard() {
  const recent = state.activity.slice(0, 4);
  const completed = state.tasks.filter(t => t.status === 'Completed').length;
  const running = state.tasks.filter(t => t.status === 'Running').length;

  byId('view-dashboard').innerHTML = `
  <div class="simple-welcome"><div>
    <div class="eyebrow">MYSUPPORT4U AI MARKETING AGENCY</div>
    <h1>Welcome! What would you like to do?</h1>
    <p>Your AI team is ready to help with marketing work.</p>
  </div></div>

  <div class="simple-actions">
    <button class="simple-action primary-action" data-go="assign">
      <span class="simple-icon">＋</span>
      <strong>Start a task</strong>
      <small>Give work to your AI team</small>
    </button>
    <button class="simple-action" data-go="employees">
      <span class="simple-icon">♧</span>
      <strong>My AI team</strong>
      <small>Meet your eight employees</small>
    </button>
    <button class="simple-action" data-go="monitor">
      <span class="simple-icon">▤</span>
      <strong>My results</strong>
      <small>See completed and ongoing work</small>
    </button>
    <button class="simple-action" data-summary>
      <span class="simple-icon">✉</span>
      <strong>Daily report</strong>
      <small>Preview your latest agency summary</small>
    </button>
  </div>

  <div class="simple-status">
    <div class="simple-status-heading">
      <h2>Today's activity</h2>
      <span>Updates automatically</span>
    </div>
    <div class="simple-stats">
      <div><strong>${state.agency.totalEmployees}</strong><span>AI employees</span></div>
      <div><strong>${completed}</strong><span>Tasks completed</span></div>
      <div><strong>${running}</strong><span>Tasks in progress</span></div>
    </div>
  </div>

  <div class="card simple-recent">
    <div class="card-heading">
      <div><h2>Recent work</h2><p>What your AI team has been doing</p></div>
      <button class="text-button" data-go="monitor">See all results →</button>
    </div>
    ${recent.length ? recent.map(a => `
      <div class="activity-row">
        <span class="activity-time">${esc(fmtDate(a.timestamp))}</span>
        <span class="activity-main">
          <strong>${esc(a.employee)}</strong> · ${esc(a.task)}
          <small>${esc(a.detail)}</small>
        </span>
        ${statusPill(a.status)}
      </div>
    `).join('') : '<div class="empty">No tasks yet. Select “Start a task” to begin.</div>'}
  </div>
  <div class="simple-settings-link">
    <button class="text-button" data-go="integrations">Advanced settings and connections</button>
  </div>`;
}

function renderEmployees(filter = '') {
  const list = state.employees.filter(e =>
    (e.name + ' ' + e.role).toLowerCase().includes(filter.toLowerCase())
  );
  const today = new Date().toISOString().slice(0,10);
  const employeeTodayCount = employee => (state.tasks || []).filter(t =>
    String(t.updatedAt || t.createdAt || t.timestamp || '').slice(0,10) === today &&
    ((t.assignments || []).some(a => a.employeeSlug === employee.slug) || t.employeeSlug === employee.slug)
  ).length;

  byId('view-employees').innerHTML = `
    ${pageHead('TEAM', 'AI Employees', 'All eight roles and routine instructions are available for dashboard task routing. Personal workspaces and scheduled runs require a separate installation on your own machine.')}
    <div class="toolbar">
      <span class="muted">${list.length} of ${state.employees.length} employees</span>
      <input id="employee-search" class="search" placeholder="Search employees..." value="${esc(filter)}">
    </div>
    <div class="grid employee-grid">
      ${list.map(e => `
        <article class="card employee-card" data-employee="${esc(e.slug)}">
          <div class="employee-top">
            <span class="emp-avatar">${initials(e.name)}</span>
            <span><h3>${esc(e.name)}</h3><p>${esc(e.role)}</p></span>
          </div>
          <p>${esc(e.responsibilities || 'Configured employee role with scheduled routines.')}</p>
          <div class="employee-card-bottom">
            <span>${e.routines.length} routines · ${employeeTodayCount(e)} task records today · ${e.runCount} workspace runs</span>
            <div class="employee-statuses">
              ${statusPill(e.dashboardStatus || e.status)}
              ${statusPill(`Workspace ${e.workspaceStatus || 'Not installed'}`)}
            </div>
          </div>
        </article>
      `).join('')}
    </div>`;

  byId('employee-search').addEventListener('input', e =>
    renderEmployees(e.target.value)
  );
}

function renderAssign() {
  const clients = state?.clients || [];
  const contextFields = [
    ['name', 'Client or business name'],
    ['industry', 'Industry'],
    ['businessDescription', 'Business description'],
    ['productOrService', 'Product or service'],
    ['targetCustomers', 'Target customers'],
    ['marketLocation', 'Market and location'],
    ['website', 'Business website'],
    ['marketingObjective', 'Marketing objective'],
    ['budget', 'Budget, if provided'],
    ['claimEvidence', 'Supporting product claim details or source'],
    ['constraints', 'Constraints'],
    ['preferences', 'Preferences']
  ];
  byId('view-assign').innerHTML = `
    ${pageHead(
      'WORKFLOW',
      'Give your AI team a task',
      'Add only the client context this task needs. Review the proposed team before any work starts.'
    )}
    <div class="card form-card">
      <div class="callout">
        <strong>Client context is optional for simple tasks.</strong>
        Add a client profile or describe the business in your task. The Project Manager will pause for essential missing information.
      </div>
      <form id="task-form">
        <div class="form-grid">
          <div class="field full">
            <label for="client-select">Client profile</label>
            <select id="client-select" class="search">
              <option value="">No saved profile. Use the task details only.</option>
              ${clients.map(client => `<option value="${esc(client.id)}">${esc(client.name)}${client.source === 'demonstration' ? ' (sample)' : ''}</option>`).join('')}
              <option value="__new">Enter a new client context</option>
            </select>
            <span id="client-note" class="helper">A profile is optional when the task itself includes enough information.</span>
          </div>
          <div id="new-client-context" class="field full hidden">
            <div class="form-grid client-context-grid">
              ${contextFields.map(([key, label]) => `
                <div class="field ${['businessDescription','productOrService','targetCustomers','claimEvidence','constraints','preferences'].includes(key) ? 'full' : ''}">
                  <label for="client-${key}">${label}</label>
                  ${['businessDescription','productOrService','targetCustomers','claimEvidence','constraints','preferences'].includes(key)
                    ? `<textarea id="client-${key}" data-client-field="${key}" maxlength="1600" rows="2"></textarea>`
                    : `<input id="client-${key}" data-client-field="${key}" maxlength="800" ${key === 'budget' ? 'placeholder="Leave blank if unknown"' : ''}>`}
                </div>`).join('')}
              <label class="field full checkbox-field"><input id="save-client-profile" type="checkbox" checked> Save this context as a client profile for future tasks</label>
            </div>
          </div>
          <div class="field full">
            <label for="description">What would you like the AI team to do?</label>
            <textarea id="description" minlength="8" maxlength="10000" required
              placeholder="For example: For Northstar Bikes, draft a launch email for its new commuter helmet. The audience is existing customers in Finland. Do not invent product claims."></textarea>
            <span class="helper">Name the business or offer if you are not selecting a saved profile.</span>
          </div>
          <div class="field full">
            <label for="desired-outcome">What should the result help you achieve?</label>
            <textarea id="desired-outcome" maxlength="2000" rows="2" placeholder="Optional if your task already makes the desired result clear."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button type="reset" class="secondary">Clear</button>
          <button type="submit" id="assign-button" class="primary">Review task and team</button>
        </div>
      </form>
      <div id="task-plan" class="task-plan hidden"></div>
    </div>`;

  const select = byId('client-select');
  const newContext = byId('new-client-context');
  const note = byId('client-note');
  select.addEventListener('change', () => {
    newContext.classList.toggle('hidden', select.value !== '__new');
    byId('task-plan').classList.add('hidden');
    const client = clients.find(item => item.id === select.value);
    note.textContent = client?.evidenceNote || (select.value === '__new'
      ? 'New context is treated as user-provided and not independently verified.'
      : 'A profile is optional when the task itself includes enough information.');
  });
  byId('task-form').addEventListener('submit', submitTask);
  byId('task-form').addEventListener('input', () => byId('task-plan').classList.add('hidden'));
  byId('task-form').addEventListener('reset', () => setTimeout(() => {
    newContext.classList.add('hidden');
    byId('task-plan').classList.add('hidden');
    note.textContent = 'A profile is optional when the task itself includes enough information.';
  }, 0));
}

async function submitTask(event) {
  event.preventDefault();
  const button = byId('assign-button');
  button.disabled = true;
  button.textContent = 'Reviewing task...';

  try {
    const selectedClient = byId('client-select').value;
    const clientContext = {};
    document.querySelectorAll('[data-client-field]').forEach(field => {
      clientContext[field.dataset.clientField] = field.value;
    });
    const response = await api('/api/tasks/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: byId('description').value,
        desiredOutcome: byId('desired-outcome').value,
        clientId: selectedClient && selectedClient !== '__new' ? selectedClient : '',
        clientContext: selectedClient === '__new' ? clientContext : null,
        saveClientProfile: selectedClient === '__new' && byId('save-client-profile').checked
      })
    });
    renderTaskPlan(response.task);
    if (selectedClient === '__new' && byId('save-client-profile').checked) {
      await refreshState();
      const saved = state.clients.find(client => client.id === response.task.clientId);
      if (saved && ![...byId('client-select').options].some(option => option.value === saved.id)) {
        const option = document.createElement('option');
        option.value = saved.id;
        option.textContent = saved.name;
        byId('client-select').insertBefore(option, byId('client-select').querySelector('[value="__new"]'));
      }
      if (saved) {
        byId('client-select').value = saved.id;
        byId('new-client-context').classList.add('hidden');
        byId('client-note').textContent = saved.evidenceNote;
      }
    }
  } catch (error) {
    showBanner(error.message, 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'Review task and team';
  }
}

function renderTaskPlan(task) {
  const container = byId('task-plan');
  container.classList.remove('hidden');
  const assignments = task.assignments || [];
  const needsAnswers = task.planningStatus === 'needs_clarification';
  const needsApproval = task.status === 'Awaiting approval';
  const canStart = task.status === 'Pending';
  container.innerHTML = `
    <div class="task-plan-heading"><div class="eyebrow">PROJECT MANAGER REVIEW</div><h2>${needsAnswers ? 'A few details are needed' : 'Review this task plan'}</h2></div>
    <p>Task status: ${statusPill(task.status)}</p>
    ${task.clientName ? `<p><strong>Client:</strong> ${esc(task.clientName)}${task.clientContext?.source === 'demonstration' ? ' <span class="status workspace-setup-pending">Sample profile</span>' : ''}</p>` : '<p><strong>Client:</strong> No saved profile. The plan uses only details in the task.</p>'}
    ${task.clientSummary ? `<p>${esc(task.clientSummary)}</p>` : ''}
    ${assignments.length ? `<div class="detail-section"><h3>${assignments.length > 1 ? 'Proposed team' : 'Proposed specialist'}</h3>${assignments.map(item => `<div class="assignment-preview"><strong>${esc(item.employeeName)}</strong><span>${esc(item.routineId)}</span><p>${esc(item.reason || task.assignmentReason || '')}</p></div>`).join('')}<p>${esc(task.assignmentReason || '')}</p></div>` : ''}
    ${needsAnswers ? `<div class="detail-section"><h3>Essential information to clarify</h3><form id="clarification-form">${(task.clarificationQuestions || []).map((question, index) => `<div class="field"><label for="clarification-${index}">${esc(question)}</label><textarea id="clarification-${index}" data-clarification="${index}" rows="2" required></textarea></div>`).join('')}<button class="primary" type="submit">Answer and review again</button></form></div>` : ''}
    ${needsApproval ? `<div class="detail-section"><h3>Human approval required</h3><p>This request may involve an external action. Approval only records authorization to prepare the reviewed work. This dashboard will not send, publish, edit a website, or spend money.</p><form id="approval-form"><div class="field"><label for="approval-name">Approver name</label><input id="approval-name" maxlength="120" required autocomplete="name"></div><button class="primary" type="submit">Record approval</button></form></div>` : ''}
    ${task.assumptions?.length ? `<div class="detail-section assumption-list"><h3>Assumptions to review</h3><ul>${task.assumptions.map(item => `<li>${esc(item)}</li>`).join('')}</ul><label class="checkbox-field"><input id="confirm-assumptions" type="checkbox"> I understand these are assumptions and want to proceed with them</label></div>` : ''}
    ${canStart ? `<div class="form-actions"><button id="start-planned-task" class="primary" ${task.assumptions?.length ? 'disabled' : ''}>${task.assumptions?.length ? 'Proceed with these assumptions' : 'Start this task'}</button></div>` : needsAnswers ? '<p class="helper">No employee will start until these essential questions are answered.</p>' : needsApproval ? '<p class="helper">No employee will start until approval is recorded.</p>' : ''}
    <p class="helper">Research and outside actions are not performed by this dashboard task runner. Outputs are drafts or plans for your review.</p>`;

  const clarificationForm = byId('clarification-form');
  if (clarificationForm) clarificationForm.addEventListener('submit', async event => {
    event.preventDefault();
    const answers = [...clarificationForm.querySelectorAll('[data-clarification]')].map(field => ({
      question: task.clarificationQuestions[Number(field.dataset.clarification)],
      answer: field.value
    }));
    try {
      const response = await api('/api/tasks/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, answers })
      });
      renderTaskPlan(response.task);
    } catch (error) { showBanner(error.message, 'error'); }
  });

  const approvalForm = byId('approval-form');
  if (approvalForm) approvalForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = approvalForm.querySelector('button');
    button.disabled = true;
    try {
      const response = await api('/api/tasks/approve', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, approvedBy: byId('approval-name').value })
      });
      renderTaskPlan(response.task);
      showBanner('Approval recorded. No external action was performed.', 'info');
    } catch (error) {
      showBanner(error.message, 'error');
      button.disabled = false;
    }
  });

  const confirm = byId('confirm-assumptions');
  if (confirm) confirm.addEventListener('change', () => {
    byId('start-planned-task').disabled = !confirm.checked;
  });
  const start = byId('start-planned-task');
  if (start) start.addEventListener('click', async () => {
    start.disabled = true;
    start.textContent = 'Starting...';
    try {
      await api('/api/tasks/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id, confirmAssumptions: Boolean(confirm?.checked) })
      });
      showBanner('The reviewed task has started. You can follow it in My results.', 'info');
      location.hash = '#monitor';
      await refreshState();
    } catch (error) {
      showBanner(error.message, 'error');
      start.disabled = false;
      start.textContent = 'Start this task';
    }
  });
}

function renderMonitor(statusFilter = '', employeeFilter = '') {
  const tasks = state.tasks;
  const employees = [...new Set(tasks.flatMap(t => t.assignments?.map(a => a.employeeName) || [t.employee || t.employeeName]).filter(Boolean))];

  const filtered = tasks.filter(t =>
    (!statusFilter || t.status === statusFilter) &&
    (!employeeFilter || (t.assignments?.some(a => a.employeeName === employeeFilter) || (t.employee || t.employeeName) === employeeFilter))
  );

  byId('view-monitor').innerHTML = `
    ${pageHead('YOUR WORK', 'My results', 'All saved tasks from your AI team, including records recovered from Google Sheets.')}
    <div class="toolbar">
      <span class="muted">Showing ${filtered.length} of ${tasks.length} saved tasks</span>
      <div>
        <select id="task-status-filter" class="search">
          <option value="">All statuses</option>
          ${['Pending', 'Awaiting clarification', 'Awaiting approval', 'Running', 'Partially completed', 'Completed', 'Failed'].map(s =>
            `<option value="${s}">${s}</option>`
          ).join('')}
        </select>
        <select id="task-employee-filter" class="search">
          <option value="">All employees</option>
          ${employees.map(e => `<option value="${esc(e)}">${esc(e)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="card">
      <div class="card-heading">
        <div><h2>Task records</h2><p>Your task history is combined from the dashboard and your Google Sheets ledger.</p></div>
        <button class="secondary" data-refresh>Refresh records</button>
      </div>
      ${filtered.length ? `
        <table class="table">
          <thead><tr>
            <th>Task</th><th>Employee</th><th>Routine</th>
            <th>Status</th><th>Updated</th><th>Details</th>
          </tr></thead>
          <tbody>
            ${filtered.map(t => `
              <tr>
                <td class="task-title">${esc(t.title || t.description)}${t.clientName ? `<span class="task-client-label">${esc(t.clientName)}</span>` : ''}</td>
                <td>${esc(t.assignments?.map(a => a.employeeName).join(', ') || t.employee || t.employeeName)}</td>
                <td>${esc(t.routineId || 'Board')}</td>
                <td>${statusPill(t.status)}</td>
                <td>${esc(fmtDate(t.updatedAt || t.timestamp))}</td>
                <td><button class="text-button" data-task="${esc(t.id || '')}">Open details</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<div class="empty">No records match these filters.</div>'}
    </div>`;

  const statusSelect = byId('task-status-filter');
  const employeeSelect = byId('task-employee-filter');

  statusSelect.value = statusFilter;
  employeeSelect.value = employeeFilter;

  statusSelect.addEventListener('change', () =>
    renderMonitor(statusSelect.value, employeeSelect.value)
  );

  employeeSelect.addEventListener('change', () =>
    renderMonitor(statusSelect.value, employeeSelect.value)
  );
}

function renderReports() {
  const generated = (state.tasks || []).filter(t =>
    t.id && (String(t.consolidatedOutput || t.output || '').trim() ||
      (t.specialistResults || []).some(r => String(r.output || r.rawOutput || '').trim()))
  );
  byId('view-reports').innerHTML = `
    <div class="page-head"><div><div class="eyebrow">YOUR DELIVERABLES</div><h1>Reports and downloads</h1><p>Download actual task outputs and the live task register.</p></div><a class="primary" href="/api/reports/export.csv">Export task register CSV</a></div>
    <div class="report-list">
      ${generated.map(t => {
        const reportUrl = '/api/tasks/' + encodeURIComponent(t.id) + '/download';
        const hasMain = Boolean(String(t.consolidatedOutput || t.output || '').trim());
        const employees = (t.specialistResults || []).filter(r => String(r.output || r.rawOutput || '').trim());
        return `
          <article class="card report-card generated-report-card">
            <span class="report-icon">▤</span>
            <div class="generated-report-main">
              <h3>${esc(t.title || t.description || 'Task result')}</h3>
              <p>${statusPill(t.status)} · ${esc(fmtDate(t.updatedAt || t.finishedAt || t.createdAt))} · ${employees.length} employee outputs saved</p>
              <div class="report-actions">
                ${hasMain ? `<a class="secondary" href="${reportUrl}">Download consolidated PDF</a>` : '<span class="muted">Consolidated report not saved</span>'}
                <button class="text-button" data-task="${esc(t.id)}">View task details</button>
              </div>
              ${employees.length ? `<details class="employee-downloads"><summary>Download employee PDFs (${employees.length})</summary><div class="employee-download-list">${employees.map(r => `<a href="${reportUrl}?employee=${encodeURIComponent(r.employeeSlug)}">${esc(r.employeeName || r.employeeSlug)} — Download PDF</a>`).join('')}</div></details>` : '<p class="muted">No individual employee outputs are available in this saved record.</p>'}
            </div>
          </article>
        `;
      }).join('')}
      ${state.reports.map(r => `
        <article class="card report-card">
          <span class="report-icon">▤</span>
          <div>
            <h3>${esc(r.title)}</h3>
            <p>${esc(r.type)} · ${esc(r.employee)}</p>
            <button class="text-button" data-report="${esc(r.path.split('/').pop())}">Open report →</button>
          </div>
        </article>
      `).join('')}
    </div>
    ${state.reports.filter(r => r.format === 'pdf').map(r => `
      <article class="card report-pdf-actions">
        <div><strong>${esc(r.title)}</strong><p>Download a copy or open it in your browser's PDF viewer to print.</p></div>
        <div class="report-actions">
          <a class="secondary" href="/api/reports/${encodeURIComponent(r.id)}/pdf?download=1">Download PDF</a>
          <button class="primary" data-print-report="${esc(r.id)}">Print</button>
        </div>
      </article>
    `).join('')}
    ${generated.length || state.reports.length ? '' : '<div class="card empty">No saved task outputs are available yet. Completed task results will appear here with download links.</div>'}`;
}
function renderSpecialistFleet() {
  const specialists = state.employees.filter(e => e.slug !== 'chief-of-staff');

  return `
    <div class="card" style="margin-bottom:15px">
      <div class="card-heading">
        <div>
          <h2>Seven specialist employees</h2>
          <p>Workspace state and run history from each employee's own files</p>
        </div>
      </div>
      ${specialists.map(e => {
        const last = e.lastRun;
        const label = e.failedRuns ? 'Failed history'
          : e.incompleteBoardTasks ? 'Pending work'
          : e.runCount ? 'Recorded' : 'No runs recorded';

        return `
          <div class="activity-row">
            <span class="activity-time">${e.runCount} runs</span>
            <span class="activity-main">
              <strong>${esc(e.name)}</strong>
              <small>${esc(e.status)} · Last run ${esc(fmtDate(last && (last.end || last.start)))} · ${e.failedRuns} failed records · ${e.incompleteBoardTasks} incomplete board items</small>
            </span>
            ${statusPill(label)}
          </div>`;
      }).join('')}
    </div>`;
}

function renderManager() {
  const rows = state.tasks;

  byId('view-manager').innerHTML = `
    ${pageHead('OVERSIGHT', 'Project manager', 'Task tracking assembled from actual employee boards, run logs and dashboard submissions.')}
    <div class="callout">
      <strong>Source coverage:</strong> this view uses existing project records. It does not create placeholder tasks for employees with no run records.
      Google Sheets status: ${esc(state.integrations.googleSheets.status)}.
    </div>
    ${renderSpecialistFleet()}
    <div class="card">
      <div class="card-heading">
        <div><h2>Agency task register</h2><p>Timestamp, employee, task performed and recorded output status</p></div>
        <span class="tag">${rows.length} records</span>
      </div>
      ${rows.length ? `
        <table class="table">
          <thead><tr>
            <th>Timestamp</th><th>Agent name</th>
            <th>Task performed</th><th>Output status</th>
          </tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td>${esc(fmtDate(r.updatedAt || r.timestamp))}</td>
                <td>${esc(r.employee || r.employeeName)}</td>
                <td class="task-title">${esc(r.title || r.description)}</td>
                <td>${statusPill(r.status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<div class="empty">No task records found in employee workspaces.</div>'}
    </div>
    <div class="grid columns" style="margin-top:15px">
      <div class="card">
        <div class="card-heading">
          <div><h2>Google Sheets</h2><p>Optional integration status</p></div>
          ${statusPill(state.integrations.googleSheets.status)}
        </div>
        <p class="muted">${esc(state.integrations.googleSheets.detail)}</p>
      </div>
      <div class="card">
        <div class="card-heading">
          <div><h2>Daily summary</h2><p>Preview a summary from recorded task data</p></div>
          ${statusPill(state.integrations.dailyEmail.status)}
        </div>
        <button class="secondary" data-summary>Preview daily summary</button>
      </div>
    </div>`;
}

async function renderChat() {
  const view = byId('view-chat');
  view.innerHTML = `
    ${pageHead('BOSS COMMAND CENTRE', 'Chat with your Project Manager', 'Ask about live task records and employee activity. Answers are grounded in the saved ledger and workspace data.')}
    <div class="card" style="max-width:900px">
      <div id="chat-messages" class="chat-messages" aria-live="polite"><p class="muted">Loading saved conversation…</p></div>
      <form id="boss-chat-form" class="chat-compose">
        <textarea id="boss-chat-input" rows="3" maxlength="4000" placeholder="Ask: How many tasks are currently running? Which tasks are blocked and why?"></textarea>
        <button class="primary" type="submit">Send message</button>
      </form>
      <p class="helper">Try: “How many tasks are currently running?”, “Which tasks are blocked, and why?”, or “Assign a new task: write three LinkedIn posts about our service.”</p>
    </div>`;
  const target = byId('chat-messages');
  const paint = messages => {
    target.innerHTML = messages.length ? messages.map(m => `<div class="chat-message ${m.role === 'user' ? 'chat-user' : 'chat-assistant'}"><strong>${m.role === 'user' ? 'You' : 'Project Manager'}</strong><div>${friendlyMarkdown(m.content)}</div><small>${esc(fmtDate(m.createdAt))}</small></div>`).join('') : '<p class="muted">No messages yet. Ask your Project Manager a question.</p>';
    target.scrollTop = target.scrollHeight;
  };
  try { const data = await api('/api/chat'); paint(data.messages || []); }
  catch (error) { target.textContent = error.message; }
  const form = byId('boss-chat-form');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = byId('boss-chat-input');
    const message = input.value.trim();
    if (!message) return;
    const button = form.querySelector('button');
    button.disabled = true; button.textContent = 'Checking records…';
    try {
      const result = await api('/api/chat', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({message}) });
      const data = await api('/api/chat'); paint(data.messages || []);
      input.value = '';
      if (/task .*created and started/i.test(result.assistant.content)) refreshState();
    } catch (error) { showBanner(error.message, 'error'); }
    finally { button.disabled = false; button.textContent = 'Send message'; }
  });
}

function renderIntegrations() {
  byId('view-integrations').innerHTML = `
    ${pageHead('CONNECTIONS', 'Integrations', 'Verified configuration status. Credentials are never returned to the browser.')}
    <div class="grid integration-grid">
      ${Object.entries(state.integrations).map(([key, item]) => `
        <div class="card integration-card">
          <h3>${key === 'googleSheets' ? 'Google Sheets'
            : key === 'dailyEmail' ? 'Daily email reporting'
            : 'Codex employee execution'}</h3>
          ${statusPill(item.status)}
          <p>${esc(item.detail)}</p>
          ${key === 'dailyEmail'
            ? '<button class="secondary" data-summary>Preview summary draft</button>'
            : key === 'googleSheets'
              ? '<button class="secondary" data-sheets-check>Check configuration</button>'
              : '<button class="secondary" data-bridge-info>Execution details</button>'}
        </div>
      `).join('')}
    </div>
    <div class="callout" style="margin-top:15px">
      <strong>Nothing here is simulated.</strong>
      The status reflects available local member workspaces and server configuration.
      A proposed connector is not shown as connected until credentials and a real service check succeed.
    </div>`;
}

function render() {
  renderDashboard();
  renderEmployees();
  renderAssign();
  renderMonitor();
  renderReports();
  renderManager();
  // Preserve the Boss Chat DOM between background state refreshes.
  // Rebuilding this view every polling cycle erased the visible conversation.
  if (!byId('boss-chat-form')) renderChat();
  renderIntegrations();
}

async function refreshState() {
  try {
    state = await api('/api/state');

    // Keep the task form mounted while background polling updates project data.
    // Rebuilding the Assign view every 12 seconds clears anything the user is typing.
    if (location.hash === '#assign') {
      // Build the task form on first load, but leave it mounted on later polls
      // so background refreshes cannot clear text the user is entering.
      if (!byId('task-form')) renderAssign();
      renderDashboard();
      renderEmployees();
      renderMonitor();
      renderReports();
      renderManager();
      renderIntegrations();
    } else {
      render();
    }

    byId('last-updated').textContent = new Date().toLocaleTimeString();
  } catch (error) {
    showBanner(`Could not read project data: ${error.message}`, 'error');
  }
}

function modal(html) {
  byId('modal-content').innerHTML = html;
  byId('modal').classList.remove('hidden');
}

function closeModal() {
  byId('modal').classList.add('hidden');
}

async function openEmployee(slug) {
  const e = state.employees.find(item => item.slug === slug);
  if (!e) return;

  modal(`
    <div class="detail-title">
      <span class="emp-avatar">${initials(e.name)}</span>
      <div><h2>${esc(e.name)}</h2><p>${esc(e.role)} · ${statusPill(e.dashboardStatus || e.status)}</p></div>
    </div>
    <div class="detail-section">
      <h3>Role and responsibilities</h3>
      <p>${esc(e.responsibilities || e.role)}</p>
    </div>
    <div class="detail-section">
      <h3>Configuration</h3>
      <p>Version ${esc(e.version)} · ${e.routines.length} configured routines · ${e.connectionCapabilities.length} declared capability connections.
      These are configuration declarations, not proof that provider accounts are connected.</p>
      <p style="margin-top:8px">Dashboard task routing: ${esc(e.dashboardStatus || e.status)}.</p>
      <p style="margin-top:8px">Personal workspace: ${esc(e.workspaceStatus || 'Not installed')} at ${esc(e.memberWorkspace || 'no path configured')}.</p>
      <p style="margin-top:8px">A configured role and its routine files do not mean its separate scheduled workspace or provider accounts have been installed.</p>
    </div>
    <div class="detail-section">
      <h3>Configured routines</h3>
      ${e.routines.map(r => `
        <div class="routine-row">
          <strong>${esc(r.id)}</strong><span>${esc(r.days)}</span>
          <span>${esc(r.budget)}</span><span>${esc(r.fire)}</span>
        </div>
      `).join('')}
    </div>
    <div class="detail-section">
      <h3>Recent run records</h3>
      ${e.recentRuns.length ? e.recentRuns.map(r => `
        <div class="routine-row">
          <strong>${esc(r.routine || 'Routine')}</strong>
          <span>${esc(r.status || 'unknown')}</span>
          <span>${esc(fmtDate(r.end || r.start))}</span>
          <span>${esc((r.outputs || []).join(', ').slice(0, 100))}</span>
        </div>
      `).join('') : '<p>No member run records found.</p>'}
    </div>`);
}

function customerFacingOutput(value) {
  const hiddenSections = new Set([
    'verified facts',
    'information supplied by the client',
    'client supplied information',
    'cross-specialist consistency review',
    'specialist execution disclosure',
    'quality review findings'
  ]);
  const lines = String(value || '').replace(/\r/g, '').split('\n');
  const visible = [];
  let hidden = false;

  for (const raw of lines) {
    const line = raw.trim();
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      const name = heading[1].trim().toLowerCase();
      hidden = hiddenSections.has(name);
      if (hidden) continue;
      if (name === 'unknown information' ||
          name === 'missing client information and verification limits' ||
          name === 'missing client information and verification limits') {
        visible.push('## Before you publish');
        continue;
      }
      if (name === 'assumptions') {
        visible.push('## Planning assumptions');
        continue;
      }
    }
    if (hidden) continue;
    if (/goal statement (?:was )?truncated|client.?s answer was truncated/i.test(line)) continue;
    if (/^[-*]?\s*The specialist deliverable appears in the preceding sections\.?$/i.test(line)) continue;
    if (/^-\s*Research and external facts have not been independently verified by this task runner\.?$/i.test(line)) {
      visible.push('- This is a draft based on the information provided. Check product details and links before publishing.');
      continue;
    }
    if (/^-\s*Client context does not include .+; confirm whether the task description supplies it\.?$/i.test(line)) {
      const detail = line.replace(/^-\s*/, '').replace(/^Client context does not include /i, '').replace(/; confirm whether the task description supplies it\.?$/i, '');
      visible.push(`- Please provide or confirm ${detail.toLowerCase()} if it is important to the final result.`);
      continue;
    }
    if (/^No independent research or external sources were available to verify facts for this task\./i.test(line)) continue;
    visible.push(raw);
  }

  return visible.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function friendlyQualityNotes(findings = []) {
  const messages = new Map([
    ['unsupported_product_claim', 'Confirm product features and benefits before publishing any specific product claims.'],
    ['unsupported_source', 'Website links and external sources have not been verified. Check each link before using it.'],
    ['unsupported_statistic', 'Check any statistics or performance figures against a reliable source before publishing.'],
    ['unsupported_research_claim', 'Market or research statements need a reliable source before publication.'],
    ['unsupported_competitor_finding', 'Competitor statements need current supporting research.'],
    ['unsupported_customer_feedback', 'Customer quotes and review statements need genuine supporting feedback.'],
    ['unsupported_campaign_performance', 'Campaign results have not been measured. Treat performance statements as goals, not achieved results.'],
    ['unsupported_external_action', 'The dashboard prepared a draft; it did not publish, send or make external changes.'],
    ['unsupported_budget', 'Confirm the budget and pricing before using any financial figures.'],
    ['recommendation_without_rationale', 'Some recommendations would benefit from a clearer explanation of why they support your goal.']
  ]);
  return [...new Set((findings || []).map(item => messages.get(item.type)).filter(Boolean))];
}

function openTask(id) {
  const t = state.tasks.find(item => item.id === id);
  if (!t) return;

  const output = customerFacingOutput(t.consolidatedOutput || t.output || '');
  const notes = friendlyQualityNotes(t.qualityFindings || []);
  const hasOutput = Boolean(output.trim());

  modal(`
    <div class="detail-title">
      <div class="emp-avatar">✓</div>
      <div>
        <h2>${esc(t.title || t.description || 'Task result')}</h2>
        <p>${statusPill(t.status)} ${t.clientName ? ` · ${esc(t.clientName)}` : ''}</p>
      </div>
    </div>

    ${t.status === 'Completed' && hasOutput ? `
      <div class="result-intro">
        <strong>Your draft is ready for review</strong>
        <p>The work is prepared below. Please review the content and confirm any product details, links and creative assets before publishing.</p>
      </div>
    ` : ''}

    <section class="customer-result">
      <h3 class="customer-result-heading">Your result</h3>
      ${hasOutput
        ? `<div class="friendly-output report-content-friendly">${friendlyMarkdown(output)}</div>`
        : `<p class="muted">${esc(t.detail || 'The full written result is not available in this task record.')}</p>`}
    </section>

    ${notes.length ? `
      <section class="publish-notes">
        <h3>Before you use this</h3>
        <p>These are checks to help you publish accurate, trustworthy content:</p>
        <ul>${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>
      </section>
    ` : ''}

    ${['Partially completed', 'Failed'].includes(t.status) &&
      (t.specialistResults?.some(r => r.status === 'Failed') || t.finalReviewStatus === 'Failed')
      ? `<div class="detail-section"><button class="secondary" data-retry-task="${esc(t.id)}">Retry unfinished work</button></div>`
      : ''}

    <details class="technical-details">
      <summary>Technical details (optional)</summary>
      <div class="detail-section">
        <h3>Task timeline</h3>
        <p>Created: ${esc(fmtDate(t.createdAt || t.timestamp))}</p>
        <p>Started: ${esc(fmtDate(t.startedAt))}</p>
        <p>Finished: ${esc(fmtDate(t.finishedAt))}</p>
        <p>Google Sheets: ${statusPill(t.sheetSyncStatus || 'Not recorded')}</p>
      </div>
      ${t.assignmentReason || t.assignments?.length ? `
        <div class="detail-section">
          <h3>Team activity</h3>
          <p>${esc(t.assignmentReason || '')}</p>
          ${(t.assignments || []).map(item => {
            const result = t.specialistResults?.find(r =>
              r.employeeSlug === item.employeeSlug && r.routineId === item.routineId);
            return `<p><strong>${esc(item.employeeName)}</strong> — ${esc(result?.status || 'Waiting')}. ${esc(item.responsibility || item.reason || '')}</p>`;
          }).join('')}
        </div>
      ` : ''}
      ${t.statusHistory?.length ? `
        <div class="detail-section">
          <h3>Status history</h3>
          ${t.statusHistory.map(entry => `
            <p>${esc(entry.from || 'Created')} → ${esc(entry.to)} · ${esc(fmtDate(entry.at))}${entry.reason ? ` · ${esc(entry.reason)}` : ''}</p>
          `).join('')}
        </div>
      ` : ''}
      ${t.clientContext ? `
        <div class="detail-section">
          <h3>Task information</h3>
          <p>${esc(t.clientName || 'Task details supplied for this request')}</p>
          ${t.desiredOutcome ? `<p>${esc(t.desiredOutcome)}</p>` : ''}
        </div>
      ` : ''}
      ${t.sheetSyncError ? `<div class="detail-section"><h3>Spreadsheet sync note</h3><p>${esc(t.sheetSyncError)}</p></div>` : ''}
      ${t.error ? `<div class="detail-section"><h3>Execution note</h3><p>${esc(t.error)}</p></div>` : ''}
    </details>
  `);
}

async function openReport(name) {
  try {
    const report = await api('/api/reports/' + encodeURIComponent(name));
    modal(`
      <div class="detail-title">
        <span class="report-icon">▤</span>
        <div><h2>${esc(report.title)}</h2><p>${esc(report.path)} · ${esc(report.employee)}</p></div>
      </div>
      ${report.format === 'pdf' ? `
        <p>This report opens in the browser PDF viewer, where you can print it.</p>
        <div class="report-actions">
          <a class="secondary" href="/api/reports/${encodeURIComponent(report.id)}/pdf?download=1">Download PDF</a>
          <button class="primary" data-print-report="${esc(report.id)}">Print</button>
        </div>
      ` : `<pre class="report-content">${esc(report.content)}</pre>`}`);
  } catch (error) {
    showBanner(error.message, 'error');
  }
}

async function showSummary() {
  try {
    const summary = await api('/api/daily-summary');

    modal(`
      <div class="detail-title">
        <span class="report-icon">✉</span>
        <div><h2>Daily summary draft</h2><p>${esc(summary.status)} · not sent</p></div>
      </div>
      <pre class="report-content">${esc(summary.content)}</pre>
      <div class="form-actions"><button class="secondary" id="copy-summary">Copy draft</button></div>`);

    byId('copy-summary').onclick = async () => {
      await navigator.clipboard.writeText(summary.content);
      showBanner('Summary draft copied to clipboard. It was not emailed.');
    };
  } catch (error) {
    showBanner(error.message, 'error');
  }
}

document.addEventListener('click', event => {
  const retryTask = event.target.closest('[data-retry-task]');
  if (retryTask) {
    api('/api/tasks/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: retryTask.dataset.retryTask })
      })
      .then(() => { closeModal(); showBanner('Retry started for failed specialist contributions.'); refreshState(); })
      .catch(error => showBanner(error.message, 'error'));
    return;
  }

  const go = event.target.closest('[data-go]');
  if (go) {
    location.hash = '#' + go.dataset.go;
    return;
  }

  const employee = event.target.closest('[data-employee]');
  if (employee) {
    openEmployee(employee.dataset.employee);
    return;
  }

  const report = event.target.closest('[data-report]');
  if (report) {
    openReport(report.dataset.report);
    return;
  }

  const printReport = event.target.closest('[data-print-report]');
  if (printReport) {
    const reportId = encodeURIComponent(printReport.dataset.printReport);
    window.open(`/api/reports/${reportId}/pdf`, '_blank', 'noopener');
    return;
  }

  const task = event.target.closest('[data-task]');
  if (task) {
    openTask(task.dataset.task);
    return;
  }

  if (event.target.closest('[data-summary]')) {
    showSummary();
    return;
  }

  if (event.target.closest('[data-refresh]')) {
    refreshState();
    return;
  }

  if (event.target.closest('[data-sheets-check]')) {
    api('/api/integrations/sheets/check', { method: 'POST' })
      .then(result => {
        showBanner(result.detail, 'info');
        refreshState();
      })
      .catch(e => showBanner(e.message, 'error'));
    return;
  }

  if (event.target.closest('[data-bridge-info]')) {
    showBanner(state.integrations.codex.detail, 'info');
  }
});

function route() {
  const id = (location.hash || '#dashboard').slice(1);

  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));

  const active = byId('view-' + id) || byId('view-dashboard');
  active.classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach(a =>
    a.classList.toggle('active', a.dataset.view === id)
  );

  byId('crumb').textContent = ({
    dashboard: 'Dashboard',
    employees: 'AI Employees',
    assign: 'Assign tasks',
    monitor: 'Task monitor',
    reports: 'Reports',
    manager: 'Project manager',
    chat: 'Boss chat',
    integrations: 'Integrations'
  })[id] || 'Dashboard';
}

byId('navigation').addEventListener('click', event => {
  const link = event.target.closest('a[data-view]');
  if (!link) return;
  event.preventDefault();
  location.hash = '#' + link.dataset.view;
});

window.addEventListener('hashchange', route);
byId('refresh').addEventListener('click', refreshState);
byId('close-modal').addEventListener('click', closeModal);

byId('modal').addEventListener('click', event => {
  if (event.target === byId('modal')) closeModal();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeModal();
});

setInterval(() => {
  if (!document.hidden) refreshState();
}, 12000);

route();
refreshState();
