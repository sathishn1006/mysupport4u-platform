// Consolidated test suite. Original test cases are retained in isolated scopes.
// Merged from social-calendar-completeness.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { validateSocialCalendarCompleteness, auditConsolidatedOutput, validateSocialContentGrounding } = await import('../execution-quality.mjs');
const { executeTaskWorkflow } = await import('../task-execution.mjs');
const task = {
  id: 'social-calendar-test',
  description: 'Create a practical 3-day organic social media content plan for Instagram, Facebook and TikTok. One post per day on each platform.',
  status: 'Pending',
  assignments: [{ employeeSlug: 'social-media-employee', employeeName: 'Social Media Employee', routineId: 'organic-content', responsibility: 'Create the plan.' }]
};

function post(day, platform, overrides = {}) {
  const fields = {
    format: 'Short-form video',
    'visual concept': 'Show a cyclist preparing a bicycle before a ride.',
    caption: 'A little preparation can make every ride feel more organised.',
    hashtags: '#CyclingLife #BikeEveryday',
    CTA: 'Share your favourite pre-ride habit.',
    purpose: 'Encourage comments and practical discussion.',
    ...overrides
  };
  return [`### Day ${day} — ${platform}`, ...Object.entries(fields).map(([key, value]) => `- ${key[0].toUpperCase()}${key.slice(1)}: ${value}`)].join('\n');
}

function completePlan() {
  return [1, 2, 3].flatMap(day => ['Instagram', 'Facebook', 'TikTok'].map(platform => post(day, platform))).join('\n\n');
}

test('all nine posts with six required fields pass the completeness check', () => {
  const result = validateSocialCalendarCompleteness(completePlan(), task);
  assert.equal(result.applicable, true);
  assert.equal(result.complete, true);
  assert.equal(result.expectedPosts, 9);
  assert.equal(result.foundPosts, 9);
  assert.deepEqual(result.missing, []);

  const fivePostTask = {
    description: 'Create a 5-post organic social media content plan for Instagram and Facebook.',
    desiredOutcome: 'Produce exactly five posts across the requested platforms.'
  };
  const fivePosts = [
    post(1, 'Instagram'), post(1, 'Facebook'), post(2, 'Instagram'),
    post(2, 'Facebook'), post(3, 'Instagram')
  ].join('\n\n');
  const fivePostResult = validateSocialCalendarCompleteness(fivePosts, fivePostTask);
  assert.equal(fivePostResult.applicable, true);
  assert.equal(fivePostResult.complete, true);
  assert.equal(fivePostResult.expectedPosts, 5);
  assert.equal(fivePostResult.foundPosts, 5);
  const overproduced = validateSocialCalendarCompleteness(`${fivePosts}\n\n${post(3, 'Facebook')}\n\n${post(4, 'Instagram')}\n\n${post(4, 'Facebook')}\n\n${post(5, 'Facebook')}`, fivePostTask);
  assert.equal(overproduced.complete, false);
  assert.ok(overproduced.missing.some(item => /Expected exactly 5 posts; found 9/.test(item)));
});

test('missing platform posts fail the completeness check', () => {
  const result = validateSocialCalendarCompleteness(completePlan().replace(post(2, 'Facebook'), ''), task);
  assert.equal(result.complete, false);
  assert.ok(result.missing.some(item => item.includes('Day 2 — Facebook: post missing')));
});

test('missing caption, hashtags, CTA, format, visual concept or purpose fails the post', () => {
  for (const field of ['format', 'visual concept', 'caption', 'hashtags', 'CTA', 'purpose']) {
    const result = validateSocialCalendarCompleteness(
      completePlan().replace(post(1, 'Instagram'), post(1, 'Instagram', { [field]: '—' })), task
    );
    assert.equal(result.complete, false, `${field} should be required`);
    assert.ok(result.missing.some(item => item.includes(`Day 1 — Instagram: missing ${field}`)));
  }
});

test('completeness check is not applied to unrelated task types', () => {
  const result = validateSocialCalendarCompleteness('A general marketing report.', { description: 'Write a market overview.' });
  assert.equal(result.applicable, false);
  assert.equal(result.complete, true);
});

test('incomplete social calendar cannot receive Completed status', async () => {
  const runTask = { ...task, assignments: [...task.assignments], specialistResults: [] };
  const result = await executeTaskWorkflow({
    task: runTask,
    assignments: runTask.assignments,
    runSpecialist: async () => completePlan().replace(post(3, 'TikTok'), ''),
    consolidate: async () => completePlan().replace(post(3, 'TikTok'), ''),
    syncTask: async () => {},
    persist: async () => {}
  });
  assert.equal(result.finalReviewStatus, 'Failed');
  assert.equal(result.status, 'Partially completed');
  assert.match(result.finalReviewError, /Day 3 — TikTok: post missing/);
  assert.match(result.consolidatedOutput, /Completion check — not ready/);

  const fivePostTask = {
    ...runTask,
    id: 'five-post-overproduction',
    description: 'Create a 5-post organic social media content plan for Instagram and Facebook.',
    desiredOutcome: 'Produce exactly five posts across Instagram and Facebook.'
  };
  const fivePost = [1, 2, 3, 4, 5].map((day, index) => post(day, index % 2 ? 'Facebook' : 'Instagram')).join('\n\n');
  const ninePost = `${fivePost}\n\n${post(6, 'Instagram')}\n\n${post(7, 'Facebook')}\n\n${post(8, 'Instagram')}\n\n${post(9, 'Facebook')}`;
  const overproduced = await executeTaskWorkflow({
    task: fivePostTask,
    assignments: fivePostTask.assignments,
    runSpecialist: async () => ninePost,
    consolidate: async () => ninePost,
    syncTask: async () => {},
    persist: async () => {}
  });
  assert.equal(overproduced.finalReviewStatus, 'Failed');
  assert.equal(overproduced.status, 'Partially completed');
  assert.match(overproduced.finalReviewError, /Expected exactly 5 posts/);
});

test('complete social calendar can receive Completed status after final review', async () => {
  const runTask = { ...task, assignments: [...task.assignments], specialistResults: [] };
  const result = await executeTaskWorkflow({
    task: runTask,
    assignments: runTask.assignments,
    runSpecialist: async () => completePlan(),
    consolidate: async () => completePlan(),
    syncTask: async () => {},
    persist: async () => {}
  });
  assert.equal(result.finalReviewStatus, 'Completed');
  assert.equal(result.status, 'Completed');
  assert.match(result.consolidatedOutput, /All 9 requested posts include format, visual concept, caption, hashtags, CTA and purpose/);
});

test('missing post field is reported locally without an extra Project Manager request', async () => {
  const runTask = { ...task, id: 'social-calendar-missing-field', assignments: [...task.assignments], specialistResults: [] };
  const incompleteFieldPlan = completePlan().replace(
    post(2, 'TikTok'),
    post(2, 'TikTok', { 'visual concept': '—' })
  );
  let consolidateCalls = 0;
  const result = await executeTaskWorkflow({
    task: runTask,
    assignments: runTask.assignments,
    runSpecialist: async () => incompleteFieldPlan,
    consolidate: async () => { consolidateCalls += 1; return incompleteFieldPlan; },
    syncTask: async () => {},
    persist: async () => {}
  });
  assert.equal(consolidateCalls, 0, 'single-specialist social review must not make an extra Groq call');
  assert.equal(result.finalReviewStatus, 'Failed');
  assert.equal(result.status, 'Partially completed');
  assert.match(result.consolidatedOutput, /Completion check — not ready/);
  assert.match(result.finalReviewError, /post missing|missing visual concept/i);
});

test('GreenLeaf social posts remove unsupported availability, delivery, health, sourcing and customer-history claims', () => {
  const greenLeafTask = {
    description: 'Create exactly 5 social media posts in total for GreenLeaf Organics. The brand sells locally grown vegetables and seasonal fruit boxes. Target audience: local households interested in fresh food. Platforms: Instagram and Facebook.',
    desiredOutcome: 'Produce exactly five accurate posts for human review.'
  };
  const raw = [
    '### Day 1 — Instagram',
    '- **Format:** Carousel',
    '- **Visual concept:** Hands unpacking a packed vegetable box beside a family kitchen table.',
    '- **Caption:** Meet this week’s freshest picks, delivered straight to your kitchen for nutritious family dinners.',
    '- **Hashtags:** #GreenLeafOrganics #LocalFarmers #HealthyHome #FreshFromFarm',
    '- **CTA:** Tag a neighbor who received a GreenLeaf box.',
    '- **Purpose:** Show how local growers deliver healthy food to happy customers.',
    '### Day 1 — Facebook',
    '- **Format:** Image',
    '- **Visual concept:** Proposed concept (not a confirmed asset): a simple composition featuring only products explicitly listed in the brief.',
    '- **Caption:** The season’s best produce is here.',
    '- **Hashtags:** #GreenLeafOrganics #LocalProduce',
    '- **CTA:** Tell us what you would like to see featured next.',
    '- **Purpose:** Introduce the supplied product categories.'
  ].join('\n');
  const audited = auditConsolidatedOutput(raw, greenLeafTask);
  assert.doesNotMatch(audited.output, /this week|freshest|delivered straight|nutritious|local farmers|healthyhome|freshfromfarm|tag a neighbor|received a GreenLeaf box|happy customers|packed vegetable box/i);
  assert.match(audited.output, /locally grown vegetables and seasonal fruit boxes/i);
  assert.ok(audited.findings.some(item => ['unsupported_social_health', 'unsupported_product_claim'].includes(item.type)));
  assert.ok(audited.findings.length > 0);
  assert.equal(validateSocialContentGrounding(audited.output, greenLeafTask).complete, true);
});

test('GreenLeaf social task completes only after unsupported post claims are removed', async () => {
  const task = {
    id: 'greenleaf-grounding-test',
    description: 'Create exactly 5 social media posts in total for GreenLeaf Organics. The brand sells locally grown vegetables and seasonal fruit boxes. Target audience: local households interested in fresh food. Platforms: Instagram and Facebook.',
    desiredOutcome: 'Produce exactly five accurate posts for human review.',
    status: 'Pending'
  };
  const makePost = (day, platform, caption, visual = 'Proposed concept (not a confirmed asset): a simple still-life featuring locally grown vegetables or seasonal fruit boxes.') => [
    `### Day ${day} — ${platform}`,
    '- **Format:** Image post',
    `- **Visual concept:** ${visual}`,
    `- **Caption:** ${caption}`,
    '- **Hashtags:** #GreenLeafOrganics #LocalProduce #SeasonalFruit',
    '- **CTA:** Tell us what you would like to see featured next.',
    '- **Purpose:** Introduce the supplied product categories and invite conversation.'
  ].join('\n');
  const raw = [
    makePost(1, 'Instagram', 'Our freshest picks delivered to your kitchen for healthy family meals.', 'A family unpacking a packed vegetable box at a kitchen table.'),
    makePost(1, 'Facebook', 'The season’s best produce is here.'),
    makePost(2, 'Instagram', 'Locally grown vegetables and seasonal fruit boxes are described in our brief.'),
    makePost(2, 'Facebook', 'Tag a neighbor who has received a GreenLeaf box.'),
    makePost(3, 'Instagram', 'What would you like to know about seasonal produce?')
  ].join('\n\n');
  const result = await executeTaskWorkflow({
    task,
    assignments: [{ employeeSlug: 'social-media-employee', employeeName: 'Social Media Employee', routineId: 'draft' }],
    runSpecialist: async () => raw,
    consolidate: async () => { throw new Error('A complete five-post social draft should use deterministic review.'); },
    syncTask: async () => {},
    persist: async () => {}
  });
  assert.equal(result.status, 'Completed');
  assert.equal(result.finalReviewStatus, 'Completed');
  assert.doesNotMatch(result.output, /freshest picks|delivered to your kitchen|healthy family meals|packed vegetable box|tag a neighbor|received a GreenLeaf box/i);
  assert.match(result.output, /All 5 requested posts/);
});


test('social tasks with incomplete post extraction use local review and never call Project Manager Groq consolidation', async () => {
  const task = {
    id: 'social-local-review-test',
    description: 'Create exactly 5 social media posts for Instagram and Facebook. Include topic, format, visual concept, caption, hashtags and CTA.',
    desiredOutcome: 'Exactly five posts for human review.',
    status: 'Pending'
  };
  const raw = [
    '### Post 1 — Instagram',
    '- Topic: Seasonal fruit boxes',
    '- Format: Image',
    '- Visual concept: Proposed still-life of seasonal fruit boxes; confirm available assets.',
    '- Caption: Explore our seasonal fruit boxes.',
    '- Hashtags: #GreenLeafOrganics #SeasonalFruit',
    '- CTA: Tell us what you would like to see.',
    '### Post 2 — Facebook',
    '- Topic: Locally grown vegetables',
    '- Format: Image',
    '- Visual concept: Proposed still-life of locally grown vegetables; confirm available assets.',
    '- Caption: Discover locally grown vegetables.',
    '- Hashtags: #GreenLeafOrganics #LocalProduce',
    '- CTA: Share what produce interests you.'
  ].join('\n');
  let consolidateCalls = 0;
  const result = await executeTaskWorkflow({
    task,
    assignments: [{ employeeSlug: 'social-media-employee', employeeName: 'Social Media Employee', routineId: 'draft' }],
    runSpecialist: async () => raw,
    consolidate: async () => { consolidateCalls += 1; throw new Error('Should not call Groq consolidation for a single social specialist.'); },
    syncTask: async () => {},
    persist: async () => {}
  });
  assert.equal(consolidateCalls, 0);
  assert.equal(result.finalReviewStatus, 'Failed');
  assert.equal(result.status, 'Partially completed');
  assert.match(result.output, /Completion check — not ready/i);
  assert.match(result.output, /Completion check — not ready/i);
});

test('topic is required for every social post when the brief explicitly requests it', () => {
  const topicTask = {
    description: 'Create 2 social media posts for Instagram and Facebook. Include topic, format, visual concept, caption, hashtags and CTA.'
  };
  const withoutTopic = [
    '### Post 1 — Instagram',
    '- Format: Image',
    '- Visual concept: Proposed still-life; confirm assets.',
    '- Caption: Explore seasonal produce.',
    '- Hashtags: #FreshProduce',
    '- CTA: Comment below.',
    '### Post 2 — Facebook',
    '- Format: Image',
    '- Visual concept: Proposed still-life; confirm assets.',
    '- Caption: Discover locally grown vegetables.',
    '- Hashtags: #LocalProduce',
    '- CTA: Share your preference.'
  ].join('\n');
  const result = validateSocialCalendarCompleteness(withoutTopic, topicTask);
  assert.equal(result.complete, false);
  assert.ok(result.missing.every(item => /missing topic/.test(item)));
});

}

// Merged from social-calendar-generation.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const {
  generateSocialCalendar,
  isSocialCalendarTask,
  isSocialCalendarWorkflow
} = await import('../social-calendar-generation.mjs');
function dayResponse(day) {
  return ['Instagram', 'Facebook', 'TikTok'].map(platform => [
    `### Day ${day} — ${platform}`,
    'Format: Short vertical video',
    'Visual concept: Show a rider preparing the listed cycling accessories.',
    'Caption: Ready for your next ride? Share what you always pack.',
    'Hashtags: #CyclingLife #BikeGear',
    'CTA: Tell us which item you use most.',
    'Purpose: Encourage engagement and introduce the product category.'
  ].join('\n')).join('\n\n');
}

test('recognizes a three-day Instagram, Facebook and TikTok calendar task', () => {
  assert.equal(isSocialCalendarTask({
    description: 'Create a 3-day organic campaign with 9 posts for Instagram, Facebook and TikTok.'
  }), true);
});

test('does not classify unrelated or underspecified tasks as a social calendar', () => {
  assert.equal(isSocialCalendarTask({ description: 'Create Instagram posts for a month.' }), false);
  assert.equal(isSocialCalendarTask({ description: 'Create a 3-day campaign for Facebook and TikTok.' }), false);
});

test('routes qualifying calendar tasks through the workflow regardless of routine ID', () => {
  const task = { description: 'Prepare a 3-day campaign with nine posts for Instagram, Facebook and TikTok.' };
  assert.equal(isSocialCalendarWorkflow('social-media-employee', task), true);
  assert.equal(isSocialCalendarWorkflow('seo-employee', task), false);
  assert.equal(isSocialCalendarWorkflow('social-media-employee', { description: 'Write one Instagram caption.' }), false);
});

test('generates one day per request and assembles all nine post blocks', async () => {
  const calls = [];
  const waits = [];
  const result = await generateSocialCalendar({
    system: 'system',
    basePrompt: 'brief',
    delayMs: 61000,
    wait: async ms => waits.push(ms),
    callGroq: async args => {
      calls.push(args);
      const day = calls.length;
      assert.match(args.prompt, new RegExp(`ONLY Day ${day}`));
      assert.equal(args.maxTokens, 1100);
      return dayResponse(day);
    }
  });
  assert.equal(calls.length, 3);
  assert.deepEqual(waits, [61000, 61000]);
  for (let day = 1; day <= 3; day += 1) {
    for (const platform of ['Instagram', 'Facebook', 'TikTok']) {
      assert.match(result, new RegExp(`### Day ${day} — ${platform}`));
    }
  }
});

test('rejects a day response that omits one platform', async () => {
  await assert.rejects(
    () => generateSocialCalendar({
      system: 'system',
      basePrompt: 'brief',
      wait: async () => {},
      callGroq: async () => dayResponse(1).replace(/### Day 1 — TikTok[\s\S]*/, '')
    }),
    /Day 1 is incomplete.*TikTok/
  );
});

test('rejects a post that omits one of the six required fields', async () => {
  const incomplete = dayResponse(1).replace('Hashtags: #CyclingLife #BikeGear\n', '');
  await assert.rejects(
    () => generateSocialCalendar({
      system: 'system',
      basePrompt: 'brief',
      wait: async () => {},
      callGroq: async () => incomplete
    }),
    /Day 1 — Instagram is incomplete.*Hashtags/
  );
});

test('stops immediately when one day request fails', async () => {
  let calls = 0;
  await assert.rejects(
    () => generateSocialCalendar({
      system: 'system',
      basePrompt: 'brief',
      wait: async () => {},
      callGroq: async () => {
        calls += 1;
        if (calls === 2) throw new Error('provider error');
        return dayResponse(calls);
      }
    }),
    /provider error/
  );
  assert.equal(calls, 2);
});



}
