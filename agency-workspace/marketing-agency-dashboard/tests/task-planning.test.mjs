// Consolidated test suite. Original test cases are retained in isolated scopes.
// Merged from task-planning.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { DEMO_CLIENT_PROFILE, clientProfileForTask, normalizeClientContext } = await import('../client-context.mjs');
const { planTask, taskCanStart } = await import('../task-planning.mjs');
const employees = [
  { slug: 'ad-manager-employee', name: 'Ad Manager', role: 'Paid acquisition', responsibilities: 'Paid media', routines: [{ id: 'ads-creative-studio' }] },
  { slug: 'gtm-engineer', name: 'GTM Engineer', role: 'Go to market', responsibilities: 'Research and launch', routines: [{ id: 'gtm-intake-and-dashboard' }] },
  { slug: 'social-media-employee', name: 'Social Media', role: 'Social media', responsibilities: 'Social content', routines: [{ id: 'soc-draft-queue' }] }
];

function modelReturning(decision, inspect = () => {}) {
  return async request => {
    inspect(request);
    return JSON.stringify(decision);
  };
}

test('A: a new non-sample business business context is passed into planning', async () => {
  let prompt = '';
  const plan = await planTask({
    description: 'Draft a launch post for the new commuter helmet.',
    desiredOutcome: 'Get existing customers interested in the launch.',
    clientContext: { name: 'Northstar Bikes', industry: 'Cycling', productOrService: 'Commuter helmet', marketLocation: 'Finland', source: 'user-provided' },
    employees,
    askModel: modelReturning({
      status: 'ready', clientSummary: 'Northstar Bikes context was supplied.', questions: [], assumptions: [],
      assignments: [{ employeeSlug: 'social-media-employee', routineId: 'soc-draft-queue', reason: 'Creates social drafts.' }], teamReason: 'One social specialist can produce this draft.'
    }, request => { prompt = request.prompt; })
  });
  assert.match(prompt, /Northstar Bikes/);
  assert.match(prompt, /Commuter helmet/);
  assert.equal(plan.assignments[0].employee.slug, 'social-media-employee');
  assert.equal(plan.status, 'ready');
});

test('B: missing essential product details require clarification and cannot start', async () => {
  const plan = await planTask({
    description: 'Write product page copy for my new product.',
    employees,
    askModel: modelReturning({
      status: 'needs_clarification', clientSummary: 'Product details are missing.',
      questions: ['What is the product and which verified features can the copy claim?'], assumptions: [],
      assignments: [{ employeeSlug: 'gtm-engineer', routineId: 'gtm-intake-and-dashboard', reason: 'Supports offer positioning.' }], teamReason: 'GTM will shape the product message.'
    })
  });
  assert.equal(plan.status, 'needs_clarification');
  assert.equal(taskCanStart({ status: 'Awaiting clarification', planningStatus: plan.status, assignments: plan.assignments, assumptions: plan.assumptions }), false);
});

test('C: sufficient task information produces a reviewable ready plan', async () => {
  const plan = await planTask({
    description: 'Draft a three-sentence Instagram caption announcing our Saturday store opening from 10:00 to 16:00.',
    desiredOutcome: 'Tell local customers when the store is open.',
    clientContext: { name: 'Maple Books', industry: 'Retail', marketLocation: 'Tallinn', source: 'user-provided' },
    employees,
    askModel: modelReturning({
      status: 'ready', clientSummary: 'A short opening announcement.', questions: [], assumptions: [],
      assignments: [{ employeeSlug: 'social-media-employee', routineId: 'soc-draft-queue', reason: 'Creates social copy.' }], teamReason: 'A social copy draft is self-contained.'
    })
  });
  assert.equal(plan.status, 'ready');
  assert.equal(taskCanStart({ status: 'Pending', planningStatus: plan.status, assignments: plan.assignments, assumptions: plan.assumptions }), true);
});

test('D: generic sample context keeps uncertain budget blank', async () => {
  const context = clientProfileForTask(DEMO_CLIENT_PROFILE);
  assert.equal(context.source, 'demonstration');
  assert.equal(context.budget, '');
  assert.match(context.evidenceNote, /not been independently verified/);
  const plan = await planTask({
    description: 'Prepare a social post draft for one of the food categories.',
    clientContext: context,
    employees,
    askModel: modelReturning({
      status: 'ready', clientSummary: 'Uses the sample profile only.', questions: [],
      assumptions: ['The draft will avoid prices and specific menu claims because these are unknown.'],
      assignments: [{ employeeSlug: 'social-media-employee', routineId: 'soc-draft-queue', reason: 'Creates social drafts.' }], teamReason: 'One specialist can prepare a reviewable draft.'
    })
  });
  assert.equal(plan.status, 'ready');
  assert.equal(taskCanStart({ status: 'Pending', planningStatus: plan.status, assignments: plan.assignments, assumptions: plan.assumptions }), false);
  assert.equal(taskCanStart({ status: 'Pending', planningStatus: plan.status, assignments: plan.assignments, assumptions: plan.assumptions }, true), true);
  assert.equal(normalizeClientContext({ name: 'Another business' }).productOrService, '');
});

test('A coordinated request can propose and explain multiple specialists', async () => {
  const plan = await planTask({
    description: 'Prepare a launch plan with a landing page outline and social launch drafts.',
    employees,
    askModel: modelReturning({
      status: 'ready', clientSummary: 'A coordinated launch deliverable.', questions: [], assumptions: [],
      assignments: [
        { employeeSlug: 'gtm-engineer', routineId: 'gtm-intake-and-dashboard', reason: 'Owns the launch sequence and positioning.' },
        { employeeSlug: 'social-media-employee', routineId: 'soc-draft-queue', reason: 'Prepares the social launch drafts.' }
      ], teamReason: 'The GTM plan and channel drafts need coordinated inputs from both specialists.'
    })
  });
  assert.equal(plan.assignments.length, 2);
  assert.match(plan.teamReason, /coordinated/);
  assert.equal(taskCanStart({ status: 'Pending', planningStatus: plan.status, assignments: plan.assignments, assumptions: plan.assumptions }), true);
});

test('A ready plan without a selection explanation is rejected', async () => {
  await assert.rejects(() => planTask({
    description: 'Write a short social caption for our store.',
    employees,
    askModel: modelReturning({
      status: 'ready', questions: [], assumptions: [],
      assignments: [{ employeeSlug: 'social-media-employee', routineId: 'soc-draft-queue', reason: '' }], teamReason: ''
    })
  }), /must explain/);
});

}
