const PLATFORMS = ['Instagram', 'Facebook', 'TikTok'];

const DAY_THEMES = [
  { day: 1, theme: 'The Joy of Everyday Riding' },
  { day: 2, theme: 'Cycling Community' },
  { day: 3, theme: 'Make Time to Ride' }
];

const REQUIRED_FIELDS = [
  'Format',
  'Visual concept',
  'Caption',
  'Hashtags',
  'CTA',
  'Purpose'
];

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

export function isSocialCalendarTask(task) {
  const description = String(task?.description || '');
  return /instagram/i.test(description) &&
    /facebook/i.test(description) &&
    /tiktok/i.test(description) &&
    /(?:3\s*[- ]?day|three\s*[- ]?day|9\s+posts|nine\s+posts)/i.test(description);
}


export function isSocialCalendarWorkflow(employeeSlug, task) {
  return employeeSlug === 'social-media-employee' && isSocialCalendarTask(task);
}

function validateDayOutput(output, day) {
  const text = String(output || '').trim();
  const headingPattern = /^#{1,6}\s*Day\s*0?([1-3])\s*[—–-]\s*(Instagram|Facebook|TikTok)\b[^\n]*$/gim;
  const headings = [...text.matchAll(headingPattern)];
  const found = new Set(headings.map(match => `${Number(match[1])}:${match[2].toLowerCase()}`));
  const missing = PLATFORMS.filter(platform => !found.has(`${day}:${platform.toLowerCase()}`));
  if (missing.length) {
    throw new Error(`Social calendar generation for Day ${day} is incomplete. Missing headings: ${missing.join(', ')}.`);
  }

  for (const platform of PLATFORMS) {
    const key = `${day}:${platform.toLowerCase()}`;
    const index = headings.findIndex(match => `${Number(match[1])}:${match[2].toLowerCase()}` === key);
    const start = headings[index].index;
    const end = index + 1 < headings.length ? headings[index + 1].index : text.length;
    const block = text.slice(start, end);
    const missingFields = REQUIRED_FIELDS.filter(field => {
      const escapedField = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const label = new RegExp(`(?:\\*\\*${escapedField}:\\*\\*|\\*\\*${escapedField}\\*\\*\\s*:|${escapedField}\\s*:)\\s*\\S+`, 'i');
      return !label.test(block);
    });
    if (missingFields.length) {
      throw new Error(`Social calendar generation for Day ${day} — ${platform} is incomplete. Missing fields: ${missingFields.join(', ')}.`);
    }
  }
  return text;
}

export async function generateSocialCalendar({
  callGroq,
  system,
  basePrompt,
  maxTokens = 1100,
  delayMs = 61000,
  wait = pause
}) {
  if (typeof callGroq !== 'function') throw new Error('A Groq request function is required.');
  const dayOutputs = [];

  for (let index = 0; index < DAY_THEMES.length; index += 1) {
    const { day, theme } = DAY_THEMES[index];
    if (index > 0) await wait(delayMs);

    const prompt = [
      basePrompt,
      'SOCIAL CALENDAR: DAY-SPECIFIC GENERATION',
      `Generate ONLY Day ${day} — ${theme}. Do not generate any other day.`,
      'Create exactly three separate post blocks, one each for Instagram, Facebook and TikTok.',
      'Use these exact headings: ### Day ' + day + ' — Instagram; ### Day ' + day + ' — Facebook; ### Day ' + day + ' — TikTok.',
      'Under EACH heading include six non-empty fields, each on its own line: Format:, Visual concept:, Caption:, Hashtags:, CTA: and Purpose:.',
      'Write concise, ready-to-use copy. Make each platform version distinct. Do not include an overview, recommendations, checklist, tables, placeholders or extra days.',
      'STRICT PRODUCT LIMIT: Use only exact product types listed under confirmed product information or task.clientContext.productOrService. A broad business category such as “cycling accessories” is NOT permission to invent specific products. Never treat examples appearing in restrictions, warnings or negative instructions as supplied products. If no specific products are supplied, do not name, show, demonstrate or imply locks, lights, bags, tools, holders, reflectors, helmets or any other specific accessory.',
      'When no specific products are supplied, use only general cycling lifestyle concepts: riders, bicycles, routes, scenery, group rides, everyday riding moments and community participation. Do not imply product availability, features, benefits or a product catalogue.',
      'Do not invent brand names, branded hashtags, URLs, product specifications, certifications, customer reviews, performance or safety claims, demographics, posting times or available creative assets.',
      'Use non-product-specific calls to action, such as “Tell us what you enjoy about cycling”, “Share a favourite route” or “Tell us what got you riding”. Do not ask users to explore, shop or browse an unconfirmed product range.',
      'Return all three complete post blocks. Never omit a platform.'
    ].join('\n\n');

    const output = await callGroq({ system, prompt, maxTokens });
    if (!String(output || '').trim()) {
      throw new Error(`Groq returned an empty social calendar response for Day ${day}.`);
    }
    dayOutputs.push(validateDayOutput(output, day));
  }

  return dayOutputs.join('\n\n');
}
