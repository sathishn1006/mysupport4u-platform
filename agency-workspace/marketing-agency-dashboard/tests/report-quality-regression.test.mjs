// Consolidated test suite. Original test cases are retained in isolated scopes.
// Merged from report-quality-compatibility.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { auditConsolidatedOutput } = await import('../execution-quality.mjs');
const baseTask = {
  description: 'Prepare a 3-day organic social media content plan for a fictional cycling accessories brand.',
  desiredOutcome: '',
  clarificationAnswers: [
    { question: 'What are the goals?', answer: 'Build brand awareness, increase engagement, educate potential customers and drive traffic to the website.' },
    { question: 'Which platforms?', answer: 'Instagram, Facebook and TikTok.' }
  ],
  clientContext: {},
  assumptions: []
};

test('assumption headings are consolidated under the existing Assumptions heading', () => {
  const input = [
    '## Assumptions (each flagged as an assumption)',
    '- Brand name is a placeholder.',
    '## Planning assumptions',
    '- Posting time is a working assumption.'
  ].join('\n');
  const { output } = auditConsolidatedOutput(input, baseTask);
  assert.equal((output.match(/^## Assumptions$/gm) || []).length, 1);
  assert.match(output, /Brand name is a placeholder/);
  assert.match(output, /Posting time: not supplied/);
});

test('unprovided posting times are not inferred from generated report content', () => {
  const input = '## Assumptions\n- Posting times: 10:00 AM local time.';
  const { output } = auditConsolidatedOutput(input, baseTask);
  assert.match(output, /Posting time: not supplied/);
  assert.doesNotMatch(output, /10:00 AM/);
});

test('explicit posting-time clarification is retained as supplied information', () => {
  const task = {
    ...baseTask,
    clarificationAnswers: [...baseTask.clarificationAnswers, {
      question: 'What posting time should be used?', answer: 'Schedule at 10:00 AM local time.'
    }]
  };
  const { output } = auditConsolidatedOutput('## Assumptions\n- Posting times: 10:00 AM local time.', task);
  assert.match(output, /Posting times: 10:00 AM local time/);
});

test('task assumptions are not labelled user-approved without approval evidence', () => {
  const task = { ...baseTask, assumptions: ['The brand voice is friendly.'] };
  const { output } = auditConsolidatedOutput('## Recommendations\n- Start with a simple content series because it is easy to review.', task);
  assert.match(output, /## Assumptions/);
  assert.match(output, /The brand voice is friendly/);
  assert.doesNotMatch(output, /## User-approved assumptions/);
});

}

// Merged from report-quality-regression.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { auditConsolidatedOutput, missingClientInformation } = await import('../execution-quality.mjs');
const baseTask = {
  description: 'Prepare a 3-day organic social media content plan for a fictional cycling accessories brand.',
  desiredOutcome: '',
  clarificationAnswers: [
    { question: 'What are the goals?', answer: 'Build brand awareness, increase engagement, educate potential customers and drive traffic to the website.' },
    { question: 'Which platforms?', answer: 'Instagram, Facebook and TikTok.' }
  ],
  clientContext: {},
  assumptions: []
};

test('unsupported product-performance claims are neutralized without losing scheduled posts', () => {
  const source = [
    '| Day | Platform | Format | Caption | Hashtags | CTA |',
    '|---|---|---|---|---|---|',
    '| Day 1 | Instagram | Carousel | Our top-rated helmets keep you protected on every ride. | #Cycling | Shop now |',
    '| Day 2 | TikTok | Demo | Our locks are built to deter thieves. | #BikeLock | Learn more |',
    '| Day 3 | Facebook | Video | Bags use weather-proof material. | #BikeBag | Visit |'
  ].join('\n');
  const result = auditConsolidatedOutput(source, baseTask);
  assert.match(result.output, /Our featured helmets fit into your everyday riding setup/);
  assert.match(result.output, /Our locks are for everyday bike use/);
  assert.match(result.output, /Our bags are ready for everyday rides/);
  assert.equal((result.output.match(/^### Day [123]/gm) || []).length, 3);
  assert.equal(result.findings.filter(item => item.type === 'unsupported_product_claim').length, 3);
});

test('supported product claims are retained and attributed to supplied evidence', () => {
  const task = {
    ...baseTask,
    clientContext: { claimEvidence: 'Package documentation supplied by the client confirms the product is gluten-free.' }
  };
  const result = auditConsolidatedOutput('## Work product\n- The product is gluten-free.', task);
  assert.match(result.output, /The product is gluten-free/);
  assert.match(result.output, /Based on client-supplied supporting details/);
  assert.equal(result.findings.some(item => item.type === 'unsupported_product_claim'), false);
});

test('duplicate assumptions sections are merged and not contradicted by a no-assumptions statement', () => {
  const source = [
    '## Assumptions (each flagged as an assumption)',
    '- Brand name is a placeholder.',
    '- Audience range needs confirmation.',
    '## Planning assumptions',
    '- Posting time is a working assumption.',
    '- Brand name is a placeholder.'
  ].join('\n');
  const result = auditConsolidatedOutput(source, baseTask);
  assert.equal((result.output.match(/^## Assumptions$/gm) || []).length, 1);
  assert.match(result.output, /Brand name is a placeholder/);
  assert.match(result.output, /Posting time: not supplied/);
  assert.doesNotMatch(result.output, /No assumptions were explicitly identified/);
});

test('clarification answers satisfy the objective and platform details', () => {
  assert.deepEqual(missingClientInformation(baseTask), ['Target audience', 'Website or landing-page URL']);
  const result = auditConsolidatedOutput('## Work product\nA three-day content plan for Instagram, Facebook and TikTok.', baseTask);
  assert.match(result.output, /Build brand awareness, increase engagement/);
  assert.doesNotMatch(result.output, /goal.{0,30}truncated/i);
});

test('duplicate pre-publishing sections become one clear checklist', () => {
  const source = [
    '## Before you use this',
    '- Confirm product details.',
    '## Missing client information and verification limits',
    '- Confirm product details.',
    '- Check the landing page.'
  ].join('\n');
  const result = auditConsolidatedOutput(source, baseTask);
  assert.equal((result.output.match(/^## Unknown information$/gm) || []).length, 1);
  assert.equal((result.output.match(/Confirm product details\./g) || []).length, 1);
  assert.match(result.output, /Check the landing page/);
});

test('marketing-calendar table rows are not incorrectly flagged as recommendations without rationale', () => {
  const source = [
    '## Recommendations',
    '| Day | Platform | Caption |',
    '|---|---|---|',
    '| Day 1 | Instagram | Share a cycling tip. |'
  ].join('\n');
  const result = auditConsolidatedOutput(source, baseTask);
  assert.equal(result.findings.some(item => item.type === 'recommendation_without_rationale'), false);
});

test('organic social media wording is not treated as an organic product claim', () => {
  const result = auditConsolidatedOutput('## Work product\nPrepare an organic social media calendar for the brand.', baseTask);
  assert.match(result.output, /organic social media calendar/);
  assert.equal(result.findings.some(item => item.type === 'unsupported_product_claim'), false);
});

test('social media calendar tables are converted into clearly labeled post blocks', () => {
  const task = { ...baseTask, description: 'Prepare a 3-day organic social media content plan for a fictional cycling accessories brand.' };
  const source = [
    '## Recommendations',
    '| Day | Platform | Content Type | Core Theme | Visual Concept | Draft Caption | Hashtags | CTA |',
    '|---|---|---|---|---|---|---|---|',
    '| Day 1 | Instagram (Carousel, 5-slide) | Gear Up for Safety | Close-up helmet and light | Slide 1 helmet; slide 2 light; slide 3 city ride | Stay visible on your ride. | #Cycling | Shop now |',
    '| Day 1 | Facebook (Single image) | Safety Spotlight | Helmet on a commuter bike | Your daily ride starts here. | #BikeSafety | Learn more |',
    '| Day 2 | TikTok (30-sec demo) | Lock It Down | Close-up of a bike lock | Show how the lock is attached. | #BikeLock | Explore |'
  ].join('\n');
  const result = auditConsolidatedOutput(source, task);
  assert.match(result.output, /### Day 1 — Instagram/);
  assert.match(result.output, /- \*\*Format:\*\* Carousel, 5-slide/);
  assert.match(result.output, /- \*\*Theme:\*\* Gear Up for Safety/);
  assert.match(result.output, /- \*\*Visual concept:\*\* Close-up helmet and light — Slide 1 helmet/);
  assert.match(result.output, /- \*\*Caption:\*\* Stay visible on your ride/);
  assert.match(result.output, /### Day 1 — Facebook/);
  assert.match(result.output, /- \*\*Format:\*\* Single image/);
  assert.match(result.output, /### Day 2 — TikTok/);
  assert.doesNotMatch(result.output, /\| Day \| Platform \|/);
});

test('unsupported audience, posting-time, asset and CTA assumptions are converted to confirmation items', () => {
  const source = [
    '## Assumptions',
    '- Target audience: Adults 18-45.',
    '- Posting times: 10:00 AM local time.',
    '- Visual assets: Stock or in-house photography/video is available.',
    '- CTA: Shop now linking to the product page; exact landing page not defined.'
  ].join('\n');
  const result = auditConsolidatedOutput(source, baseTask);
  assert.match(result.output, /Target audience: not supplied/);
  assert.match(result.output, /Posting time: not supplied/);
  assert.match(result.output, /Creative assets: availability is not confirmed/);
  assert.match(result.output, /CTA destination: no website or landing-page URL was supplied/);
  assert.doesNotMatch(result.output, /Adults 18-45/);
  assert.doesNotMatch(result.output, /10:00 AM/);
  assert.doesNotMatch(result.output, /Stock or in-house photography/);
});

test('unsupported cycling product-performance claims are neutralised without dropping the calendar row', () => {
  const task = { description: 'Prepare a social media content plan for cycling accessories.' };
  const input = [
    '| Day 1 | Instagram | “Stay visible, stay safe. Our top-rated helmets and lights keep you protected on every ride.” | #BikeSafety | Shop now |',
    '| Day 2 | TikTok | “Our locks are built to deter thieves.” | #BikeLock | Learn more |',
    '| Day 3 | Facebook | “Explore our bags with weather-proof material.” | #BikeBag | View details |'
  ].join('\n');
  const result = auditConsolidatedOutput(input, task);
  assert.match(result.output, /Day 1/);
  assert.match(result.output, /Day 2/);
  assert.match(result.output, /Day 3/);
  assert.doesNotMatch(result.output, /top-rated|keep you protected|built to deter thieves|weather-proof material/i);
  assert.match(result.output, /Flagged an unsupported product or superiority claim and rewrote it for confirmation before publishing/i);
});

}

// Merged from social-calendar-compatibility.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { auditConsolidatedOutput } = await import('../execution-quality.mjs');
const task = {
  description: 'Create a practical 3-day organic social media content calendar for Instagram, Facebook and TikTok.',
  clientContext: {}
};

test('specific unsupported bag claim keeps its precise confirmation wording', () => {
  const input = [
    '## Work product',
    '### Day 1 — Instagram',
    '- **Visual concept:** Our handle-bar bag keeps your phone, snacks, and tools within easy reach, using water-resistant material.'
  ].join('\n');
  const { output } = auditConsolidatedOutput(input, task);
  assert.match(output, /Confirm the bag’s storage and access features before making this claim\./);
});

test('unsupported recommendation rationale is retained for Project Manager review', () => {
  const input = [
    '## At a glance',
    '- Prepared: Prepare a campaign plan.',
    '- Goal: A practical reviewable plan.',
    '## Recommendations',
    '- Start with a social media campaign.'
  ].join('\n');
  const { output, findings } = auditConsolidatedOutput(input, {
    description: 'Prepare a campaign plan.',
    desiredOutcome: 'A practical reviewable plan.',
    clientContext: { name: 'Sample Client', productOrService: 'Product' }
  });
  assert.match(output, /Add a clear rationale linking this recommendation/);
  assert.ok(findings.some(item => item.type === 'recommendation_without_rationale'));
});

test('confirmation-only mention of an unprovided cycling product is preserved', () => {
  const input = [
    '## Work product',
    '### Day 1 — Instagram',
    '- **Purpose:** Confirm the bag’s storage and access features before making this claim.'
  ].join('\n');
  const { output } = auditConsolidatedOutput(input, task);
  assert.match(output, /Confirm the bag’s storage and access features before making this claim\./);
});

}

// Merged from social-calendar-regression.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { generateSocialCalendar } = await import('../social-calendar-generation.mjs');
const {
  auditConsolidatedOutput,
  validateSocialCalendarCompleteness,
  extractSocialCalendarPosts
} = await import('../execution-quality.mjs');
const task = {
  description: 'Create a 3-day organic social media content calendar for Instagram, Facebook and TikTok. Generate exactly nine posts. Do not invent specific products or product categories.',
  desiredOutcome: 'Create nine complete posts using general cycling lifestyle themes.'
};

function post(day, platform, { missing = '', product = false } = {}) {
  const fields = {
    Format: 'Short social post',
    'Visual concept': product ? 'A close-up of a bike lock and helmet beside a bicycle.' : 'A cyclist enjoying a scenic route.',
    Caption: product ? 'Show your helmet and bike lock before every ride.' : 'Share a favourite moment from an everyday ride.',
    Hashtags: product ? '#BikeLock #Helmet #CyclingLife' : '#CyclingLife #CyclingCommunity #RideTogether',
    CTA: product ? 'Tell us which bike lock you use.' : 'Share your favourite cycling route.',
    Purpose: 'Encourage community conversation about cycling experiences.'
  };
  if (missing) delete fields[missing];
  return [`### Day ${day} — ${platform}`, ...Object.entries(fields).map(([label, value]) => `**${label}:** ${value}`)].join('\n');
}

const completeCalendar = Array.from({ length: 3 }, (_, index) =>
  ['Instagram', 'Facebook', 'TikTok'].map(platform => post(index + 1, platform)).join('\n\n')
).join('\n\n');

test('generator prohibits inventing or depicting specific product categories', async () => {
  const prompts = [];
  const outputs = [1, 2, 3].map(day => ['Instagram', 'Facebook', 'TikTok'].map(platform => post(day, platform)).join('\n\n'));
  await generateSocialCalendar({
    callGroq: async ({ prompt }) => { prompts.push(prompt); return outputs[prompts.length - 1]; },
    system: 'Marketing specialist', basePrompt: 'Business category: cycling accessories. No specific products supplied.',
    wait: async () => {}, delayMs: 0
  });
  assert.equal(prompts.length, 3);
  for (const prompt of prompts) {
    assert.match(prompt, /NOT permission to invent specific products/i);
    assert.match(prompt, /Never treat examples appearing in restrictions/i);
    assert.match(prompt, /do not name, show, demonstrate or imply locks, lights, bags/i);
    assert.match(prompt, /general cycling lifestyle concepts/i);
    assert.match(prompt, /non-product-specific calls to action/i);
  }
});

test('unsupported specific product references are replaced with general lifestyle copy', () => {
  const input = Array.from({ length: 3 }, (_, index) =>
    ['Instagram', 'Facebook', 'TikTok'].map(platform => post(index + 1, platform, { product: true })).join('\n\n')
  ).join('\n\n');
  const { output } = auditConsolidatedOutput(input, task);
  assert.doesNotMatch(output, /bike lock|helmet|#BikeLock/i);
  assert.match(output, /general cycling lifestyle scene/i);
  assert.match(output, /Share your favourite cycling route/i);
  assert.equal(validateSocialCalendarCompleteness(output, task).complete, true);
});

test('explicitly supplied product details are not stripped by the product-category safeguard', () => {
  const suppliedTask = { ...task, clientContext: { productOrService: 'Bicycle helmets' } };
  const input = completeCalendar.replace('A cyclist enjoying a scenic route.', 'A rider wearing a bicycle helmet on a scenic route.');
  const { output } = auditConsolidatedOutput(input, suppliedTask);
  assert.match(output, /bicycle helmet/i);
});

test('missing visual concept receives a safe neutral fallback and passes completeness', () => {
  const input = completeCalendar.replace(post(2, 'TikTok'), post(2, 'TikTok', { missing: 'Visual concept' }));
  const { output } = auditConsolidatedOutput(input, task);
  assert.match(output, /Day 2 — TikTok[\s\S]*?Visual concept:\*\* A general cycling lifestyle scene/i);
  assert.equal(validateSocialCalendarCompleteness(output, task).complete, true);
});

test('duplicate publishing checks merge and unapproved assumptions become information to confirm', () => {
  const input = [
    '## Work product', completeCalendar,
    '## User-approved assumptions', '- Brand voice is not specified.',
    '## Before you publish', '- Confirm the intended audience.',
    '## Publishing checks', '- Confirm the brand name.',
    '## Publishing checks', '- Obtain approval.'
  ].join('\n\n');
  const { output } = auditConsolidatedOutput(input, task);
  assert.equal((output.match(/^## Publishing checks$/gm) || []).length, 1);
  assert.equal((output.match(/^## Unknown information$/gm) || []).length, 1);
  assert.doesNotMatch(output, /^## User-approved assumptions$/m);
  assert.match(output, /Brand voice is not specified/);
});

test('recommendation rationale notes are not exposed as publishing checklist items', () => {
  const input = `## Work product\n${completeCalendar}\n\n## Recommendations\n- Review the posts.`;
  const { output } = auditConsolidatedOutput(input, task);
  const lines = output.split(/\r?\n/);
  const checklistStart = lines.findIndex(line => /^## Publishing checks\s*$/.test(line));
  assert.notEqual(checklistStart, -1, 'Publishing checks section should exist');
  const nextSection = lines.findIndex((line, index) => index > checklistStart && /^##\s+/.test(line));
  const checklist = lines.slice(checklistStart + 1, nextSection < 0 ? undefined : nextSection).join('\n');
  assert.doesNotMatch(checklist, /Add a clear rationale linking this recommendation/i);
});

test('extracts exactly nine post blocks and excludes nested audit sections', () => {
  const input = `${completeCalendar}\n\n## Publishing checks\n- Internal audit note.`;
  const extracted = extractSocialCalendarPosts(input, task);
  assert.ok(extracted);
  assert.equal((extracted.match(/^### Day /gm) || []).length, 9);
  assert.doesNotMatch(extracted, /Internal audit note/);
});

test('all required fields receive safe fallbacks before completeness validation', () => {
  const incomplete = completeCalendar.replace(post(2, 'TikTok'), post(2, 'TikTok', { missing: 'Visual concept' }));
  const { output } = auditConsolidatedOutput(incomplete, task);
  assert.equal(validateSocialCalendarCompleteness(output, task).complete, true);
  assert.match(output, /Day 2 — TikTok[\s\S]*?Visual concept:\*\* A general cycling lifestyle scene/i);
});

test('unprovided specific cycling products and safety language are removed from post copy', () => {
  const input = completeCalendar
    .replace('A cyclist enjoying a scenic route.', 'A close-up of a helmet, bike lock and waterproof pouch beside a bicycle.')
    .replace('Share a favourite moment from an everyday ride.', 'Secure your ride with reliable cycling accessories for a worry-free ride.')
    .replace('Share your favourite cycling route.', 'Keep your bike and essentials safe.');
  const { output } = auditConsolidatedOutput(input, task);
  assert.doesNotMatch(output, /helmet|bike lock|waterproof pouch|secure your ride|reliable cycling accessories|worry-free ride|keep your bike and essentials safe/i);
});

test('assumptions are never labelled user-approved without approval evidence', () => {
  const input = `## Work product\n${completeCalendar}\n\n## User-approved assumptions\n- Brand voice is not specified.`;
  const { output } = auditConsolidatedOutput(input, { ...task, assumptions: ['Brand voice is not specified.'] });
  assert.doesNotMatch(output, /^## User-approved assumptions$/m);
  assert.match(output, /^## Items to confirm$/m);
});

}

// Merged from social-calendar-report-assembly.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const { auditConsolidatedOutput, extractSocialCalendarPosts, validateSocialCalendarCompleteness } = await import('../execution-quality.mjs');
const task = {
  description: 'Create a practical 3-day organic social media content calendar for a fictional cycling accessories brand. Generate exactly nine posts: Instagram, Facebook and TikTok for each day. Every post must include format, visual concept, caption, hashtags, CTA and purpose. Do not invent product features, prices, statistics, customer reviews, website links, safety claims or audience demographics.'
};

function post(day, platform) {
  return [
    `### Day ${day} — ${platform}`,
    '- **Format:** Short video',
    '- **Visual concept:** A cyclist preparing for a ride.',
    '- **Caption:** A simple reminder to prepare for your next ride.',
    '- **Hashtags:** #Cycling #Ride',
    '- **CTA:** Share your routine.',
    '- **Purpose:** Encourage community engagement.'
  ].join('\n');
}

const posts = [1, 2, 3].flatMap(day => ['Instagram', 'Facebook', 'TikTok'].map(platform => post(day, platform))).join('\n\n');

test('extracts only nine social posts, not the specialist report wrapper', () => {
  const raw = [
    '## At a glance',
    `- Prepared: ${task.description}`,
    '## Work product',
    posts,
    '## Recommendations',
    '- Repeat the campaign brief.',
    '## Publishing checks',
    '- Internal check text.'
  ].join('\n');
  const extracted = extractSocialCalendarPosts(raw, task);
  assert.ok(extracted);
  assert.equal(validateSocialCalendarCompleteness(extracted, task).foundPosts, 9);
  assert.doesNotMatch(extracted, /At a glance|Prepared:|Recommendations|Publishing checks|Prepared:/);
  assert.equal((extracted.match(/^### Day /gm) || []).length, 9);
});

test('rejects extraction when any required platform post is missing', () => {
  const incomplete = posts.split('\n\n').slice(0, 8).join('\n\n');
  assert.equal(extractSocialCalendarPosts(incomplete, task), '');
});

test('rewrites unsupported bag feature and safety claims into confirmation language', () => {
  const output = [
    '## Work product',
    '### Day 1 — Instagram',
    '- **Caption:** Our handle-bar bag keeps your phone, snacks, and tools within easy reach.',
    '- **Purpose:** The little things keep us safe and confident.',
    '- **CTA:** Explore our full accessory lineup.'
  ].join('\n');
  const audited = auditConsolidatedOutput(output, task).output;
  assert.match(audited, /Confirm the bag’s storage and access features before making this claim\./);
  assert.match(audited, /The safety benefits of these products have not been verified\./);
  assert.match(audited, /Ask the brand for confirmed product information\./);
  assert.doesNotMatch(audited, /keeps your phone|keep us safe|full accessory lineup/i);
});

}
