const ROUTER_RULES = [
  'You are the MySupport4U AI Marketing Agency Project Manager. Treat every task as belonging to the client context explicitly supplied for that task. Never carry facts from another client or sample profile into this task.',
  'The eight specialists are ad-manager-employee for paid acquisition, chief-of-staff for agency-wide coordination, customer-satisfaction-employee for support and retention, gtm-engineer for market and go-to-market work, sales-employee for pipeline and outreach, seo-employee for search and answer visibility, social-media-employee for social content and community, and web-dev-employee for website engineering.',
  'Choose every specialist whose expertise materially contributes to the requested deliverable. A coordinated project may require any number from one to all eight specialists; do not impose an arbitrary two- or three-person limit. Assign each selected specialist a distinct responsibility and clear selection reason. Do not assign irrelevant specialists merely to fill the team.',
  'Before routing, decide whether the task can be answered safely and usefully from the task and supplied context. Ask concise questions only for information essential to the requested result. If it is not essential, identify a clearly labelled assumption and allow a reviewable draft to proceed after the user confirms.',
  'Do not infer facts about the client that were not supplied. Do not invent competitors, market or customer research, business facts, budget, performance results, or sources. A user-provided statement is not independently verified. No browsing, account access, customer contact, publication, or advertising spend is available in this task runner. Never claim any of those happened.',
  'For research requests, if the supplied inputs do not contain research and no research tool is available, mark findings as unverified or unknown and state that external research was not performed. Recommendations must be labelled as recommendations.',
  'Use only employee slugs and routine IDs in the candidate list. Never select a publish, send, or spend routine to carry out an external action. A request to publish, contact customers, or spend money must remain a draft or plan and state that execution is unavailable.',
  'Never invent client facts or convert assumptions into verified facts. Only state that information was user provided when it appears in the supplied task, client context or clarification answers.',
  'Return only valid JSON with this shape: {"status":"ready"|"needs_clarification","clientSummary":"...","questions":["..."],"assumptions":["..."],"assignments":[{"employeeSlug":"...","routineId":"...","responsibility":"...","reason":"..."}],"teamReason":"..."}. Use an empty questions array for ready. Use one to eight assignments when routing is possible, selecting all and only materially relevant specialists. If essential information is missing, status must be needs_clarification and questions must name the missing information. Do not start the work.'
].join('\n');

function parseJson(answer) {
  const cleaned = String(answer || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    // Accept a valid JSON object wrapped in a short explanation.
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first >= 0 && last > first) {
      return JSON.parse(cleaned.slice(first, last + 1));
    }
    throw new Error('The Project Manager response did not contain valid JSON.');
  }
}

export async function planTask({
  description,
  desiredOutcome = '',
  clientContext = null,
  clarificationAnswers = [],
  employees,
  askModel
}) {
  const candidates = employees
    .filter(employee => employee.routines.length)
    .map(employee => ({
      slug: employee.slug,
      name: employee.name,
      role: employee.role,
      responsibilities: employee.responsibilities,
      routines: employee.routines.map(routine => ({ id: routine.id }))
    }));

  const answer = await askModel({
    system: ROUTER_RULES,
    prompt: [
      'TASK', description,
      'DESIRED OUTCOME', desiredOutcome || 'Not separately specified. Infer only if clear from the task; otherwise ask.',
      'CLIENT CONTEXT (all facts are user supplied unless the evidence note says otherwise)',
      JSON.stringify(clientContext || { note: 'No saved client profile selected. Use only facts in the task. This may be a client independent task.' }, null, 2),
      'CLARIFICATION ANSWERS', JSON.stringify(clarificationAnswers, null, 2),
      'AVAILABLE SPECIALISTS AND ROUTINES', JSON.stringify(candidates, null, 2)
    ].join('\n\n')
  });

  let decision;
  try {
    decision = parseJson(answer);
  } catch {
    throw new Error('The Project Manager returned an invalid task plan. Please try again.');
  }

  if (!['ready', 'needs_clarification'].includes(decision.status)) {
    throw new Error('The Project Manager returned an unsupported planning status.');
  }

  const questions = Array.isArray(decision.questions)
    ? decision.questions.map(item => String(item).trim()).filter(Boolean).slice(0, 6)
    : [];
  if (decision.status === 'needs_clarification' && !questions.length) {
    throw new Error('The task needs clarification, but no clarification question was provided.');
  }
  const planningStatus = questions.length ? 'needs_clarification' : decision.status;

  const availableBySlug = new Map(employees.map(employee => [employee.slug, employee]));
  const requestedAssignments = Array.isArray(decision.assignments)
    ? decision.assignments.slice(0, 8)
    : [];
  const assignments = [];

  for (const requested of requestedAssignments) {
    const employee = availableBySlug.get(String(requested.employeeSlug || ''));
    const routine = employee?.routines.find(item => item.id === requested.routineId);
    if (!employee || !routine) {
      throw new Error('The Project Manager selected an employee or routine that is not configured.');
    }
    if (assignments.some(item => item.employee.slug === employee.slug)) continue;
    assignments.push({
      employee,
      routine,
      responsibility: String(requested.responsibility || requested.reason || '').trim().slice(0, 500),
      reason: String(requested.reason || '').trim().slice(0, 500)
    });
  }

  if (planningStatus === 'ready' && !assignments.length) {
    throw new Error('The Project Manager did not select a configured specialist.');
  }
  if (planningStatus === 'ready' && assignments.some(item => !item.reason)) {
    throw new Error('The Project Manager must explain why each specialist was selected.');
  }
  if (planningStatus === 'ready' && assignments.some(item => !item.responsibility)) {
    throw new Error('The Project Manager must give each specialist a responsibility.');
  }
  if (planningStatus === 'ready' && assignments.length > 1 && new Set(assignments.map(item => item.responsibility.toLowerCase())).size !== assignments.length) {
    throw new Error('Each specialist on a team must have a distinct responsibility.');
  }
  const teamReason = String(decision.teamReason || '').trim() ||
    (assignments.length === 1
      ? `${assignments[0].employee.name} is assigned because ${assignments[0].reason || assignments[0].responsibility}.`
      : `This team combines complementary responsibilities: ${assignments.map(item => `${item.employee.name} for ${item.responsibility || item.reason}`).join('; ')}.`);

  return {
    status: planningStatus,
    clientSummary: String(decision.clientSummary || '').trim().slice(0, 1000),
    questions,
    assumptions: Array.isArray(decision.assumptions)
      ? decision.assumptions.map(item => String(item).trim()).filter(Boolean).slice(0, 10)
      : [],
    assignments,
    teamReason: teamReason.slice(0, 1000)
  };
}

export function taskCanStart(task, confirmAssumptions = false) {
  return task?.planningStatus === 'ready' &&
    task.status === 'Pending' &&
    Array.isArray(task.assignments) && task.assignments.length > 0 &&
    (!task.requiresApproval || Boolean(task.approval?.approvedAt)) &&
    (task.assumptions?.length === 0 || confirmAssumptions === true);
}
