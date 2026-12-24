import assert from 'node:assert/strict';
import test from 'node:test';
import { answerLatestCompletedTask } from '../chat-answers.mjs';

const tasks = [
  { id: 'old', title: 'Older task', status: 'Completed', finishedAt: '2026-12-23T10:00:00Z', assignments: [{ employeeName: 'SEO Employee' }], sheetSyncStatus: 'synced' },
  { id: 'latest', title: 'Latvia SMB market analysis', description: 'Prepare Latvia SMB market analysis', status: 'Completed', finishedAt: '2026-12-24T19:18:00Z', assignments: [{ employeeName: 'GTM Engineer' }, { employeeName: 'Sales Employee' }], specialistResults: [{ employeeName: 'Chief of Staff', status: 'Succeeded' }], sheetSyncStatus: 'synced' },
  { id: 'running', title: 'Open task', status: 'Running' }
];

test('latest completed task query returns latest record, assigned team, status and sync', () => {
  const answer = answerLatestCompletedTask('Show me the latest completed task and employees who worked on it', tasks);
  assert.match(answer, /Latest completed task/);
  assert.match(answer, /Latvia SMB market analysis/);
  assert.match(answer, /GTM Engineer, Sales Employee/);
  assert.match(answer, /Final status: Completed/);
  assert.match(answer, /Google Sheets sync: synced/);
  assert.doesNotMatch(answer, /Older task/);
});

test('combined counts and latest completed task question is handled before running-only route', () => {
  const answer = answerLatestCompletedTask('How many tasks are currently running, how many are completed, and which employees worked on the latest completed task?', tasks);
  assert.match(answer, /Currently running: 1/);
  assert.match(answer, /Completed: 2/);
  assert.match(answer, /GTM Engineer, Sales Employee/);
});

test('employee status question is not intercepted unless it asks for latest completed work', () => {
  assert.equal(answerLatestCompletedTask('Show employee workspace status', tasks), null);
});

test('missing fields are reported instead of guessed', () => {
  const answer = answerLatestCompletedTask('Show the latest completed task', [{ status: 'Completed' }]);
  assert.match(answer, /Task title not recorded/);
  assert.match(answer, /Assigned employees: Not recorded/);
  assert.match(answer, /Google Sheets sync: Not recorded/);
});
