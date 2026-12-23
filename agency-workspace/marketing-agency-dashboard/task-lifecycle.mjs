export const TASK_STATUSES = Object.freeze([
  'Pending',
  'Awaiting clarification',
  'Awaiting approval',
  'Running',
  'Partially completed',
  'Completed',
  'Failed'
]);

export const TASK_TRANSITIONS = Object.freeze({
  Pending: Object.freeze(['Awaiting clarification', 'Awaiting approval', 'Running', 'Failed']),
  'Awaiting clarification': Object.freeze(['Pending', 'Awaiting approval', 'Failed']),
  'Awaiting approval': Object.freeze(['Pending', 'Awaiting clarification', 'Failed']),
  Running: Object.freeze(['Partially completed', 'Completed', 'Failed']),
  'Partially completed': Object.freeze(['Running', 'Failed']),
  Completed: Object.freeze([]),
  Failed: Object.freeze(['Running'])
});

const STATUS_ALIASES = new Map([
  ['ready for review', 'Pending'],
  ['queued', 'Pending'],
  ['needs clarification', 'Awaiting clarification'],
  ['blocked', 'Failed']
]);

const EXTERNAL_ACTION = /\b(?:send|sending|deliver)\b.{0,50}\b(?:email|message|dm|outreach|customer|client)|\b(?:publish|publishing|post|posting|launch|launching)\b|\b(?:edit|update|change|modify)\b.{0,50}\b(?:website|site|live page)|\b(?:spend|spending|invest)\b.{0,50}\b(?:ad|advertising|media|campaign|money|budget)|\b(?:run|launch)\b.{0,30}\b(?:paid ads|advertising campaign)\b/i;

export function taskNeedsApproval(description = '', desiredOutcome = '') {
  return EXTERNAL_ACTION.test(`${description}\n${desiredOutcome}`);
}

export function canonicalTaskStatus(task = {}) {
  const raw = String(task.status || task.executionStatus || '').trim();
  if (TASK_STATUSES.includes(raw)) return raw;
  if (STATUS_ALIASES.has(raw.toLowerCase())) return STATUS_ALIASES.get(raw.toLowerCase());
  if (task.planningStatus === 'needs_clarification') return 'Awaiting clarification';
  return 'Pending';
}

export function normalizeTaskLifecycle(task) {
  const normalized = { ...task };
  const raw = String(task.status || task.executionStatus || '').trim();
  const status = canonicalTaskStatus(task);
  if (raw && raw !== status) normalized.legacyStatus = task.legacyStatus || raw;
  normalized.status = status;
  normalized.executionStatus = status;
  normalized.statusHistory = Array.isArray(task.statusHistory) ? task.statusHistory : [];

  const hasFailedExecution = normalized.specialistResults?.some(result => result.status === 'Failed') ||
    normalized.finalReviewStatus === 'Failed';
  if (status === 'Completed' && hasFailedExecution) {
    normalized.status = normalized.executionStatus = normalized.specialistResults?.some(result => result.status === 'Succeeded')
      ? 'Partially completed'
      : 'Failed';
    normalized.legacyStatus = normalized.legacyStatus || 'Completed';
  }
  return normalized;
}

export function transitionTask(task, nextStatus, { at = new Date().toISOString(), by = 'System', reason = '' } = {}) {
  if (!TASK_STATUSES.includes(nextStatus)) throw new Error(`Unknown task status: ${nextStatus}.`);
  const currentStatus = task.status;
  if (currentStatus === nextStatus) {
    throw new Error(`Task is already ${nextStatus}; duplicate status transition rejected.`);
  }
  if (!currentStatus) {
    if (!['Pending', 'Awaiting clarification', 'Awaiting approval'].includes(nextStatus)) {
      throw new Error(`A new task cannot transition directly to ${nextStatus}.`);
    }
  } else if (!TASK_TRANSITIONS[currentStatus]?.includes(nextStatus)) {
    throw new Error(`Invalid task status transition: ${currentStatus} to ${nextStatus}.`);
  }

  if (nextStatus === 'Running' && task.requiresApproval && !task.approval?.approvedAt) {
    throw new Error('This task requires recorded human approval before it can run.');
  }
  if (nextStatus === 'Completed') {
    if (task.specialistResults?.some(result => result.status === 'Failed') || task.finalReviewStatus === 'Failed') {
      throw new Error('A task with failed required execution cannot be marked Completed.');
    }
    const assignments = Array.isArray(task.assignments) ? task.assignments : [];
    if (assignments.length && assignments.some(assignment =>
      !task.specialistResults?.some(result => result.employeeSlug === assignment.employeeSlug &&
        result.routineId === assignment.routineId && result.status === 'Succeeded')
    )) throw new Error('A task cannot be completed until every required specialist succeeds.');
    if (assignments.length && task.finalReviewStatus !== 'Completed') {
      throw new Error('A task cannot be completed until Project Manager review succeeds.');
    }
  }

  task.status = nextStatus;
  task.executionStatus = nextStatus;
  task.statusHistory = [...(Array.isArray(task.statusHistory) ? task.statusHistory : []), {
    from: currentStatus || null,
    to: nextStatus,
    at,
    by,
    ...(reason ? { reason } : {})
  }];
  task.updatedAt = at;
  return task;
}

export function recordTaskApproval(task, { approvedBy, at = new Date().toISOString() } = {}) {
  const approver = String(approvedBy || '').trim().slice(0, 120);
  if (!approver) throw new Error('Enter the name of the person approving this task.');
  if (task.status !== 'Awaiting approval') throw new Error('This task is not awaiting approval.');
  if (!task.requiresApproval) throw new Error('This task does not require external-action approval.');
  if (task.approval?.approvedAt) throw new Error('Approval has already been recorded for this task.');
  task.approval = { approvedBy: approver, approvedAt: at };
  transitionTask(task, 'Pending', {
    at,
    by: approver,
    reason: 'Human approval recorded. This authorizes draft preparation only, not an external action.'
  });
  return task;
}
