import { auditConsolidatedOutput, extractSocialCalendarPosts, findSpecialistContradictions, validateSocialCalendarCompleteness, validateSocialContentGrounding } from './execution-quality.mjs';
import { transitionTask } from './task-lifecycle.mjs';
const activeTaskRuns = new Set();

function assignmentKey(assignment) {
  return `${assignment.employeeSlug}:${assignment.routineId}`;
}

function cloneResult(result) {
  return { ...result };
}

function validateProjectManagerReport(output, task) {
  const brief = String(task.description || '').toLowerCase();
  const isCampaignPlan = /campaign|marketing/.test(brief) && /30[ -]day/.test(brief);
  if (!isCampaignPlan) return { applicable: false, complete: true, missing: [] };
  const text = String(output || '');
  const required = [
    ['Executive summary', /executive summary/i],
    ['Key recommendations', /key recommendations/i],
    ['Employee contribution review', /employee contribution|specialist contribution/i],
    ['Prioritised 30-day implementation plan', /30[ -]day implementation plan|implementation plan/i],
    ['Proposed advertising budget', /advertising budget|paid media budget/i],
    ['KPIs and success indicators', /\bKPIs?\b|success indicators/i],
    ['Risks, assumptions and verification', /risks|assumptions|verification/i]
  ];
  const missing = required.filter(([, pattern]) => !pattern.test(text)).map(([name]) => name);
  return { applicable: true, complete: missing.length === 0, missing };
}

function deterministicTeamReport(task, assignments, results, consistencyFindings, reviewNote = '') {
  const sections = [
    '# Campaign delivery report',
    '',
    '## Executive summary',
    `- Task: ${String(task.description || task.title || 'Approved project task').slice(0, 500)}`,
    `- Specialist contributions: ${results.filter(item => item.status === 'Succeeded').length} of ${assignments.length} succeeded.`,
    '- This report is assembled from the recorded specialist outputs. It is not an independent AI fact-check or external verification.',
    '',
    '## Specialist contributions'
  ];
  for (const assignment of assignments) {
    const result = results.find(item => assignmentKey(item) === assignmentKey(assignment));
    sections.push('', `### ${result?.employeeName || assignment.employeeName || assignment.employeeSlug}`);
    sections.push(`Status: ${result?.status || 'Not run'}`);
    if (assignment.responsibility || assignment.reason) sections.push(`Responsibility: ${assignment.responsibility || assignment.reason}`);
    const output = String(result?.output || result?.rawOutput || '').trim();
    if (output) sections.push(output.slice(0, 3200) + (output.length > 3200 ? '\\n\\n[Contribution excerpt; full specialist output remains in its individual result.]' : ''));
    else if (result?.error) sections.push(`Execution note: ${String(result.error).slice(0, 500)}`);
  }
  sections.push('', '## Cross-specialist consistency checks');
  if (consistencyFindings.length) sections.push(...consistencyFindings.map(item => `- ${item.action} ${item.text}`));
  else sections.push('- Automated text comparison did not identify a direct contradiction. This is not a full fact check.');
  sections.push('', '## Before implementation',
    '- Verify all figures, budgets, pricing, market claims, product details and external references before publishing.',
    '- Obtain approval before spending money, launching campaigns or contacting prospects.',
    '- Review each specialist contribution and confirm assumptions with the business owner.');
  if (reviewNote) sections.push('', '## Review disclosure', `- ${reviewNote}`);
  return sections.join('\n').slice(0, 30000);
}

async function executeTaskWorkflowRun({
  task,
  assignments,
  runSpecialist,
  consolidate,
  syncTask,
  persist,
  retryOnlyFailures = false,
  interSpecialistDelayMs = 20000,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms))
}) {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    throw new Error('The approved task plan contains no specialist assignments.');
  }

  const now = new Date().toISOString();
  const retryingFinalReview = retryOnlyFailures && task.finalReviewStatus === 'Failed';
  task.startedAt ||= now;
  if (!task.status) transitionTask(task, 'Pending', { at: now, reason: 'Execution initialized.' });
  if (task.status !== 'Running') {
    transitionTask(task, 'Running', { at: now, reason: retryOnlyFailures ? 'Retry started.' : 'Execution started.' });
  }
  task.finalReviewStatus = 'Waiting';
  task.specialistResults = Array.isArray(task.specialistResults) ? task.specialistResults : [];
  await persist(task);

  const syncSafely = async operation => {
    try {
      await syncTask(task, operation);
    } catch (error) {
      task.sheetSyncStatus = 'failed';
      task.sheetSyncError = String(error?.message || error).slice(0, 1000);
    }
  };
  await syncSafely(retryOnlyFailures ? 'update' : 'create');

  const priorByKey = new Map(task.specialistResults.map(result => [assignmentKey(result), result]));
  const pending = assignments.filter(assignment => {
    const previous = priorByKey.get(assignmentKey(assignment));
    return retryOnlyFailures ? previous?.status === 'Failed' : previous?.status !== 'Succeeded';
  });
  if (retryOnlyFailures && !pending.some(assignment => priorByKey.get(assignmentKey(assignment))?.status === 'Failed') && !retryingFinalReview) {
    throw new Error('There are no failed specialists to retry.');
  }

  for (const [pendingIndex, assignment] of pending.entries()) {
    const key = assignmentKey(assignment);
    const prior = priorByKey.get(key);
    const result = {
      ...(prior || {}),
      employeeSlug: assignment.employeeSlug,
      employeeName: assignment.employeeName,
      routineId: assignment.routineId,
      responsibility: assignment.responsibility || assignment.reason || '',
      reason: assignment.reason || '',
      status: 'Running',
      output: prior?.output || '',
      error: '',
      attempts: (prior?.attempts || 0) + 1,
      startedAt: new Date().toISOString(),
      finishedAt: ''
    };
    priorByKey.set(key, result);
    task.specialistResults = assignments.map(item => cloneResult(priorByKey.get(assignmentKey(item)) || {
      employeeSlug: item.employeeSlug,
      employeeName: item.employeeName,
      routineId: item.routineId,
      responsibility: item.responsibility || item.reason || '',
      reason: item.reason || '',
      status: 'Waiting',
      output: '',
      error: '',
      attempts: 0
    }));
    task.updatedAt = new Date().toISOString();
    await persist(task);

    try {
      const output = await runSpecialist({ task, assignment });
      if (!String(output || '').trim()) throw new Error('Specialist returned an empty output.');
      result.rawOutput = String(output).slice(0, 25000);
      const screened = auditConsolidatedOutput(result.rawOutput, task);
      result.output = screened.output.slice(0, 30000);
      result.status = 'Succeeded';
      result.qualityFindings = screened.findings;
    } catch (error) {
      result.status = 'Failed';
      result.error = String(error?.message || error).slice(0, 3000);
    }
    result.finishedAt = new Date().toISOString();
    priorByKey.set(key, result);
    task.specialistResults = assignments.map(item => cloneResult(priorByKey.get(assignmentKey(item)) || {
      employeeSlug: item.employeeSlug,
      employeeName: item.employeeName,
      routineId: item.routineId,
      responsibility: item.responsibility || item.reason || '',
      reason: item.reason || '',
      status: 'Waiting',
      output: '',
      error: '',
      attempts: 0
    }));
    task.updatedAt = result.finishedAt;
    await persist(task);
    // Leave room in the shared per-minute token allowance before the next specialist request.
    if (pendingIndex < pending.length - 1) {
      if (interSpecialistDelayMs > 0) await wait(interSpecialistDelayMs);
    }
  }

  const results = assignments.map(item => cloneResult(priorByKey.get(assignmentKey(item))));
  const successful = results.filter(result => result.status === 'Succeeded');
  const failed = results.filter(result => result.status !== 'Succeeded');
  const consistencyFindings = findSpecialistContradictions(results);
  task.consolidatedOutput = '';
  task.qualityFindings = [...results.flatMap(result => result.qualityFindings || []), ...consistencyFindings];
  task.finalReviewError = '';

  if (successful.length) {
    try {
      // A complete, validated social calendar already contains the required
      // specialist deliverable. Avoid a fourth Groq call for PM consolidation.
      const rawSpecialistReport = successful.length === 1 &&
        successful[0].employeeSlug === 'social-media-employee'
        ? (successful[0].rawOutput || successful[0].output)
        : '';
      // Audit the complete specialist report first. This normalizes bold field
      // labels, repairs safe missing fields and removes unsupported claims
      // before extraction, including Post N headings with a separate Platform field.
      const repairedSpecialistReport = rawSpecialistReport
        ? auditConsolidatedOutput(rawSpecialistReport, task).output
        : '';
      const specialistPosts = repairedSpecialistReport
        ? extractSocialCalendarPosts(repairedSpecialistReport, task)
        : '';
      const specialistCalendar = specialistPosts
        ? validateSocialCalendarCompleteness(specialistPosts, task)
        : null;
      const useDeterministicCalendarReport = Boolean(specialistCalendar?.applicable && specialistCalendar.complete);
      const calendarReport = useDeterministicCalendarReport
        ? [
            '## At a glance',
            '- Deliverable: a complete organic social media plan covering the requested post count and platforms.',
            '- The drafts use the task brief as their source. Confirm brand-specific product details and claims before publishing.',
            '',
            '## Work product',
            specialistPosts,
            '',
            '## Recommendations',
            '- Review each platform draft against the final product information and brand voice before scheduling.',
            '- Adapt the visual concepts to creative assets that are actually available.',
            '- Check that each call to action matches the destination or action the business can support.',
            '',
            '## Publishing checks',
            '- Confirm the brand name, product details and intended audience.',
            '- Verify every product, safety, performance, price and availability statement against approved evidence.',
            '- Check links, hashtags, spelling, platform specifications and creative assets.',
            '- Obtain the required approval before publishing.'
          ].join('\n')
        : null;
      const rawFinal = useDeterministicCalendarReport
        ? calendarReport
        : retryingFinalReview
          ? deterministicTeamReport(task, assignments, results, consistencyFindings,
              'AI Project Manager review previously timed out. This report was assembled deterministically from the saved specialist outputs.')
          : await consolidate({ task, assignments, specialistResults: results, consistencyFindings });
      if (!String(rawFinal || '').trim()) throw new Error('Project Manager final review returned an empty report.');
      const reviewed = auditConsolidatedOutput(String(rawFinal), task);
      const consistencySection = [
        '',
        '## Cross-specialist consistency review',
        ...(consistencyFindings.length
          ? consistencyFindings.map(item => `- ${item.action} ${item.text}`)
          : ['- Automatic text comparison did not identify a direct contradiction. This is not a full fact check.'])
      ];
      const executionSection = [
        '',
        '## Specialist execution disclosure',
        ...(useDeterministicCalendarReport
          ? ['- Final review: automated completeness and content checks were used; an additional AI Project Manager consolidation request was not run for this validated calendar.']
          : []),
        ...results.map(result => result.status === 'Succeeded'
          ? `- ${result.employeeName}: completed successfully.`
          : `- ${result.employeeName}: failed. ${result.error || 'No successful output was recorded.'}`)
      ];
      const managerReport = validateProjectManagerReport(reviewed.output, task);\n      const completion = validateSocialCalendarCompleteness(reviewed.output, task);
      const grounding = validateSocialContentGrounding(reviewed.output, task);
      if ((completion.applicable && !completion.complete) || (grounding.applicable && !grounding.complete) || (managerReport.applicable && !managerReport.complete)) {
        const completionSection = [
          '',
          '## Completion check — not ready',
          ...(completion.applicable ? [
            `- Required posts: ${completion.expectedPosts}. Complete posts found: ${completion.foundPosts}.`,
            ...completion.missing.map(item => `- ${item}`)
          ] : []),
          ...(grounding.applicable && !grounding.complete ? [
            '- Unsupported business details remain in the social content and must be corrected before approval.',
            ...grounding.issues.map(item => `- ${item}`)
          ] : []),
          '- This draft must not be treated as a finished campaign.'
        ];
        task.consolidatedOutput = [reviewed.output, ...completionSection, ...consistencySection, ...executionSection].join('\n').slice(0, 30000);
        task.finalReviewStatus = 'Failed';
        const errors = [
          ...(completion.applicable && !completion.complete ? [`Deliverable completeness check failed: ${completion.missing.join('; ')}`] : []),
          ...(grounding.applicable && !grounding.complete ? [`Content grounding check failed: ${grounding.issues.join('; ')}`] : []),\n          ...(managerReport.applicable && !managerReport.complete ? [`Project Manager report missing: ${managerReport.missing.join('; ')}`] : [])
        ];
        task.finalReviewError = errors.join(' | ').slice(0, 3000);
      } else {
        const completionSection = completion.applicable
          ? ['', '## Completion check', (/\btopic\b/i.test(`${task.description || ''} ${task.desiredOutcome || ''}`)
              ? `- All ${completion.expectedPosts} requested posts include platform, topic, format, visual concept, caption, hashtags and CTA.`
              : `- All ${completion.expectedPosts} requested posts include format, visual concept, caption, hashtags, CTA and purpose.`)]
          : [];
        task.consolidatedOutput = [reviewed.output, ...completionSection, ...consistencySection, ...executionSection].join('\n').slice(0, 30000);
        task.finalReviewStatus = 'Completed';
      }
      task.output = task.consolidatedOutput;
      task.qualityFindings = [...task.qualityFindings, ...reviewed.findings];
    } catch (error) {
      // Never discard completed specialist work because the single AI reviewer timed out.
      const reviewError = String(error?.message || error).slice(0, 1000);
      const fallback = deterministicTeamReport(task, assignments, results, consistencyFindings,
        `AI Project Manager review was unavailable (${reviewError}). This report was assembled deterministically from saved specialist outputs and requires human review.`);
      task.consolidatedOutput = fallback;
      task.output = fallback;
      task.finalReviewStatus = 'Failed';
      task.finalReviewMode = 'deterministic_fallback';
      task.finalReviewError = `Project Manager review unavailable: ${reviewError}`;
    }
  } else {
    task.finalReviewStatus = 'Skipped: no successful specialist output';
  }

  const everySpecialistSucceeded = failed.length === 0;
  if (everySpecialistSucceeded && task.finalReviewStatus === 'Completed') {
    transitionTask(task, 'Completed', { reason: 'All assigned specialists and Project Manager review succeeded.' });
  } else if (successful.length) {
    transitionTask(task, 'Partially completed', { reason: 'At least one required specialist or final review failed.' });
  } else {
    transitionTask(task, 'Failed', { reason: 'No required specialist produced a successful output.' });
  }

  const errors = failed.map(result => `${result.employeeName}: ${result.error || 'No successful output was recorded.'}`);
  if (task.finalReviewError) errors.push(`Project Manager final review: ${task.finalReviewError}`);
  task.error = errors.join('\n');
  task.finishedAt = new Date().toISOString();
  task.updatedAt = task.finishedAt;
  await syncSafely('update');
  await persist(task);
  return task;
}

export async function executeTaskWorkflow(args) {
  const taskId = String(args?.task?.id || '');
  if (!taskId) throw new Error('Task ID is required to start execution.');
  if (activeTaskRuns.has(taskId)) throw new Error('This task is already running. Duplicate execution was rejected.');
  activeTaskRuns.add(taskId);
  try {
    return await executeTaskWorkflowRun(args);
  } finally {
    activeTaskRuns.delete(taskId);
  }
}
