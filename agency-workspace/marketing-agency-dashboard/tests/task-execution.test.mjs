// Consolidated test suite. Original test cases are retained in isolated scopes.
// Merged from task-execution.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { auditConsolidatedOutput, findSpecialistContradictions } = await import('../execution-quality.mjs');
const { executeTaskWorkflow } = await import('../task-execution.mjs');
const makeTask = () => ({
  id: 'mock-task',
  description: 'Prepare a campaign plan.',
  desiredOutcome: 'A practical reviewable plan.',
  clientContext: { name: 'Sample Client', productOrService: 'Product', source: 'user-provided' },
  assignments: []
});

const assignments = count => Array.from({ length: count }, (_, index) => ({
  employeeSlug: `specialist-${index + 1}`,
  employeeName: `Specialist ${index + 1}`,
  routineId: `routine-${index + 1}`,
  responsibility: `Distinct contribution ${index + 1}`,
  reason: `Reason ${index + 1}`
}));

const noop = async () => {};

test('A: invented budget is removed and never reported as verified', () => {
  const result = auditConsolidatedOutput(
    '## Verified facts\n- Approved monthly budget is $900.\n## Recommendation\n- Consider a small pilot.',
    makeTask()
  );
  assert.equal(result.findings.some(item => item.type === 'unsupported_budget'), true);
  assert.match(result.output, /research or external sources were available to verify facts/i);
  assert.match(result.output, /## Verified facts\nNo independent research or external sources were available/);
});

test('B: unsupported gluten-free and certification claims are removed', () => {
  const result = auditConsolidatedOutput(
    '- Our product is gluten-free.\n- This is officially organic-certified.', makeTask()
  );
  assert.equal(result.findings.filter(item => item.type === 'unsupported_product_claim').length, 2);
  assert.match(result.output, /unsupported product or superiority claim/i);
});

test('a client note denying a claim does not count as evidence for the positive claim', () => {
  const task = { ...makeTask(), clientContext: { ...makeTask().clientContext, claimEvidence: 'The item is not gluten-free.' } };
  const result = auditConsolidatedOutput('- The product is gluten-free.', task);
  assert.equal(result.findings.some(item => item.type === 'unsupported_product_claim'), true);
  assert.doesNotMatch(result.output, /product is gluten-free/i);
});

test('a client supplied claim source is attributed as supplied, not independently verified', () => {
  const task = { ...makeTask(), clientContext: { ...makeTask().clientContext, claimEvidence: 'Package documentation supplied by client says gluten-free.' } };
  const result = auditConsolidatedOutput('- The product is gluten-free.', task);
  assert.match(result.output, /The product is gluten-free/);
  assert.match(result.output, /Based on client-supplied supporting details\. Not independently verified/);
  assert.match(result.output, /No independent research or external sources were available/);
});

test('fabricated research sources and URLs are removed and flagged', () => {
  const result = auditConsolidatedOutput(
    '## Findings\nA market survey confirmed rapid growth.\n## Sources\n- Market Pulse 2025 https://fabricated.example/report', makeTask()
  );
  assert.equal(result.findings.some(item => item.type === 'unsupported_source'), true);
  assert.doesNotMatch(result.output, /fabricated\.example|Market Pulse 2025/);
  assert.match(result.output, /research and external facts have not been independently verified/i);
});

test('unsupported market statistics and competitor findings are removed', () => {
  const result = auditConsolidatedOutput(
    '- The local market grew by 38% last year.\n- Competitors offer lower prices and faster delivery.', makeTask()
  );
  assert.equal(result.findings.some(item => item.type === 'unsupported_statistic'), true);
  assert.equal(result.findings.some(item => item.type === 'unsupported_competitor_finding'), true);
  assert.doesNotMatch(result.output, /38%|Competitors offer lower prices/);
});

test('unsupported customer feedback and completed external actions are removed', () => {
  const result = auditConsolidatedOutput(
    '- Customers say they love this product.\n- We published the campaign to three channels.', makeTask()
  );
  assert.equal(result.findings.some(item => item.type === 'unsupported_customer_feedback'), true);
  assert.equal(result.findings.some(item => item.type === 'unsupported_external_action'), true);
  assert.doesNotMatch(result.output, /Customers say they love|We published the campaign/);
});

test('missing client information is listed rather than guessed', () => {
  const task = {
    description: 'Plan a campaign for our product for target customers in a new market.',
    desiredOutcome: 'Increase sales.', clientContext: { name: 'Sample Client' }
  };
  const result = auditConsolidatedOutput('## Recommendations\n- Start with a clear campaign message.', task);
  assert.match(result.output, /Client context does not include Product or service/);
  assert.match(result.output, /Client context does not include Target customers/);
  assert.match(result.output, /Client context does not include Market and location/);

  const greenLeafTask = {
    description: 'Create a 5-post organic social media content plan for a fictional brand called GreenLeaf Organics. The brand sells locally grown vegetables and seasonal fruit boxes. Its target customers are local households interested in fresh food.',
    desiredOutcome: 'Produce a complete, accurate and professional five-post content plan for Instagram and Facebook.'
  };
  const ungroundedSocialCopy = [
    '### Day 1 — Instagram',
    '**Format:** Photo',
    '**Visual concept:** Farm rows and a farmer holding a basket.',
    '**Caption:** Meet Alex, growing heirloom tomatoes for this week’s box since 2010.',
    '**Hashtags:** #GreenLeafOrganics #SustainableFarming #EcoFriendly',
    '**CTA:** Thank Alex for the biodegradable packaging and bike delivery.',
    '**Purpose:** Promote the farm’s eco-values.'
  ].join('\n');
  const socialAudit = auditConsolidatedOutput(ungroundedSocialCopy, greenLeafTask);
  assert.doesNotMatch(socialAudit.output, /Meet Alex|heirloom tomatoes|this week’s box|since 2010|SustainableFarming|EcoFriendly|biodegradable packaging|bike delivery|farm’s eco-values/i);
  assert.match(socialAudit.output, /Proposed concept|Discover the products described in the brief|Tell us what you would like to see featured next/);
  assert.doesNotMatch(socialAudit.output, /Target audience: not supplied/);
});

test('contradictory specialist statements are flagged for Project Manager reconciliation', () => {
  const findings = findSpecialistContradictions([
    { employeeName: 'SEO Employee', output: '- The launch date is 5 May.' },
    { employeeName: 'Social Media Employee', output: '- The launch date is 12 May.' }
  ]);
  assert.equal(findings.length, 1);
  assert.match(findings[0].text, /5 May.*12 May/);
});

test('legitimate recommendation is retained with a rationale', () => {
  const recommendation = '- Test one message with existing assets first because this limits the work required before the client confirms its audience.';
  const result = auditConsolidatedOutput(`## Recommendations\n${recommendation}`, makeTask());
  assert.match(result.output, /Test one message with existing assets first because this limits the work required/);
  assert.match(result.output, /## Assumptions/);
  assert.match(result.output, /## Unknown information/);
  assert.match(result.output, /## Information supplied by the client/);
});

test('recommendations without a clear rationale are flagged for Project Manager review', () => {
  const result = auditConsolidatedOutput('## Recommendations\n- Start with a social media campaign.', makeTask());
  assert.equal(result.findings.some(item => item.type === 'recommendation_without_rationale'), true);
  assert.match(result.output, /Add a clear rationale linking this recommendation/);
});

test('an unsupported claim cannot remain under Verified facts', () => {
  const result = auditConsolidatedOutput(
    '## Verified facts\n- The product is gluten-free.', makeTask()
  );
  assert.doesNotMatch(result.output, /product is gluten-free/i);
  assert.match(result.output, /## Verified facts\nNo independent research or external sources were available/);
  assert.equal(result.findings.some(item => item.type === 'unsupported_product_claim'), true);
});

test('C: all three approved specialists receive the same client context and are consolidated', async () => {
  const task = makeTask();
  task.assignments = assignments(3);
  const calls = [];
  const result = await executeTaskWorkflow({
    task, assignments: task.assignments,
    runSpecialist: async ({ task: currentTask, assignment }) => {
      assert.deepEqual(currentTask.clientContext, task.clientContext);
      calls.push(assignment.employeeSlug);
      return `Contribution from ${assignment.employeeName}`;
    },
    consolidate: async ({ specialistResults }) => {
      assert.equal(specialistResults.length, 3);
      return '## Specialist contributions\nAll three contributions coordinated.';
    }, syncTask: noop, persist: noop, interSpecialistDelayMs: 0
  });
  assert.equal(calls.length, 3);
  assert.equal(result.specialistResults.filter(item => item.status === 'Succeeded').length, 3);
  assert.equal(result.status, 'Completed');
  assert.match(result.consolidatedOutput, /All three contributions coordinated/);
});

test('D and E: one specialist failure preserves successful output and stays partially completed', async () => {
  const task = makeTask();
  task.assignments = assignments(3);
  const result = await executeTaskWorkflow({
    task, assignments: task.assignments,
    runSpecialist: async ({ assignment }) => {
      if (assignment.employeeSlug === 'specialist-2') throw new Error('Mock service timeout');
      return `Saved output from ${assignment.employeeName}`;
    },
    consolidate: async ({ specialistResults }) => {
      assert.equal(specialistResults.filter(item => item.status === 'Succeeded').length, 2);
      assert.equal(specialistResults.find(item => item.status === 'Failed').error, 'Mock service timeout');
      return '## Partial coordination\nTwo contributions retained; one retry is needed.';
    }, syncTask: noop, persist: noop, interSpecialistDelayMs: 0
  });
  assert.equal(result.status, 'Partially completed');
  assert.notEqual(result.status, 'Completed');
  assert.match(result.specialistResults[0].output, /Saved output/);
  assert.equal(result.specialistResults[1].error, 'Mock service timeout');
  assert.match(result.consolidatedOutput, /Two contributions retained/);
  assert.match(result.consolidatedOutput, /Specialist execution disclosure/);
  assert.match(result.consolidatedOutput, /Specialist 2: failed\. Mock service timeout/);
});

test('F: unconfigured Google Sheets does not fail successful AI execution', async () => {
  const task = makeTask();
  task.assignments = assignments(1);
  const result = await executeTaskWorkflow({
    task, assignments: task.assignments,
    runSpecialist: async () => 'A useful individual deliverable.',
    consolidate: async () => '## Final report\nA coordinated report.',
    syncTask: async current => { current.sheetSyncStatus = 'not_configured'; }, persist: noop
  });
  assert.equal(result.status, 'Completed');
  assert.equal(result.executionStatus, 'Completed');
  assert.equal(result.sheetSyncStatus, 'not_configured');
});

test('G: existing single-specialist execution completes normally', async () => {
  const task = makeTask();
  task.assignments = assignments(1);
  let runs = 0;
  const result = await executeTaskWorkflow({
    task, assignments: task.assignments,
    runSpecialist: async () => { runs += 1; return 'Single specialist output.'; },
    consolidate: async ({ specialistResults }) => specialistResults[0].output,
    syncTask: noop, persist: noop
  });
  assert.equal(runs, 1);
  assert.equal(result.status, 'Completed');
  assert.match(result.consolidatedOutput, /Single specialist output/);
});

test('retry runs only failed specialists and retains prior successful outputs', async () => {
  const task = makeTask();
  task.assignments = assignments(2);
  task.specialistResults = [
    { ...task.assignments[0], status: 'Succeeded', output: 'Kept successful output.', attempts: 1 },
    { ...task.assignments[1], status: 'Failed', output: '', error: 'Transient failure.', attempts: 1 }
  ];
  task.status = 'Partially completed';
  const rerun = [];
  const result = await executeTaskWorkflow({
    task, assignments: task.assignments, retryOnlyFailures: true,
    runSpecialist: async ({ assignment }) => { rerun.push(assignment.employeeSlug); return 'Recovered output.'; },
    consolidate: async () => '## Complete report\nAll work is now included.',
    syncTask: noop, persist: noop
  });
  assert.deepEqual(rerun, ['specialist-2']);
  assert.equal(result.specialistResults[0].output, 'Kept successful output.');
  assert.equal(result.status, 'Completed');
});


test('validated social calendar skips the extra Project Manager Groq consolidation call', async () => {
  const task = {
    ...makeTask(),
    description: 'Prepare a 3-day organic social media calendar for Instagram, Facebook and TikTok. Generate exactly nine posts.'
  };
  const assignment = {
    employeeSlug: 'social-media-employee',
    employeeName: 'Social Media Employee',
    routineId: 'soc-draft-queue',
    responsibility: 'Create the requested calendar'
  };
  const platforms = ['Instagram', 'Facebook', 'TikTok'];
  const posts = [];
  for (let day = 1; day <= 3; day += 1) {
    for (const platform of platforms) {
      posts.push([
        `### Day ${day} — ${platform}`,
        'Format: Short post',
        'Visual concept: Show a general cycling preparation scene.',
        'Caption: Prepare for your next ride with a quick gear check.',
        'Hashtags: #Cycling #RideReady',
        'CTA: Tell us what you check before a ride.',
        'Purpose: Encourage audience conversation.'
      ].join('\n'));
    }
  }
  let consolidateCalls = 0;
  const result = await executeTaskWorkflow({
    task, assignments: [assignment],
    runSpecialist: async () => posts.join('\n\n'),
    consolidate: async () => { consolidateCalls += 1; throw new Error('Should not call PM consolidation'); },
    syncTask: noop, persist: noop
  });
  assert.equal(consolidateCalls, 0);
  assert.equal(result.status, 'Completed');
  assert.match(result.consolidatedOutput, /## At a glance/);
  assert.match(result.consolidatedOutput, /## Work product/);
  assert.match(result.consolidatedOutput, /## Recommendations/);
  assert.match(result.consolidatedOutput, /## Publishing checks/);
  assert.match(result.consolidatedOutput, /All 9 requested posts/);
});


test('quality cleanup preserves repeated required fields across separate social posts', async () => {
  const { auditConsolidatedOutput, validateSocialCalendarCompleteness } =
    await import('../execution-quality.mjs');
  const task = {
    ...makeTask(),
    description: 'Prepare a 3-day organic social media calendar for Instagram, Facebook and TikTok. Generate exactly nine posts.'
  };
  const platforms = ['Instagram', 'Facebook', 'TikTok'];
  const posts = [];
  for (let day = 1; day <= 3; day += 1) {
    for (const platform of platforms) {
      posts.push([
        `### Day ${day} — ${platform}`,
        'Format: Short post',
        'Visual concept: Show a general cycling preparation scene.',
        'Caption: Prepare for your next ride with a quick gear check.',
        'Hashtags: #Cycling #RideReady',
        'CTA: Tell us what you check before a ride.',
        'Purpose: Encourage audience conversation.'
      ].join('\n'));
    }
  }
  const audited = auditConsolidatedOutput(posts.join('\n\n'), task);
  const completeness = validateSocialCalendarCompleteness(audited.output, task);
  assert.equal(completeness.complete, true);
  assert.equal(completeness.foundPosts, 9);
  assert.deepEqual(completeness.missing, []);
});


}

// Merged from task-lifecycle.test.mjs; isolated scope preserves its original test helpers.
{
const assert = (await import('node:assert/strict')).default;
const test = (await import('node:test')).default;
const {
  TASK_STATUSES, TASK_TRANSITIONS, canonicalTaskStatus, normalizeTaskLifecycle,
  recordTaskApproval, taskNeedsApproval, transitionTask
} = await import('../task-lifecycle.mjs');
const { taskCanStart } = await import('../task-planning.mjs');
const { executeTaskWorkflow } = await import('../task-execution.mjs');
const at = '2026-12-16T10:00:00.000Z';

test('all canonical task states and declared transitions are enforced', () => {
  assert.deepEqual(TASK_STATUSES, [
    'Pending', 'Awaiting clarification', 'Awaiting approval', 'Running',
    'Partially completed', 'Completed', 'Failed'
  ]);
  for (const [from, destinations] of Object.entries(TASK_TRANSITIONS)) {
    for (const to of destinations) {
      const task = { status: from, statusHistory: [] };
      assert.equal(transitionTask(task, to, { at }).status, to, `${from} -> ${to}`);
      assert.equal(task.statusHistory.length, 1);
    }
    for (const to of TASK_STATUSES.filter(status => !destinations.includes(status) && status !== from)) {
      const task = { status: from, statusHistory: [] };
      assert.throws(() => transitionTask(task, to, { at }), /Invalid task status transition/,
        `${from} must reject ${to}`);
    }
  }
  assert.throws(() => transitionTask({}, 'Running'), /new task cannot transition directly/);
  assert.throws(() => transitionTask({ status: 'Pending' }, 'Unknown'), /Unknown task status/);
  assert.throws(() => transitionTask({ status: 'Pending' }, 'Pending'), /duplicate status transition rejected/);
});

test('clarification and approval gates block execution until their conditions are satisfied', () => {
  const clarification = {
    status: 'Awaiting clarification', planningStatus: 'needs_clarification',
    assignments: [{ employeeSlug: 'seo', routineId: 'research' }], assumptions: []
  };
  assert.equal(taskCanStart(clarification), false);
  assert.throws(() => transitionTask(clarification, 'Running'), /Invalid task status transition/);

  const approval = {
    status: 'Awaiting approval', requiresApproval: true,
    assignments: [{ employeeSlug: 'sales', routineId: 'outreach' }], assumptions: []
  };
  assert.equal(taskCanStart({ ...approval, planningStatus: 'ready' }), false);
  assert.throws(() => transitionTask({ ...approval, status: 'Pending' }, 'Running'), /requires recorded human approval/);
});

test('approval is explicit, attributable, timestamped and does not execute the task', () => {
  assert.equal(taskNeedsApproval('Send this offer to customers'), true);
  assert.equal(taskNeedsApproval('Publish the campaign post'), true);
  assert.equal(taskNeedsApproval('Edit the live website'), true);
  assert.equal(taskNeedsApproval('Spend money on paid ads'), true);
  assert.equal(taskNeedsApproval('Draft a campaign plan'), false);

  const task = { id: 'approval-1', status: 'Awaiting approval', requiresApproval: true, statusHistory: [] };
  assert.throws(() => recordTaskApproval(task, { approvedBy: '', at }), /Enter the name/);
  recordTaskApproval(task, { approvedBy: 'Alex Reviewer', at });
  assert.equal(task.status, 'Pending');
  assert.deepEqual(task.approval, { approvedBy: 'Alex Reviewer', approvedAt: at });
  assert.equal(task.statusHistory.at(-1).by, 'Alex Reviewer');
  assert.match(task.statusHistory.at(-1).reason, /draft preparation only/);
  assert.equal(task.startedAt, undefined);
  assert.throws(() => recordTaskApproval(task, { approvedBy: 'Alex Reviewer', at }), /not awaiting approval/);
  assert.equal(taskCanStart({ ...task, planningStatus: 'ready', assignments: [{ employeeSlug: 'sales', routineId: 'outreach' }], assumptions: [] }), true);
});

test('duplicate execution is blocked by canonical state and successful outputs survive failures', async () => {
  const running = {
    status: 'Running', planningStatus: 'ready', assignments: [{ employeeSlug: 'seo', routineId: 'audit' }], assumptions: []
  };
  assert.equal(taskCanStart(running), false);
  assert.throws(() => transitionTask(running, 'Pending'), /Invalid task status transition/);

  const task = {
    status: 'Running', statusHistory: [], assignments: [
      { employeeSlug: 'seo', routineId: 'audit' },
      { employeeSlug: 'sales', routineId: 'outreach' }
    ], specialistResults: [], finalReviewStatus: 'Running'
  };
  const results = [
    { employeeSlug: 'seo', routineId: 'audit', status: 'Succeeded', output: 'Preserved SEO output.' },
    { employeeSlug: 'sales', routineId: 'outreach', status: 'Failed', output: '', error: 'Actual specialist failure.' }
  ];
  task.specialistResults = results;
  task.finalReviewStatus = 'Completed';
  assert.throws(() => transitionTask(task, 'Completed'), /failed required execution/);
  transitionTask(task, 'Partially completed', { at, reason: 'One specialist failed.' });
  assert.equal(task.specialistResults[0].output, 'Preserved SEO output.');
  assert.equal(task.specialistResults[1].error, 'Actual specialist failure.');
});

test('concurrent duplicate workflow execution for the same task is rejected', async () => {
  const task = { id: 'one-active-run', assignments: [{ employeeSlug: 'seo', routineId: 'audit' }] };
  let entered;
  const waiting = new Promise(resolve => { entered = resolve; });
  let release;
  const held = new Promise(resolve => { release = resolve; });
  const run = executeTaskWorkflow({
    task, assignments: task.assignments,
    runSpecialist: async () => { entered(); await held; return 'Specialist output.'; },
    consolidate: async () => 'Reviewed report.', syncTask: async () => {}, persist: async () => {}
  });
  await waiting;
  await assert.rejects(() => executeTaskWorkflow({
    task, assignments: task.assignments,
    runSpecialist: async () => 'Duplicate output.', consolidate: async () => 'Duplicate report.',
    syncTask: async () => {}, persist: async () => {}
  }), /already running/);
  release();
  assert.equal((await run).status, 'Completed');
});

test('legacy history remains intact and status aliases normalize without losing output', () => {
  const legacy = {
    id: 'legacy-1', status: 'Ready for review', output: 'Existing answer',
    assignments: [{ employeeSlug: 'seo', routineId: 'audit' }],
    specialistResults: [], createdAt: at,
    statusHistory: [{ from: null, to: 'Ready for review', at, by: 'Legacy system' }]
  };
  const normalized = normalizeTaskLifecycle(legacy);
  assert.equal(canonicalTaskStatus(legacy), 'Pending');
  assert.equal(normalized.status, 'Pending');
  assert.equal(normalized.legacyStatus, 'Ready for review');
  assert.equal(normalized.output, 'Existing answer');
  assert.equal(normalized.id, legacy.id);
  assert.deepEqual(normalized.statusHistory, legacy.statusHistory);

  const invalidCompletedLegacy = normalizeTaskLifecycle({
    status: 'Completed', output: 'Keep this text', specialistResults: [{ status: 'Failed' }]
  });
  assert.equal(invalidCompletedLegacy.status, 'Failed');
  assert.equal(invalidCompletedLegacy.output, 'Keep this text');
});

test('completion requires every specialist and Project Manager final review', () => {
  const task = {
    status: 'Running', statusHistory: [],
    assignments: [{ employeeSlug: 'seo', routineId: 'audit' }],
    specialistResults: [{ employeeSlug: 'seo', routineId: 'audit', status: 'Succeeded' }],
    finalReviewStatus: 'Waiting'
  };
  assert.throws(() => transitionTask(task, 'Completed'), /Project Manager review succeeds/);
  task.finalReviewStatus = 'Completed';
  transitionTask(task, 'Completed', { at });
  assert.equal(task.status, 'Completed');
  assert.throws(() => transitionTask(task, 'Running'), /Invalid task status transition/);
});

}
