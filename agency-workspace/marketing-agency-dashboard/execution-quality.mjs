const PRODUCT_CLAIM = /\b(?:organic[- ]certified|organic certification|organically grown|organic ingredients?|gluten[- ]free|high[- ]fibre|high[- ]fiber|healthy|sustainable|compliant|certified|Latvia['’]s first|first in Latvia|best in Latvia|market leader|number one|top[- ]rated|best[- ]selling|award[- ]winning|lightweight|ultra[- ]light|weather[- ]proof|weatherproof|waterproof|water[- ]resistant|weather[- ]resistant|theft[- ]proof|anti[- ]theft|impact[- ]resistant|scratch[- ]resistant|long[- ]lasting|high[- ]visibility|sturdy|durable|maximum protection|designed for (?:comfort|safety)|built to (?:deter|stop|prevent)|keep you (?:safe|protected)|protects? you|keeps? you protected)\b/i;
const PRODUCT_CLAIM_REWRITES = [
  [/\b(?:our )?(?:handle[- ]bar )?bags? keeps? (?:your )?(?:phone|snacks?|tools?|essentials|belongings)[^.!?]{0,80}\bwithin easy reach[^.!?]*[.!?]?/ig, 'Confirm the bag’s storage and access features before making this claim.'],
  [/\borganic[- ]certified\b/ig, 'certification details to confirm'],
  [/\borganic certification\b/ig, 'certification details to confirm'],
  [/\borganically grown\b/ig, 'growing-method details to confirm'],
  [/\borganic ingredients?\b/ig, 'ingredient details to confirm'],
  [/\bgluten[- ]free\b/ig, 'dietary claim to confirm'],
  [/\bhigh[- ]fibre\b/ig, 'nutrition details to confirm'],
  [/\bhigh[- ]fiber\b/ig, 'nutrition details to confirm'],
  [/\bhealthy\b/ig, 'product details to confirm'],
  [/\bsustainable\b/ig, 'sourcing details to confirm'],
  [/\bcompliant\b/ig, 'compliance details to confirm'],
  [/\bcertified\b/ig, 'certification details to confirm'],
  [/\bLatvia['’]s first\b/ig, 'product launch details to confirm'],
  [/\bfirst in Latvia\b/ig, 'product launch details to confirm'],
  [/\bbest in Latvia\b/ig, 'product details to confirm'],
  [/\bmarket leader\b/ig, 'market position to confirm'],
  [/\bnumber one\b/ig, 'ranking details to confirm'],
  [/\btop[- ]rated\b/ig, 'featured'],
  [/\bbest[- ]selling\b/ig, 'featured'],
  [/\baward[- ]winning\b/ig, 'featured'],
  [/\b(?:our )?bags? (?:use|feature|highlight|include) weather[- ]proof material\b/ig, 'Our bags are ready for everyday rides'],
  [/\bweather[- ]proof(?:\s+material)?\b/ig, 'material details to confirm'],
  [/\bweatherproof(?:\s+material)?\b/ig, 'material details to confirm'],
  [/\bwaterproof(?:\s+material)?\b/ig, 'material not yet confirmed'],
  [/\bwater[- ]resistant\b/ig, 'weather-resistance not yet confirmed'],
  [/\bweather[- ]resistant\b/ig, 'weather-resistance not yet confirmed'],
  [/\btheft[- ]proof\b/ig, 'security details to confirm'],
  [/\banti[- ]theft\b/ig, 'security details to confirm'],
  [/\bbuilt to (?:deter|stop|prevent) thieves\b/ig, 'for everyday bike use'],
  [/\bkeep you (?:safe|protected)(?: on every ride)?\b/ig, 'fit into your everyday riding setup'],
  [/\bkeeps? (?:your|their|the) (?:essentials|belongings|items|gear) safe(?: and organized)?\b/ig, 'help organise your essentials'],
  [/\bdurability\b/ig, 'durability details to confirm'],
  [/\bease of use\b/ig, 'ease-of-use details to confirm'],
  [/\bprotects? you(?: on every ride)?\b/ig, 'is part of your riding setup'],
  [/\bkeeps? you protected\b/ig, 'fits into your everyday riding setup'],
  [/\blightweight\s+(?=(?:helmets?|lights?|bags?|locks?)\b)/ig, ''],
  [/\blightweight\b/ig, ''],
  [/\bultra[- ]light\b/ig, 'everyday'],
  [/\bdesigned for comfort and safety\b/ig, 'for everyday rides'],
  [/\bdesigned for safety\b/ig, 'for everyday rides'],
  [/\bdesigned for comfort\b/ig, 'for everyday rides'],
  [/\bmaximum protection\b/ig, 'protection details to confirm'],
  [/\bbest protection\b/ig, 'right gear'],
  [/\bsturdy\b/ig, ''],
  [/\bdurable\b/ig, ''],
  [/\blong[- ]lasting\b/ig, ''],
  [/\bimpact[- ]resistant\b/ig, 'impact specifications not yet confirmed'],
  [/\bscratch[- ]resistant\b/ig, 'surface specifications not yet confirmed'],
  [/\bhigh[- ]visibility\b/ig, 'visibility features not yet confirmed'],
  [/\bpeace of mind\b/ig, 'a preference to confirm'],
  [/\bextra (?:bike )?security\b/ig, 'security benefits not yet confirmed'],
  [/\b(?:keeps?|keep) (?:your )?bike secure\b/ig, 'security benefits not yet confirmed'],
  [/\b(?:safe|safer) (?:ride|cycling|riding)\b/ig, 'riding details to confirm'],
  [/\b(?:protect|protects|protection) (?:your )?bike\b/ig, 'bike-protection details to confirm'],
  [/\bthe little things keep (?:us|you) safe(?: and confident)?[^.!?]*[.!?]?/ig, 'The safety benefits of these products have not been verified.'],
  [/\b(?:protect|protects|protecting) (?:the )?(?:big )?adventures?[^.!?]*[.!?]?/ig, 'Product protection benefits have not been verified.'],
  [/\b(?:explore|browse|shop|discover) (?:our|the) (?:full )?(?:accessory|product|gear) (?:lineup|range|collection)\b/ig, 'Ask the brand for confirmed product information']
];
const CAUTION = /\b(?:do not|don't|avoid|verify|confirm|whether|unknown|unverified|unsupported|not established|requires? confirmation|needs? confirmation|not claim|not verified|not independently verified|has not been verified|was not performed|not performed)\b/i;
const CURRENCY_AMOUNT = /(?:[$€£]\s?\d[\d,.]*(?:\s?(?:per|\/|a)\s?(?:day|week|month|year))?|\b(?:budget|ad spend|advertising spend|price|cost|priced at|charges?)\b[^\n.;]{0,80}\b\d[\d,.]*)/i;
const MONEY_NUMBER = /(?:[$€£]\s?)(\d[\d,.]*)/;
const URL = /\bhttps?:\/\/[^\s)\]>]+|\bwww\.[^\s)\]>]+/i;
const STATISTIC = /\b\d+(?:[,.]\d+)?\s?(?:%|percent|percentage points|million|billion|thousand|k|x|times|stars?|rating)\b|\b(?:market share|conversion rate|engagement rate|survey(?:ed)?|respondents|customers|consumers|growth|grew|increased|decreased|higher|lower|rated|campaign performance|conversions?|leads|clicks|impressions|sales|revenue|roi)\b[^\n.;]{0,48}\b\d[\d,.]*/i;
const UNSUPPORTED_RESEARCH_CLAIM = /\b(?:market|survey|research|study|report)\b[^\n.;]{0,100}\b(?:confirmed|found|shows?|showed|indicates?|suggests?|grew|growth|demand|increased|decreased|popular|trending)\b/i;
const COMPETITOR_FINDING = /\b(?:competitors?|rivals?)\s+(?:offer|charge|price|rank|lead|market|have|dominate|spend|are|is)\b|\b(?:offer|charge|price|rank|lead|market|dominate|spend)\b[^\n.;]{0,60}\b(?:by|from)\s+(?:competitors?|rivals?)\b/i;
const CUSTOMER_FEEDBACK = /\b(?:customers?|users?|reviewers?)\b[^\n.;]{0,80}\b(?:say|said|love|prefer|reported|rated|reviewed|feedback|complain)|\b(?:reviews?|feedback|testimonials?)\b[^\n.;]{0,80}\b(?:show|say|report|rate|indicate|prove)\b/i;
const PERFORMANCE_CLAIM = /\b(?:campaign|advertisement|ad|email|post)\b[^\n.;]{0,70}\b(?:generated|achieved|delivered|earned|drove|converted|increased|improved|reached)\b/i;
const COMPLETED_ACTION = /\b(?:we|i|our team|the campaign|the message|the email|the update|the website|the post)\b[^\n.;]{0,70}\b(?:sent|published|posted|edited|updated|contacted|spent|launched|implemented)\b|\b(?:email|message|post|campaign|website|update)\s+(?:was|has been|is now)\s+(?:sent|published|posted|edited|updated|launched|implemented)\b/i;
const EXTERNAL_NEGATION = /\b(?:did not|didn't|has not|have not|was not|were not|never|not yet|no external action)\b/i;

const INTERNAL_FIELDS = new Set(['source', 'evidenceNote', 'id', 'createdAt', 'updatedAt']);
const CONTEXT_FIELDS = [
  ['productOrService', 'Product or service'],
  ['targetCustomers', 'Target audience'],
  ['marketLocation', 'Market and location'],
  ['website', 'Website or landing-page URL'],
  ['marketingObjective', 'Marketing objective'],
  ['claimEvidence', 'Supporting claim evidence'],
  ['budget', 'Approved budget']
];

function suppliedText(task = {}) {
  const context = task.clientContext || {};
  return [
    task.description,
    task.desiredOutcome,
    ...(task.clarificationAnswers || []).flatMap(answer => [answer.question, answer.answer]),
    ...Object.entries(context)
      .filter(([key, value]) => !INTERNAL_FIELDS.has(key) && typeof value === 'string')
      .map(([, value]) => value)
  ].filter(Boolean).join('\n');
}

function heading(line) {
  return /^#{1,3}\s+/.test(line.trim());
}

function headingName(line) {
  return line.trim().replace(/^#{1,3}\s+/, '').replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
}

function isCautionary(line) {
  return CAUTION.test(line);
}

function isSourceSection(name) {
  return /^(?:sources?|references?|citations?|bibliography)(?:\b|\s*[:(])/i.test(name);
}

function claimEvidenceText(task = {}) {
  return [
    task.clientContext?.claimEvidence,
    ...(task.clarificationAnswers || []).map(answer => answer.answer)
  ].filter(Boolean).join('\n');
}

function evidenceForProductClaim(task, line) {
  const evidence = claimEvidenceText(task);
  const evidenceLines = evidence.split(/\r?\n/);
  const claimTerms = line.match(PRODUCT_CLAIM) || [];
  return claimTerms.length > 0 && claimTerms.every(term => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phrase = new RegExp(escaped, 'i');
    const denied = new RegExp(`\\b(?:not|never|no|without|isn't|is not|doesn't|does not|unverified|unsupported)\\b[^.!?\\n]{0,40}${escaped}`, 'i');
    return evidenceLines.some(evidenceLine => phrase.test(evidenceLine) && !denied.test(evidenceLine));
  });
}

function hasSection(lines, patterns) {
  return lines.some(line => heading(line) && patterns.some(pattern => pattern.test(headingName(line))));
}

function replaceSection(lines, patterns, title, body) {
  const start = lines.findIndex(line => heading(line) && patterns.some(pattern => pattern.test(headingName(line))));
  if (start < 0) return [...lines, '', `## ${title}`, ...body];
  let end = start + 1;
  while (end < lines.length && !heading(lines[end])) end += 1;
  lines.splice(start, end - start, `## ${title}`, ...body);
  return lines;
}

function consolidateSections(lines, patterns, title, fallback = []) {
  const kept = [];
  const bodies = [];
  let insertionIndex = -1;
  for (let index = 0; index < lines.length; index += 1) {
    if (!heading(lines[index]) || !patterns.some(pattern => pattern.test(headingName(lines[index])))) {
      kept.push(lines[index]);
      continue;
    }
    if (insertionIndex < 0) insertionIndex = kept.length;
    const body = [];
    index += 1;
    while (index < lines.length && !heading(lines[index])) {
      if (lines[index].trim()) body.push(lines[index].trim());
      index += 1;
    }
    bodies.push(...body);
    index -= 1;
  }
  const unique = [];
  const seen = new Set();
  for (const item of bodies) {
    const key = item.toLowerCase().replace(/^[-*+]\s+|^\d+[.)]\s+/, '').replace(/\s+/g, ' ').trim();
    if (key && !seen.has(key)) { seen.add(key); unique.push(item); }
  }
  const body = unique.length ? unique : fallback;
  const section = body.length ? [`## ${title}`, ...body] : [];
  if (!section.length) return kept;
  if (insertionIndex < 0) return [...kept, '', ...section];
  kept.splice(insertionIndex, 0, ...section);
  return kept;
}

function neutralizeUnsupportedSafetyAdvice(line) {
  if (/\buse\s+(?:two|2|multiple|more than one)\b[^.!?]{0,80}\b(?:peace of mind|safer|safety|secure|security|protect)\b/i.test(line)) {
    return '- Choose the quantity based on the rider’s needs; no safety or security benefit has been verified.';
  }
  return line;
}

function neutralizeUnsupportedAudienceDetail(line, task = {}) {
  const supplied = suppliedText(task);
  const demographicPattern = /\b(?:young|older|senior|teenage|students?|men|women|male|female|high[- ]income|low[- ]income|urban|rural|aged?\s+\d{1,2}|\d{1,2}\s*[-–]\s*\d{1,2})\b/i;
  const audiencePattern = /\b(?:audience|customers?|cyclists?|riders?|commuters?|consumers?|shoppers?)\b/i;
  const outputHasDemographicDetail = demographicPattern.test(line) && audiencePattern.test(line);
  const suppliedHasDemographicDetail = demographicPattern.test(supplied);
  if (outputHasDemographicDetail && !suppliedHasDemographicDetail) {
    return '- Target audience: not supplied. Confirm the intended audience before using this segment.';
  }
  return line;
}

function canonicalReportHeading(line) {
  const name = headingName(line);
  if (/^(?:campaign overview|campaign summary|overview)$/i.test(name)) return '## At a glance';
  if (/^(?:content calendar|social media calendar|posts|draft content)$/i.test(name)) return '## Work product';
  if (/^(?:pre[- ]publishing checklist|publishing checklist|before publishing|before you publish|pre[- ]publish checks)$/i.test(name)) return '## Publishing checks';
  if (/^(?:unknowns|unverified information|missing information)$/i.test(name)) return '## Unknown information';
  if (/^(?:items to confirm|user-approved assumptions|approved assumptions)$/i.test(name)) return '## Items to confirm';
  return line;
}

function deduplicateReportSections(lines) {
  const result = [];
  const sections = new Map();
  let active = null;

  const flush = () => {
    if (!active) return;
    const existing = sections.get(active.key);
    if (!existing) {
      const section = { heading: active.heading, body: [...active.body] };
      sections.set(active.key, section);
      result.push(section);
    } else {
      existing.body.push(...active.body);
    }
    active = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();

    // Level-three headings mark individual social posts. Keep each post and
    // its repeated field labels intact; deduplicating across posts destroys
    // valid fields such as repeated "Format: Short post" lines.
    if (/^###\s+/.test(trimmed)) {
      flush();
      result.push(line);
      continue;
    }

    if (/^##\s+/.test(trimmed)) {
      flush();
      const canonical = canonicalReportHeading(line);
      active = { heading: canonical, key: headingName(canonical), body: [] };
      continue;
    }

    if (active) active.body.push(line);
    else result.push(line);
  }
  flush();

  return result.flatMap(section => {
    if (!section || !section.heading) return [section];
    const seen = new Set();
    const body = section.body.filter(line => {
      const trimmed = line.trim();
      if (!trimmed) return false;
      const key = trimmed.toLowerCase().replace(/^[-*+ ]+/, '').replace(/\s+/g, ' ');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return body.length ? [section.heading, ...body] : [section.heading];
  });
}

function neutralizeProductClaims(line) {
  let result = line;
  let changed = false;
  for (const [pattern, replacement] of PRODUCT_CLAIM_REWRITES) {
    const next = result.replace(pattern, replacement);
    if (next !== result) changed = true;
    result = next;
  }
  result = result.replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1');
  return { text: result, changed };
}

function normalizeSocialCalendarTables(output, task = {}) {
  const taskText = `${task.description || ''} ${task.desiredOutcome || ''}`;
  if (!/\b(?:social media|social content|content calendar)\b/i.test(taskText)) return String(output || '');
  const lines = String(output || '').split(/\r?\n/);
  const result = [];
  for (let index = 0; index < lines.length; index += 1) {
    const headerLine = lines[index].trim();
    if (!headerLine.startsWith('|') || !headerLine.includes('|', 1)) {
      result.push(lines[index]);
      continue;
    }
    const parse = row => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
    const header = parse(headerLine).map(cell => cell.replace(/[*`]/g, '').toLowerCase().trim());
    const isCalendar = header.some(cell => /^(?:day|date)$/.test(cell)) &&
      header.some(cell => /^platform$/.test(cell)) &&
      header.some(cell => /^(?:content type|format)$/.test(cell)) &&
      header.some(cell => /^(?:draft caption|caption)$/.test(cell)) &&
      header.some(cell => /^hashtags?$/.test(cell)) &&
      header.some(cell => /^(?:cta|call to action)$/.test(cell));
    if (!isCalendar || !lines[index + 1]?.trim().startsWith('|')) {
      result.push(lines[index]);
      continue;
    }
    const separator = parse(lines[index + 1]);
    if (!separator.every(cell => /^[-:\s]+$/.test(cell))) {
      result.push(lines[index]);
      continue;
    }
    index += 1;
    const posts = [];
    const lastContent = [...result].reverse().find(line => line.trim());
    if (lastContent && /^#{1,2}\s+recommendations?\s*$/i.test(lastContent.trim())) {
      result[result.lastIndexOf(lastContent)] = '## Work product';
    } else if (!lastContent || !/^#{1,2}\s+work product\s*$/i.test(lastContent.trim())) {
      result.push('## Work product');
    }
    while (index + 1 < lines.length && lines[index + 1].trim().startsWith('|')) {
      index += 1;
      let cells = parse(lines[index]);
      if (cells.every(cell => /^[-:\s]+$/.test(cell))) continue;
      const combinedPlatform = cells[1]?.match(/^(.+?)\s*\((.+)\)$/);
      if (combinedPlatform && cells.length === 7) {
        cells.splice(1, 1, combinedPlatform[1].trim(), combinedPlatform[2].trim());
      } else if (combinedPlatform && cells.length === 8) {
        cells.splice(1, 1, combinedPlatform[1].trim(), combinedPlatform[2].trim());
        cells.splice(4, 2, `${cells[4]} — ${cells[5]}`);
      }
      if (cells.length === 7) cells.splice(2, 0, 'Format not specified');
      if (cells.length !== 8) {
        posts.push(`### ${cells[0] || 'Scheduled post'}\n- **Details:** ${cells.filter(Boolean).slice(1).join(' · ')}`);
        continue;
      }
      const [day, platform, format, theme, visual, caption, hashtags, cta] = cells;
      posts.push([
        `### ${day} — ${platform}`,
        `- **Format:** ${format || 'Not specified'}`,
        `- **Theme:** ${theme || 'Not specified'}`,
        `- **Visual concept:** ${visual || 'To be confirmed'}`,
        `- **Caption:** ${caption || 'Draft caption not supplied'}`,
        `- **Hashtags:** ${hashtags || 'Not specified'}`,
        `- **CTA:** ${cta || 'To be confirmed'}`
      ].join('\n'));
    }
    result.push(...posts);
  }
  return result.join('\n');
}

export function missingClientInformation(task = {}) {
  const context = task.clientContext || {};
  const clarificationText = (task.clarificationAnswers || []).map(answer => `${answer.question || ''} ${answer.answer || ''}`).join(' ').toLowerCase();
  const request = `${task.description || ''} ${task.desiredOutcome || ''} ${clarificationText}`.toLowerCase();
  const allSupplied = `${request} ${Object.values(context).filter(value => typeof value === 'string').join(' ')}`;
  const socialPlan = /\b(?:social media|social content|content calendar)\b/i.test(request);
  const relevant = new Set();
  if (/\b(product|service|offer|menu|feature|benefit|claim)\b/.test(request)) relevant.add('productOrService');
  if (/\b(customers?|audience|segment|persona|consumers?|target market)\b/.test(request) || socialPlan) relevant.add('targetCustomers');
  if (/\b(market|location|local|region|country|competitor|launch)\b/.test(request)) relevant.add('marketLocation');
  if (/\b(website|web page|landing page|seo|search|traffic to the website)\b/.test(request)) relevant.add('website');
  const hasObjective = Boolean(task.desiredOutcome) || /\b(goal|objective|aim|purpose)\b/.test(clarificationText) || /\b(?:increase|grow|improve|promote|drive|generate|raise|build|launch|awareness|leads|sales|traffic|retention|engagement)\b/.test(request);
  if (/\b(objective|goal|conversion|awareness|lead|campaign)\b/.test(request) && !hasObjective) relevant.add('marketingObjective');
  if (/\b(paid|advertising|ads|ad spend|media budget)\b/.test(request)) relevant.add('budget');
  if (/\b(certified|gluten[- ]free|organic[- ]certified|sustainable|claim|benefit|ingredient)\b/.test(request)) relevant.add('claimEvidence');

  const hasProductDetails = Boolean(context.productOrService) || /\b(?:helmets?|bike lights?|lights?|locks?|storage bags?|bike bags?|accessories)\b/.test(clarificationText);
  const hasAudience = Boolean(context.targetCustomers) || /\b(?:local households|households interested|audience is (?:local|cyclists?|riders?|commuters?)|cyclists?|riders?|commuters?|adults?\s*\d{0,2}|age\s*(?:range|group))\b/i.test(request) || /\b(?:target audience|audience|cyclists?|riders?|commuters?|adults?\s*\d{0,2}|age\s*(?:range|group))\b/i.test(clarificationText);
  const hasWebsite = Boolean(context.website) || /https?:\/\/|\bwww\./i.test(allSupplied);
  const hasMarket = Boolean(context.marketLocation) || /\b(?:market|location|country|region)\b.{0,50}\b(?:Latvia|Europe|United States|UK|India|global|local)\b/i.test(clarificationText);
  return CONTEXT_FIELDS
    .filter(([key]) => relevant.has(key) && !String(context[key] || '').trim() && !(
      (key === 'productOrService' && hasProductDetails) ||
      (key === 'targetCustomers' && hasAudience) ||
      (key === 'website' && hasWebsite) ||
      (key === 'marketLocation' && hasMarket) ||
      (key === 'marketingObjective' && hasObjective)
    ))
    .map(([, label]) => label);
}

function normalizeWorkingAssumptions(lines, task = {}) {
  const context = task.clientContext || {};
  const answers = task.clarificationAnswers || [];
  const baseSupplied = [task.description, task.desiredOutcome,
    ...Object.entries(context).filter(([key, value]) => !INTERNAL_FIELDS.has(key) && typeof value === 'string').map(([, value]) => value)
  ].filter(Boolean).join('\n');
  const answerFor = pattern => answers.filter(item => pattern.test(item.question || '')).map(item => item.answer || '').join('\n');
  const audienceSupplied = `${baseSupplied}\n${answerFor(/audience|customer|segment|persona/i)}`;
  const timeSupplied = `${baseSupplied}\n${answerFor(/posting time|schedule|publish time|timing/i)}`;
  const assetsSupplied = `${baseSupplied}\n${answerFor(/asset|photo|image|video|creative/i)}`;
  const linkSupplied = `${baseSupplied}\n${answerFor(/website|URL|link|landing page/i)}`;
  const hasAudience = /\b(?:local households|households interested|audience is (?:local|cyclists?|riders?|commuters?)|audience|cyclists?|riders?|commuters?|adults?\s*\d{0,2})\b/i.test(audienceSupplied);
  const hasTime = /\b(?:post(?:ing)? at|schedule at|\d{1,2}(?::\d{2})?\s?(?:am|pm)|morning|afternoon|evening)\b/i.test(timeSupplied);
  const hasAssets = /\b(?:photos?|photography|videos?|creative assets?|product images?)\b/i.test(assetsSupplied);
  const hasUrl = /https?:\/\/|\bwww\./i.test(linkSupplied);
  const start = lines.findIndex(line => heading(line) && /^(?:assumptions|working assumptions|items to confirm)$/i.test(headingName(line)));
  if (start < 0) return lines;
  let end = start + 1;
  while (end < lines.length && !heading(lines[end])) end += 1;
  const normalized = [];
  const seen = new Set();
  for (let index = start + 1; index < end; index += 1) {
    let line = lines[index].trim();
    if (!line) continue;
    line = line.replace(/^\d+[.)]\s+/, '- ');
    if (!hasAudience && /\b(?:target audience|audience range)\b/i.test(line)) {
      line = '- Target audience: not supplied. Define the intended rider segments before publishing.';
    } else if (!hasTime && /\bposting times?\b|\bpost(?:ing)? time\b/i.test(line)) {
      line = '- Posting time: not supplied. Choose timing after reviewing the audience and platform insights.';
    } else if (!hasAssets && /\bvisual assets?\b|\bcreative assets?\b|\b(?:stock|in-house) visuals?\b|\bvisuals? (?:are|is) available\b/i.test(line)) {
      line = '- Creative assets: availability is not confirmed. Prepare or source the required visuals before publishing.';
    } else if (!hasUrl && /\bCTA\b/i.test(line) && /\b(?:link|URL|landing page|product page)\b/i.test(line)) {
      line = '- CTA destination: no website or landing-page URL was supplied. Add a verified link before publishing.';
    }
    const key = line.toLowerCase().replace(/^[-*+]\s+/, '').replace(/\s+/g, ' ').trim();
    if (!seen.has(key)) { seen.add(key); normalized.push(line); }
  }
  lines.splice(start + 1, end - start - 1, ...normalized);
  return lines;
}

function canonicalInformation(task = {}) {
  const context = task.clientContext || {};
  const supplied = Object.entries(context)
    .filter(([key, value]) => !INTERNAL_FIELDS.has(key) && typeof value === 'string' && value.trim())
    .map(([key, value]) => `- ${key}: ${value}`);
  const provenance = context.source === 'demonstration'
    ? 'Demonstration profile information. Not independently verified.'
    : supplied.length
      ? 'Information supplied for this task. Not independently verified.'
      : 'No saved client profile was supplied.';
  return [
    provenance,
    `- Task request: ${task.description || 'No task request was recorded.'}`,
    ...(task.desiredOutcome ? [`- Desired outcome: ${task.desiredOutcome}`] : []),
    ...(task.clarificationAnswers || []).map(answer => `- Clarification supplied: ${answer.question || 'Question'} Answer: ${answer.answer || ''}`),
    ...supplied
  ];
}

function qualityFinding(findings, type, line, action) {
  findings.push({ type, text: line, action });
}

function reorderClientReport(lines, task = {}) {
  const goalAnswer = (task.clarificationAnswers || []).find(answer => /\b(goal|objective|aim|purpose)\b/i.test(answer.question || ''))?.answer;
  const preamble = [];
  const sections = [];
  let current = null;
  for (const line of lines) {
    if (/^##\s+/.test(line.trim())) {
      if (current) sections.push(current);
      current = { title: headingName(line), lines: [line] };
    } else if (current) current.lines.push(line);
    else preamble.push(line);
  }
  if (current) sections.push(current);
  const existingSummary = sections.find(section => section.title === 'at a glance');
  const summary = existingSummary?.lines || ['## At a glance', `- Prepared: ${task.description || 'The requested deliverable.'}`];
  if (!existingSummary && task.desiredOutcome) summary.push(`- Goal: ${task.desiredOutcome}`);
  else if (!existingSummary && goalAnswer) summary.push(`- Goal: ${goalAnswer}`);
  const reportSections = sections.filter(section => section.title !== 'at a glance');
  const priority = title => {
    if (/^(?:work product|deliverable)$/.test(title)) return 0;
    if (/^working assumptions$/.test(title)) return 1;
    if (/^recommendations$/.test(title)) return 2;
    if (/^before you publish$/.test(title)) return 3;
    if (/^information supplied by the client$/.test(title)) return 4;
    if (/^verified facts$/.test(title)) return 5;
    if (/^publishing checks$/.test(title)) return 6;
    return 7;
  };
  reportSections.sort((a, b) => priority(a.title) - priority(b.title));
  return [...summary, ...preamble, ...reportSections.flatMap(section => section.lines)];
}


const UNSUPPLIED_CYCLING_PRODUCT = /\b(?:bike|bicycle|cycling)?\s*(?:locks?|front lights?|bike lights?|lights?|reflectors?|bags?|pouches?|multi[- ]?tools?|bottle holders?|water bottles?|phone holders?|helmets?|grips?|saddle bags?|handlebar bags?|pedal reflectors?|reflective jackets?)\b/i;
const UNSUPPORTED_CYCLING_SAFETY_COPY = /\b(?:secure your ride|reliable cycling accessories|worry[- ]free ride|keep (?:your )?bike and essentials safe|keep (?:your )?bike safe|protect your ride|ride safe|safer ride|safe cycling|security for your ride|peace of mind)\b/i;

function suppliedSpecificProductText(task = {}) {
  const context = task.clientContext || {};
  return [
    context.productOrService,
    ...(task.clarificationAnswers || []).map(item => item.answer || '')
  ].filter(Boolean).join('\n');
}

function productIsExplicitlySupplied(task = {}) {
  const supplied = suppliedSpecificProductText(task);
  if (!supplied.trim()) return false;
  const negativePrefix = /\b(?:no|not|never|do not|don't|do not invent|don't invent|without|does not include|not supplied|not provided)\b[^.!?\n]{0,60}$/i;
  for (const match of supplied.matchAll(new RegExp(UNSUPPLIED_CYCLING_PRODUCT.source, 'ig'))) {
    const before = supplied.slice(Math.max(0, match.index - 70), match.index);
    if (!negativePrefix.test(before)) return true;
  }
  return false;
}

function isConfirmationOnlyProductReference(line) {
  const text = String(line || '').trim()
    .replace(/^[-*+]\s*/, '')
    .replace(/^\*\*[^*]+:\*\*\s*/, '')
    .replace(/^[^:]{1,40}:\s*/, '');
  return /^(?:confirm|verify|check|review)\b/i.test(text) &&
    /\b(?:before making this claim|before using this claim|before publishing|details? to confirm|not yet confirmed|has not been verified)\b/i.test(text);
}

function sanitizeUnprovidedCyclingProducts(lines, task = {}, findings = []) {
  const taskText = suppliedText(task);
  if (!isSocialCalendarTask(task) || !/\b(?:cycling|cyclist|bicycle|bike|rider|riding)\b/i.test(taskText) || productIsExplicitlySupplied(task)) return lines;
  const result = [...lines];
  const posts = collectSocialPostStarts(result);
  for (let p = 0; p < posts.length; p += 1) {
    const start = posts[p].index + 1;
    let end = posts[p + 1]?.index ?? result.length;
    for (let cursor = start; cursor < end; cursor += 1) {
      if (/^##\s+/.test(result[cursor].trim())) { end = cursor; break; }
    }
    for (let i = start; i < end; i += 1) {
      const line = result[i];
      if ((!UNSUPPLIED_CYCLING_PRODUCT.test(line) && !UNSUPPORTED_CYCLING_SAFETY_COPY.test(line)) || isConfirmationOnlyProductReference(line)) continue;
      const trimmed = line.trim();
      let replacement = null;
      if (UNSUPPORTED_CYCLING_SAFETY_COPY.test(trimmed)) {
        qualityFinding(findings, 'unsupported_cycling_safety_copy', trimmed, 'Replaced unsupported cycling safety or security language with neutral lifestyle copy.');
        if (/\bcaption\s*:/i.test(trimmed)) {
          replacement = '- **Caption:** Every ride has its own story. What is one moment from a ride that always makes you smile?';
        } else if (/\b(?:CTA|call\s+to\s+action)\s*:/i.test(trimmed)) {
          replacement = '- **CTA:** Share your favourite cycling route or riding moment.';
        } else {
          replacement = '- Keep the message focused on general cycling experiences; do not make safety or security promises.';
        }
      } else if (/\b(?:our )?(?:handle[- ]bar )?bags? keeps? (?:your )?(?:phone|snacks?|tools?|essentials|belongings)[^.!?]{0,80}\bwithin easy reach/i.test(trimmed)) {
        replacement = '- Confirm the bag’s storage and access features before making this claim.';
      } else if (/\bvisual(?:\s*\/\s*video)?(?:\s+concept)?\s*:/i.test(trimmed)) {
        replacement = '- **Visual concept:** A general cycling lifestyle scene featuring a rider and bicycle on a scenic route; no specific accessories or products are depicted.';
      } else if (/\bcaption\s*:/i.test(trimmed)) {
        replacement = '- **Caption:** Every ride has its own story. 🌿 What is one moment from a ride that always makes you smile?';
      } else if (/\bhashtags?\s*:/i.test(trimmed)) {
        replacement = '- **Hashtags:** #CyclingLife #CyclingCommunity #RideTogether #OutdoorMoments';
      } else if (/\b(?:CTA|call\s+to\s+action)\s*:/i.test(trimmed)) {
        replacement = '- **CTA:** Share your favourite cycling route or riding moment.';
      } else if (/\bpurpose\s*:/i.test(trimmed)) {
        replacement = '- **Purpose:** Encourage community engagement around general cycling experiences.';
      } else {
        replacement = '- Keep the creative focused on a rider, bicycle and general cycling lifestyle; do not depict a specific accessory.';
      }
      result[i] = replacement;
      findings.push({ type: 'unsupported_specific_product', text: trimmed, action: 'Replaced an unprovided specific product reference with a general cycling-lifestyle alternative.' });
    }
  }
  return result;
}


const SOCIAL_UNSUPPORTED_SPECIFICITY = [
  /\b(?:since|founded in|established in)\s+(?:19|20)\d{2}\b/i,
  /\b(?:this week'?s?|weekly|every week|week after week)\b/i,
  /\b(?:heirloom|cherry|roma|beefsteak)\s+tomato(?:es)?\b/i,
  /\b(?:apples?|pears?|carrots?|lettuce|spinach|kale|strawberries|blueberries|raspberries|oranges?|bananas?)\b/i,
  /\b(?:reusable|biodegradable|compostable|plastic[- ]free|returnable)\s+(?:boxes|packaging|bags|containers)\b/i,
  /\b(?:bike|bicycle|electric|same[- ]day|home)\s+deliver(?:y|ies)\b/i,
  /\b(?:our soil|our farm|our fields|we grow|hand[- ]picked|picked by hand|harvested by us|farmers?['’] hands|farm[- ]to[- ]table|farm['’]s\s+(?:vegetable|fruit|produce)\s+(?:rows?|fields?))\b/i,
  /\bcrisp\b/i,
  /\b(?:longtime|long-standing)\s+farmer\b/i,
  /\bfarm\s+origin\b/i,
  /\b(?:eco[- ]values?|environmental values?|sustainab(?:le|ility)|eco[- ]friendly)\b/i,
  /\b(?:child|children|kid|kids|family)\s+(?:helping|washing|preparing|picking)\b/i,
  /\b(?:community garden|neighbou?rhood garden|garden partnership|partner(?:ship|ed|ing)? with|volunteers?|planting seedlings)\b/i,
  /\b(?:harvest day|behind the scenes|loading crates|farmers? (?:gently )?harvesting|our growers|at the field|from our fields)\b/i,
  /\b(?:family meals?|weeknight dinners?|food waste|storage tips?|store produce properly|reduce food waste|ready[- ]to[- ]cook|recipe tips?)\b/i,
  /\b(?:fruit box launch|vegetable box launch|new .*?box is ready|box is ready)\b/i
];

function containsUnprovidedNamedPerson(line, source) {
  const matches = line.matchAll(/\b(?:[Mm]eet|[Ii]ntroducing|[Ss]ay hello to|[Tt]hank|[Ff]eature)\s+([A-Z][a-z]{2,})(?:\s+([A-Z][a-z]{2,}))?/g);
  for (const match of matches) {
    const name = [match[1], match[2]].filter(Boolean).join(' ');
    if (!new RegExp(`\\b${name.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\b`, 'i').test(source)) return true;
  }
  return false;
}

function socialEvidenceText(task = {}) {
  const context = task.clientContext || {};
  let request = `${task.description || ''}\n${task.desiredOutcome || ''}`;
  // Negative examples and prohibition lists are instructions, never evidence that a claim is true.
  request = request.split(/\b(?:strict factual rules|never invent|do not invent|must not invent|prohibited claims)\b/i)[0];
  const savedFacts = Object.entries(context)
    .filter(([key, value]) => !INTERNAL_FIELDS.has(key) && typeof value === 'string' && value.trim())
    .map(([, value]) => value);
  return [request, ...savedFacts].join('\n');
}

function hasUnsupportedSocialSpecificity(line, source) {
  if (containsUnprovidedNamedPerson(line, source)) return true;
  return SOCIAL_UNSUPPORTED_SPECIFICITY.some(pattern => {
    const match = line.match(pattern);
    if (!match) return false;
    return !source.toLowerCase().includes(match[0].toLowerCase());
  });
}

function sanitizeUnverifiedSocialSpecifics(lines, task = {}, findings = []) {
  if (!isSocialCalendarTask(task)) return lines;
  const source = socialEvidenceText(task);
  const result = [...lines];
  const posts = collectSocialPostStarts(result);
  for (let position = 0; position < posts.length; position += 1) {
    const start = posts[position].index + 1;
    let end = posts[position + 1]?.index ?? result.length;
    for (let cursor = start; cursor < end; cursor += 1) {
      if (/^##\s+/.test(result[cursor].trim())) { end = cursor; break; }
    }
    for (let index = start; index < end; index += 1) {
      const line = result[index];
      if (!hasUnsupportedSocialSpecificity(line, source)) continue;
      const trimmed = line.trim();
      let replacement;
      if (/\bvisual(?:\s*\/\s*video)?(?:\s+concept)?\s*:/i.test(trimmed)) {
        replacement = '- **Visual concept:** Proposed concept (not a confirmed asset): a simple composition featuring only products explicitly listed in the brief. Confirm actual items and image availability before use.';
      } else if (/\bcaption\s*:/i.test(trimmed)) {
        replacement = '- **Caption:** Discover the products described in the brief. What would you like to learn more about?';
      } else if (/\bhashtags?\s*:/i.test(trimmed)) {
        replacement = '- **Hashtags:** #BrandCommunity #FreshFood #LocalProduce';
      } else if (/\b(?:CTA|call\s+to\s+action)\s*:/i.test(trimmed)) {
        replacement = '- **CTA:** Tell us what you would like to see featured next.';
      } else if (/\btopic\s*:/i.test(trimmed)) {
        replacement = '- **Topic:** The product categories and information supplied in the brief.';
      } else {
        replacement = '- Confirm this specific detail with the client before using it.';
      }
      result[index] = replacement;
      qualityFinding(findings, 'unsupported_social_specificity', trimmed, 'Replaced an unprovided person, date, product detail, operational practice or asset assumption with neutral copy.');
    }
  }

  // Hashtags can imply certifications, health benefits or operating practices too.
  for (let index = 0; index < result.length; index += 1) {
    const line = result[index];
    if (!/\bhashtags?\s*:/i.test(line)) continue;
    const cleaned = line.replace(/#[A-Za-z0-9_]+/g, tag => {
      const risky = /^(?:#?)(?:SustainableFarming|EcoFriendly|SustainableDelivery|HealthyHabits|FarmToTable|OrganicCertified|CertifiedOrganic)$/i.test(tag.replace(/^#/, ''));
      return risky && !source.toLowerCase().includes(tag.toLowerCase()) ? '' : tag;
    }).replace(/\s{2,}/g, ' ').trim();
    if (cleaned !== line.trim()) {
      result[index] = cleaned || '- **Hashtags:** Use only descriptive hashtags supported by the supplied business information.';
      qualityFinding(findings, 'unsupported_social_hashtag', line.trim(), 'Removed hashtags that implied unprovided sustainability, health, certification or sourcing claims.');
    }
  }

  // Keep social hashtags within the facts supplied by the brief; remove implied campaigns, services or activities.
  const allowedTags = new Set(['#GreenLeafOrganics', '#FreshProduce', '#FreshFood', '#LocalProduce', '#LocallyGrown', '#SeasonalFruit', '#Vegetables', '#FruitBoxes']);
  const useProduceTagWhitelist = /\bGreenLeaf\s+Organics\b|\bfresh produce\b/i.test(source);
  for (let index = 0; index < result.length; index += 1) {
    if (!/\bhashtags?\s*:/i.test(normalizeBoldSocialFieldLabel(result[index]))) continue;
    const original = result[index];
    if (!useProduceTagWhitelist) continue;
    const tags = original.match(/#[A-Za-z0-9_]+/g) || [];
    const kept = tags.filter(tag => allowedTags.has(tag));
    const replacement = `- **Hashtags:** ${kept.length ? kept.join(' ') : '#GreenLeafOrganics #FreshProduce'}`;
    if (replacement !== original.trim()) {
      result[index] = replacement;
      qualityFinding(findings, 'unsupported_social_hashtag', original.trim(), 'Removed hashtags that implied unprovided products, partnerships, services, health, sustainability or customer activities.');
    }
  }

  // CTAs must not imply unprovided events, partnerships, customer assets or services.
  for (let index = 0; index < result.length; index += 1) {
    if (!/\b(?:CTA|call\s+to\s+action)\s*:/i.test(normalizeBoldSocialFieldLabel(result[index]))) continue;
    if (/\b(?:garden|family|customer photo|review|testimonial|pickup|delivery|website|link|order now|shop now)\b/i.test(result[index])) {
      const original = result[index];
      result[index] = '- **CTA:** Tell us which of the products described in the brief interests you most.';
      qualityFinding(findings, 'unsupported_social_cta', original.trim(), 'Replaced a CTA that relied on an unconfirmed activity, asset, service or destination.');
    }
  }

  // Do not assume brand assets or a documented visual identity already exist.
  for (let index = 0; index < result.length; index += 1) {
    const line = result[index];
    if (/\b(?:logo|colour palette|color palette|typography|brand guidelines)\b/i.test(line) &&
        !/\b(?:logo|colour palette|color palette|typography|brand guidelines)\b/i.test(source)) {
      result[index] = '- Use approved brand assets and guidelines if available; none were supplied for this task.';
      qualityFinding(findings, 'unprovided_brand_assets', line.trim(), 'Changed an assumed brand asset into an item to confirm.');
    }
  }

  // Specific posting windows must come from account analytics or client instructions.
  for (let index = 0; index < result.length; index += 1) {
    const line = result[index];
    if (/\b(?:schedule|post|publish).{0,80}\b(?:peak|high[- ]engagement|most active|\d{1,2}\s*(?:am|pm)|\d{1,2}:\d{2})\b/i.test(line) &&
        !/\b(?:schedule|post|publish).{0,80}\b(?:peak|high[- ]engagement|most active|\d{1,2}\s*(?:am|pm)|\d{1,2}:\d{2})\b/i.test(source)) {
      result[index] = '- Review account analytics before choosing posting times; no audience activity data was supplied.';
      qualityFinding(findings, 'unsupported_posting_window', line.trim(), 'Removed an unsupported posting-time recommendation because no account analytics or timing instructions were supplied.');
    }
  }
  return result;
}


const SOCIAL_BUSINESS_CLAIM_RULES = [
  { type: 'unsupported_social_availability', pattern: /\b(?:this week'?s?|weekly|every week|week after week|available now|in stock|season['’]?s best|freshest|new .*?(?:box|produce)|box is ready|ready for your kitchen|launch(?:ing)? now|now available)\b/i, allowed: /\b(?:seasonal fruit boxes?)\b/i },
  { type: 'unsupported_social_delivery', pattern: /\b(?:deliver(?:y|ies|ed|ing)|straight to your kitchen|to your door|doorstep|home delivery)\b/i, allowed: /\bdeliver(?:y|ies|ed|ing)\b/i },
  { type: 'unsupported_social_health', pattern: /\b(?:healthy|healthier|health|nutritious|nutrition(?:al)?|vitamins?|minerals?|boost(?:s|ing)?\s+(?:your\s+)?(?:health|energy|immunity))\b/i, allowed: /\b(?:healthy|healthier|health|nutritious|nutrition(?:al)?|vitamins?|minerals?)\b/i },
  { type: 'unsupported_social_sourcing', pattern: /\b(?:local growers?|local farms?|local farmers?|our farmers?|our growers?|farm[- ]to[- ]table|from the farm|farm[- ]fresh|farmers?['’] hands|grown on our farm|hand[- ]pick(?:ed|s|ing)?|harvest(?:ed|ing)?|fields?)\b/i, allowed: /\b(?:locally grown vegetables|local produce)\b/i },
  { type: 'unsupported_social_partnership', pattern: /\b(?:partner(?:ship|ed|ing)? with|community garden|neighbou?rhood garden|volunteers?|planting seedlings|grow together)\b/i, allowed: /$^/i },
  { type: 'unsupported_social_operations', pattern: /\b(?:harvest day|behind the scenes|loading crates|packing (?:orders|boxes|crates)|farmers? (?:gently )?harvest|our growers|at the field|from our fields)\b/i, allowed: /$^/i },
  { type: 'unsupported_social_food_advice', pattern: /\b(?:reduce food waste|food waste tips?|store produce properly|keep(?:ing)? (?:your )?produce (?:lasting|fresh) longer|use [“\"]?ugly[”\"]? vegetables|plan meals ahead|ready[- ]to[- ]cook)\b/i, allowed: /$^/i },
  { type: 'unsupported_social_customer_proof', pattern: /\b(?:happy customers?|satisfied customers?|thank you for supporting|thanks for supporting|received a (?:greenleaf )?(?:box|order)|share a photo of your family|tag a (?:friend|neighbor|neighbour)|customer photos?|customer stories?|our community loves)\b/i, allowed: /\b(?:happy customers?|satisfied customers?|received a (?:greenleaf )?(?:box|order)|customer photos?|customer stories?)\b/i },
  { type: 'unsupported_social_specific_product', pattern: /\b(?:vegetable box(?:es)?|packed (?:vegetable|fruit|produce) box(?:es)?|heirloom|cherry|roma|beefsteak)\b/i, allowed: /\bvegetable box(?:es)?\b/i }
];

function socialFallbackForField(line, task = {}) {
  const trimmed = String(line || '').trim();
  if (/\bvisual(?:\s*\/\s*video)?(?:\s+concept)?\s*:/i.test(trimmed)) {
    const source = socialEvidenceText(task).toLowerCase();
    const categories = [];
    if (/locally grown vegetables/.test(source)) categories.push('locally grown vegetables');
    if (/seasonal fruit boxes?/.test(source)) categories.push('seasonal fruit boxes');
    const products = categories.length ? categories.join(' or ') : 'the product or service categories explicitly listed in the brief';
    return `- **Visual concept:** Proposed concept, not a confirmed asset: a simple still-life featuring ${products}. Confirm actual items and image availability before use.`;
  }
  if (/\bcaption\s*:/i.test(trimmed)) {
    const source = socialEvidenceText(task).toLowerCase();
    const categories = [];
    if (/locally grown vegetables/.test(source)) categories.push('locally grown vegetables');
    if (/seasonal fruit boxes?/.test(source)) categories.push('seasonal fruit boxes');
    const products = categories.length ? categories.join(' and ') : 'the products or services described in the brief';
    return `- **Caption:** The brief describes ${products}. What would you like to know or see featured?`;
  }
  if (/\bhashtags?\s*:/i.test(trimmed)) {
    const tags = ['#BrandCommunity'];
    const source = socialEvidenceText(task).toLowerCase();
    if (/locally grown vegetables/.test(source)) tags.push('#LocallyGrown', '#LocalProduce');
    if (/seasonal fruit boxes?/.test(source)) tags.push('#SeasonalFruit');
    return `- **Hashtags:** ${tags.join(' ')}`;
  }
  if (/\b(?:CTA|call\s+to\s+action)\s*:/i.test(trimmed)) {
    return '- **CTA:** Tell us what you would like to know about the products described in the brief.';
  }
  if (/\bpurpose\s*:/i.test(trimmed)) {
    return '- **Purpose:** Introduce only the supplied product categories and invite conversation.';
  }
  if (/\btopic\s*:/i.test(trimmed)) {
    return '- **Topic:** The product categories and information supplied in the brief.';
  }
  return '- Confirm this business detail with the client before using it.';
}

/** Remove unsupported operational, health, sourcing, availability and social-proof claims from social posts. */
function sanitizeUnsupportedSocialBusinessClaims(lines, task = {}, findings = []) {
  if (!isSocialCalendarTask(task)) return lines;
  const source = socialEvidenceText(task).toLowerCase();
  const result = [...lines];
  const postStarts = collectSocialPostStarts(result).map(item => item.index);
  for (let position = 0; position < postStarts.length; position += 1) {
    const start = postStarts[position];
    let end = postStarts[position + 1] ?? result.length;
    for (let cursor = start + 1; cursor < end; cursor += 1) {
      if (/^##\s+/.test(result[cursor].trim())) { end = cursor; break; }
    }
    for (let index = start + 1; index < end; index += 1) {
      const line = result[index];
      const trimmed = line.trim();
      if (!trimmed) continue;
      // A visual is always a proposal unless a real asset was supplied; reject invented people, meals and operations.
      const visualField = /\bvisual(?:\s*\/\s*video)?(?:\s+concept)?\s*:/i.test(trimmed);
      if (visualField && /\b(?:family|child(?:ren)?|customer|farmer|hands?|packed|unpack(?:ing)?|washing|salad|stir[- ]?fry|kitchen|table|delivery|doorstep|volunteers?|garden|seedlings|harvest|crates|infographic|food waste|storage tips?|recipe|meal)\b/i.test(trimmed) &&
          !/\b(?:not a confirmed asset|proposed concept|illustrative concept)\b/i.test(trimmed)) {
        result[index] = socialFallbackForField(trimmed, task);
        qualityFinding(findings, 'unsupported_social_visual_detail', trimmed, 'Replaced a visual concept that implied unconfirmed people, products, meals, assets or operations.');
        continue;
      }
      const matched = SOCIAL_BUSINESS_CLAIM_RULES.find(rule => {
        const match = trimmed.match(rule.pattern);
        if (!match) return false;
        return !rule.allowed.test(source) || !source.includes(match[0].toLowerCase());
      });
      if (!matched) continue;
      result[index] = socialFallbackForField(trimmed, task);
      qualityFinding(findings, matched.type, trimmed, 'Replaced an unsupported business claim with wording limited to information supplied in the task brief.');
    }
  }
  const unsupportedHashtag = /#(?:LocalFarmers|HealthyHome|FreshFromFarm|FarmToTable|HappyCustomers|OrganicCertified|CertifiedOrganic|SustainableFarming|EcoFriendly)/i;
  for (let index = 0; index < result.length; index += 1) {
    if (!/\bhashtags?\s*:/i.test(result[index]) || !unsupportedHashtag.test(result[index])) continue;
    const cleaned = result[index].replace(/#(?:LocalFarmers|HealthyHome|FreshFromFarm|FarmToTable|HappyCustomers|OrganicCertified|CertifiedOrganic|SustainableFarming|EcoFriendly)\b/ig, '').replace(/\s{2,}/g, ' ').trim();
    result[index] = cleaned || '- **Hashtags:** #BrandCommunity #LocalProduce';
    qualityFinding(findings, 'unsupported_social_hashtag', result[index], 'Removed hashtags that implied unprovided sourcing, health, customer-history or certification claims.');
  }
  return result;
}

/** Final safety check: report any unsupported social-business claims left after cleanup. */
export function validateSocialContentGrounding(output, task = {}) {
  if (!isSocialCalendarTask(task)) return { applicable: false, complete: true, issues: [] };
  const source = socialEvidenceText(task).toLowerCase();
  const lines = String(output || '').split(/\r?\n/);
  const starts = collectSocialPostStarts(lines).map(item => item.index);
  const issues = [];
  for (let position = 0; position < starts.length; position += 1) {
    let end = starts[position + 1] ?? lines.length;
    for (let cursor = starts[position] + 1; cursor < end; cursor += 1) {
      if (/^#{1,6}\s+/.test(lines[cursor].trim())) { end = cursor; break; }
    }
    for (const line of lines.slice(starts[position] + 1, end)) {
      const matched = SOCIAL_BUSINESS_CLAIM_RULES.find(rule => {
        const match = line.match(rule.pattern);
        return match && (!rule.allowed.test(source) || !source.includes(match[0].toLowerCase()));
      });
      if (matched) issues.push(`${matched.type}: ${line.trim()}`);
      if (hasUnsupportedSocialSpecificity(line, source)) issues.push(`unsupported_social_specificity: ${line.trim()}`);
      if (/\bvisual(?:\s*\/\s*video)?(?:\s+concept)?\s*:/i.test(line) && /\b(?:family|child(?:ren)?|customer|farmer|hands?|packed|unpack(?:ing)?|washing|salad|stir[- ]?fry|kitchen|table|delivery|doorstep|volunteers?|garden|seedlings|harvest|crates|infographic|food waste|storage tips?|recipe|meal)\b/i.test(line) &&
          !/\b(?:not a confirmed asset|proposed concept|illustrative concept)\b/i.test(line)) {
        issues.push(`unsupported_social_visual_detail: ${line.trim()}`);
      }
    }
  }
  return { applicable: true, complete: issues.length === 0, issues };
}


function ensureSocialVisualConcepts(lines, task = {}) {
  if (!isSocialCalendarTask(task)) return lines;
  const result = [...lines];
  const starts = collectSocialPostStarts(result).map(item => item.index);
  for (let p = starts.length - 1; p >= 0; p -= 1) {
    const start = starts[p];
    const end = starts[p + 1] ?? result.length;
    const block = result.slice(start + 1, end);
    const visualPattern = POST_FIELDS.find(([name]) => name === 'visual concept')[1];
    const formatPattern = POST_FIELDS.find(([name]) => name === 'format')[1];
    const visualIndex = block.findIndex(line => visualPattern.test(line));
    const hasVisual = visualIndex >= 0 && fieldHasContent(block, visualIndex, block[visualIndex].match(visualPattern)?.[1] || '');
    if (!hasVisual) {
      const formatIndex = block.findIndex(line => formatPattern.test(line));
      const fallbackVisual = /\b(?:cycling|cyclist|bicycle|bike|rider|riding)\b/i.test(suppliedText(task))
        ? '- **Visual concept:** A general cycling lifestyle scene featuring a rider and bicycle on a scenic route; no specific accessories or products are depicted.'
        : '- **Visual concept:** Proposed concept (not a confirmed asset): a simple composition featuring only products or services explicitly listed in the brief. Confirm actual items and image availability before use.';
      if (visualIndex >= 0) {
        result[start + 1 + visualIndex] = fallbackVisual;
      } else {
        const insertAt = start + 1 + (formatIndex >= 0 ? formatIndex + 1 : 0);
        result.splice(insertAt, 0, fallbackVisual);
      }
    }
  }
  return result;
}

function normalizeBoldSocialFieldLabel(line) {
  return String(line || '').replace(/^(\s*(?:[-*+]\s*)?)\*\*(Platform|Topic|Format|Content Format|Visual Concept|Visual\/Video Concept|Video Concept|Creative Direction|Caption|Hashtags?|CTA|Call to Action|Purpose):\*\*/i, '$1$2:');
}

export function auditConsolidatedOutput(output, task = {}) {
  const source = suppliedText(task);
  const explicitHypotheticalBudget = /\b(?:hypothetical|illustrative|example budget|budget scenario)\b/i.test(`${task.description || ''}\n${task.desiredOutcome || ''}`);
  const findings = [];
  const safeLines = [];
  let insideSources = false;

  const normalizedOutput = normalizeSocialCalendarTables(output, task);
  for (const sourceLine of normalizedOutput.split(/\r?\n/)) {
    let rawLine = neutralizeUnsupportedAudienceDetail(neutralizeUnsupportedSafetyAdvice(sourceLine), task);
    let line = rawLine.trim();
    if (!line) {
      safeLines.push(rawLine);
      continue;
    }
    if (heading(line)) {
      insideSources = isSourceSection(headingName(line));
      if (insideSources) qualityFinding(findings, 'unsupported_source', line, 'Removed an unverified source or citation section because no research was performed.');
      else safeLines.push(rawLine);
      continue;
    }
    if (insideSources) continue;
    if (/^\s*(?:[-*+]\s*)?(?:sources?|references?|citations?)\s*:/i.test(line)) {
      qualityFinding(findings, 'unsupported_source', line, 'Removed an unverified source or citation because no research was performed.');
      continue;
    }
    if (/^\s*(?:[-*+]\s*)?\[\d+\]\s+/.test(line)) {
      qualityFinding(findings, 'unsupported_source', line, 'Removed an unverified numbered citation because no research was performed.');
      continue;
    }

    const claimHasEvidence = evidenceForProductClaim(task, line);
    const neutralized = claimHasEvidence ? { text: rawLine, changed: false } : neutralizeProductClaims(rawLine);
    if (neutralized.changed) {
      qualityFinding(findings, 'unsupported_product_claim', line, 'Flagged an unsupported product or superiority claim and rewrote it for confirmation before publishing.');
      rawLine = neutralized.text;
      line = rawLine.trim();
    }

    const budgetMatch = line.match(CURRENCY_AMOUNT);
    if (budgetMatch) {
      const money = budgetMatch[0].match(MONEY_NUMBER)?.[1] || budgetMatch[0].match(/\b\d[\d,.]*\b/)?.[0] || '';
      const sameAmountWasSupplied = Boolean(money && source.includes(money));
      const hypothetical = explicitHypotheticalBudget && /\b(?:hypothetical|illustrative|example only)\b/i.test(line);
      if (!sameAmountWasSupplied && !hypothetical) {
        qualityFinding(findings, 'unsupported_budget', line, 'Removed an AI-generated budget or price that was not supplied for this task.');
        continue;
      }
      if (hypothetical) {
        safeLines.push(`${rawLine} (Hypothetical scenario only. It is not a client budget or approved allocation.)`);
        continue;
      }
      if (sameAmountWasSupplied) {
        safeLines.push(`${rawLine} (User-supplied figure. Approval status was not independently verified.)`);
        continue;
      }
    }

    if (URL.test(line)) {
      const url = line.match(URL)?.[0] || '';
      if (!url || !source.includes(url)) {
        qualityFinding(findings, 'unsupported_source', line, 'Removed an unprovided URL or source. Research and external URLs were not verified.');
        continue;
      }
      safeLines.push(`${rawLine} (URL supplied for this task. It was not independently accessed or verified.)`);
      continue;
    }

    const sourceWords = /\b(?:according to|source:|research by|study by|report by|cited in)\b/i.test(line);
    if (sourceWords) {
      qualityFinding(findings, 'unsupported_source', line, 'Removed a research attribution that was not verified by this task runner.');
      continue;
    }
    if (STATISTIC.test(line)) {
      const numbers = line.match(/\d+(?:[,.]\d+)?/g) || [];
      const allNumbersSupplied = numbers.length && numbers.every(number => source.includes(number));
      if (!allNumbersSupplied) {
        qualityFinding(findings, 'unsupported_statistic', line, 'Removed an unsupported statistic or quantitative market claim.');
        continue;
      }
      if (allNumbersSupplied) {
        safeLines.push(`${rawLine} (Quantitative detail supplied for this task. Not independently verified.)`);
        continue;
      }
    }
    if (UNSUPPORTED_RESEARCH_CLAIM.test(line)) {
      qualityFinding(findings, 'unsupported_research_claim', line, 'Removed an unsupported research or market finding. No external research was performed.');
      continue;
    }
    if (COMPETITOR_FINDING.test(line) && !/\b(?:competitors?|rivals?)\b.{0,50}\b(?:unknown|not provided|not researched|not verified)\b/i.test(line)) {
      qualityFinding(findings, 'unsupported_competitor_finding', line, 'Removed an unsupported competitor finding. No competitor research was performed.');
      continue;
    }
    if (CUSTOMER_FEEDBACK.test(line)) {
      qualityFinding(findings, 'unsupported_customer_feedback', line, 'Removed unsupported customer feedback or review claims.');
      continue;
    }
    if (PERFORMANCE_CLAIM.test(line) && !/\b(?:could|would|should|aims? to|goal is to|recommend|plan to|may)\b/i.test(line)) {
      qualityFinding(findings, 'unsupported_campaign_performance', line, 'Removed an unsupported campaign performance or outcome claim.');
      continue;
    }
    if (COMPLETED_ACTION.test(line) && !EXTERNAL_NEGATION.test(line)) {
      qualityFinding(findings, 'unsupported_external_action', line, 'Removed a claim that an external action was completed. This task runner does not perform that action.');
      continue;
    }
    if (PRODUCT_CLAIM.test(line) && !evidenceForProductClaim(task, line)) {
      qualityFinding(findings, 'unsupported_product_claim', line, 'Removed an unsupported product or superiority claim. Client confirmation or evidence is required.');
      continue;
    }
    if (PRODUCT_CLAIM.test(line) && evidenceForProductClaim(task, line)) {
      safeLines.push(`${rawLine} (Based on client-supplied supporting details. Not independently verified.)`);
      continue;
    }
    safeLines.push(rawLine);
  }

  if (!safeLines.some(heading)) safeLines.unshift('## Work product');
  let cleanedLines = sanitizeUnprovidedCyclingProducts(safeLines, task, findings);
  cleanedLines = sanitizeUnverifiedSocialSpecifics(cleanedLines, task, findings);
  cleanedLines = sanitizeUnsupportedSocialBusinessClaims(cleanedLines, task, findings);

  const verifiedPatterns = [/^verified facts$/i, /^verified information$/i];
  const verifiedBody = ['No independent research or external sources were available to verify facts for this task. Client-supplied information is listed separately.'];
  const verifiedIndex = safeLines.findIndex(line => heading(line) && verifiedPatterns.some(pattern => pattern.test(headingName(line))));
  if (verifiedIndex >= 0) {
    let end = verifiedIndex + 1;
    while (end < safeLines.length && !heading(safeLines[end])) end += 1;
    const replaced = safeLines.slice(verifiedIndex + 1, end).filter(line => line.trim());
    for (const line of replaced) qualityFinding(findings, 'unsupported_verified_claim', line, 'Removed a statement labeled verified because no supporting independent evidence was available.');
    safeLines.splice(verifiedIndex, end - verifiedIndex, '## Verified facts', ...verifiedBody);
  } else {
    safeLines.unshift('## Verified facts', ...verifiedBody);
  }

  const informationPatterns = [/^information supplied(?: by (?:the )?client)?$/i, /^client supplied information$/i];
  const generatedSectionPatterns = [...informationPatterns, /^quality review findings$/i];
  let outputLines = [];
  for (let index = 0; index < cleanedLines.length; index += 1) {
    if (heading(cleanedLines[index]) && generatedSectionPatterns.some(pattern => pattern.test(headingName(cleanedLines[index])))) {
      while (index + 1 < cleanedLines.length && !heading(cleanedLines[index + 1])) index += 1;
      continue;
    }
    outputLines.push(cleanedLines[index]);
  }
  outputLines = replaceSection(outputLines, informationPatterns, 'Information supplied by the client', canonicalInformation(task));

  const hasItemsToConfirm = outputLines.some(line => heading(line) && /^items to confirm$/i.test(headingName(line)));
  const assumptionPatterns = [/^(?:planning )?assumptions?(?: to review| to confirm)?$/i, /^items to confirm$/i];
  const assumptionTitle = hasItemsToConfirm ? 'Items to confirm' : 'Assumptions';
  outputLines = consolidateSections(outputLines, assumptionPatterns, assumptionTitle, [
    '- No additional working assumptions were identified. Confirm any product details, audience choices, links, timing, and creative assets before publishing.'
  ]);
  outputLines = normalizeWorkingAssumptions(outputLines, task);
  if (Array.isArray(task.assumptions) && task.assumptions.length) {
    // Task assumptions are working assumptions unless explicit approval metadata exists.
    const assumptionIndex = outputLines.findIndex(line => heading(line) && /^(?:assumptions|items to confirm)$/i.test(headingName(line)));
    if (assumptionIndex >= 0) {
      let insertAt = assumptionIndex + 1;
      while (insertAt < outputLines.length && !heading(outputLines[insertAt])) insertAt += 1;
      const existing = new Set(outputLines.slice(assumptionIndex + 1, insertAt).map(line => line.toLowerCase().trim()));
      const additions = task.assumptions.map(item => `- ${item}`).filter(item => !existing.has(item.toLowerCase()));
      outputLines.splice(insertAt, 0, ...additions);
    }
  }

  const recommendationPatterns = [/^recommendations?(?: for .*?)?$/i, /^overall content structure$/i];
  outputLines = consolidateSections(outputLines, recommendationPatterns, 'Recommendations', []);

  const unknownPatterns = [/^unknown(?: information|s)?$/i, /^unknown or unverified information$/i, /^unverified information$/i, /^missing client information(?: and verification limits)?$/i, /^before you publish$/i, /^before you use this$/i];
  const missing = missingClientInformation(task);
  const unknownBody = [
    ...(missing.length ? ['Confirm these details if they affect the final work:', ...missing.map(item => `- Client context does not include ${item === 'Target audience' ? 'Target customers' : item}; confirm whether the task description supplies it.`)] : []),
    '- Research and external facts have not been independently verified by this task runner.',
    '- Product features and performance claims should be checked against product documentation.',
    '- Confirm landing-page links and the availability of the proposed creative assets before publishing.'
  ];
  outputLines = consolidateSections(outputLines, unknownPatterns, 'Unknown information', unknownBody);

  const recommendationHeading = outputLines.findIndex(line => heading(line) && recommendationPatterns.some(pattern => pattern.test(headingName(line))));
  if (recommendationHeading >= 0) {
    let end = recommendationHeading + 1;
    while (end < outputLines.length && !heading(outputLines[end])) end += 1;
    for (const line of outputLines.slice(recommendationHeading + 1, end)) {
      const item = line.trim().replace(/^[-*+]\s+|^\d+[.)]\s+/, '');
      if (!item || item.startsWith('|') || /^[-|:\s]+$/.test(item) || /^(?:no (?:additional )?recommendations?|not applicable)\b/i.test(item)) continue;
      if (!/\b(?:because|since|so that|given|based on|therefore|which helps|which supports|this helps|this supports|to (?:improve|reduce|support|test|reach|align|avoid|increase|protect))\b/i.test(item)) {
        qualityFinding(findings, 'recommendation_without_rationale', item, 'Add a clear rationale linking this recommendation to the supplied objective or context.');
      }
    }
  }

  const findingCounts = new Map();
  for (const item of findings) {
    if (item.type === 'recommendation_without_rationale') continue;
    findingCounts.set(item.action, (findingCounts.get(item.action) || 0) + 1);
  }
  const recommendationReviewNotes = findings
    .filter(item => item.type === 'recommendation_without_rationale')
    .map(item => `- ${item.action} Recommendation: ${item.text}`);

  if (recommendationReviewNotes.length) {
    outputLines = [...outputLines, '', '## Quality review findings', ...recommendationReviewNotes];
  }

  outputLines = [...outputLines, '', '## Publishing checks', ...(findingCounts.size
    ? [...findingCounts.entries()].map(([action, count]) => `- ${action}${count > 1 ? ` (${count} instances)` : ''}`)
    : ['- Automated checks did not flag additional issues. They are text-based checks, not independent research or a guarantee that every factual claim is correct. Confirm product details before publishing.'])];
  outputLines = reorderClientReport(outputLines, task);
  outputLines = deduplicateReportSections(outputLines);
  outputLines = ensureSocialVisualConcepts(outputLines, task);
  return { output: outputLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(), findings };
}


const SOCIAL_PLATFORMS = ['Instagram', 'Facebook', 'TikTok'];
const POST_HEADING = /^(?:#{1,6}\s*)?(?:\*\*)?(post|day)\s*(\d+)(?:\s*(?:[—–:-]\s*)(instagram|facebook|tiktok))?\b(?:\*\*)?\s*$/i;
const PLATFORM_FIELD = /^\s*(?:[-*+]\s*)?(?:\*\*)?platform(?:\*\*)?\s*:\s*(?:\*\*)?\s*(instagram|facebook|tiktok)\b/i;
const POST_FIELDS = [
  ['topic', /^\s*(?:[-*+]\s*)?(?:\*\*)?topic(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i],
  ['format', /^\s*(?:[-*+]\s*)?(?:\*\*)?(?:content\s+)?format(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i],
  ['visual concept', /^\s*(?:[-*+]\s*)?(?:\*\*)?(?:visual(?:\s*\/\s*video)?(?:\s+concept)?|video concept|creative direction)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i],
  ['caption', /^\s*(?:[-*+]\s*)?(?:\*\*)?caption(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i],
  ['hashtags', /^\s*(?:[-*+]\s*)?(?:\*\*)?hashtags?(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i],
  ['CTA', /^\s*(?:[-*+]\s*)?(?:\*\*)?(?:CTA|call\s+to\s+action)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i],
  ['purpose', /^\s*(?:[-*+]\s*)?(?:\*\*)?purpose(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$/i]
];

function parseSocialPostHeading(lines, index) {
  const match = String(lines[index] || '').trim().match(POST_HEADING);
  if (!match) return null;
  let platform = match[3] || '';
  if (!platform) {
    for (let cursor = index + 1; cursor < Math.min(lines.length, index + 12); cursor += 1) {
      const candidate = String(lines[cursor] || '').trim();
      if (POST_HEADING.test(candidate) || /^##\s+/.test(candidate)) break;
      const field = candidate.match(PLATFORM_FIELD);
      if (field) { platform = field[1]; break; }
    }
  }
  return { index, kind: match[1].toLowerCase(), number: Number(match[2]), day: Number(match[2]), platform: platform || '' };
}

function collectSocialPostStarts(lines) {
  const starts = [];
  for (let index = 0; index < lines.length; index += 1) {
    const parsed = parseSocialPostHeading(lines, index);
    if (parsed) starts.push(parsed);
  }
  return starts;
}

function requiredPostFields(task = {}) {
  const request = socialTaskText(task).toLowerCase();
  const required = ['format', 'visual concept', 'caption', 'hashtags', 'CTA'];
  if (/\btopic\b/.test(request)) required.unshift('topic');
  else required.push('purpose');
  return required;
}

function socialTaskText(task = {}) {
  return `${task.description || ''} ${task.desiredOutcome || ''}`;
}

function requestedSocialPlatforms(task = {}) {
  const request = socialTaskText(task);
  return SOCIAL_PLATFORMS.filter(platform => new RegExp(`\\b${platform}\\b`, 'i').test(request));
}

function isSocialCalendarTask(task = {}) {
  const request = socialTaskText(task);
  return /social\s+media|social\s+content|content\s+calendar/i.test(request) && requestedSocialPlatforms(task).length >= 1;
}

function requiredSocialDays(task = {}) {
  const request = socialTaskText(task);
  const match = request.match(/\b(\d{1,2})\s*[- ]?day\b/i);
  return Math.max(1, Math.min(14, Number(match?.[1] || 3)));
}

function requiredSocialPostCount(task = {}) {
  const request = socialTaskText(task);
  const match = request.match(/\b(\d{1,2})\s*[- ]?posts?\b/i);
  return match ? Math.max(1, Math.min(100, Number(match[1]))) : null;
}

function fieldHasContent(lines, index, inlineValue) {
  const isPlaceholder = value => !value || /^(?:[-–—]+|n\/?a|none|not provided|missing|to be added|tbd|placeholder)$/i.test(value.trim());
  if (!isPlaceholder(inlineValue)) return true;
  for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
    const line = lines[cursor].trim();
    if (!line) continue;
    if (parseSocialPostHeading(lines, cursor) || PLATFORM_FIELD.test(line) || POST_FIELDS.some(([, pattern]) => pattern.test(line))) return false;
    if (/^(?:#{1,6}\s|\*\*day\s*\d)/i.test(line)) return false;
    if (!isPlaceholder(line.replace(/^[-*+]\s*/, ''))) return true;
  }
  return false;
}

/** Validate requested post blocks. Supports both "Day 1 — Instagram" and "Post 1" + "Platform: Instagram". */
export function validateSocialCalendarCompleteness(output, task = {}) {
  if (!isSocialCalendarTask(task)) return { applicable: false, complete: true, expectedPosts: 0, foundPosts: 0, missing: [] };
  const platforms = requestedSocialPlatforms(task);
  const daysMatch = socialTaskText(task).match(/\b(\d{1,2})\s*[- ]?day\b/i);
  const requestedCount = requiredSocialPostCount(task);
  const useDayGrid = Boolean(daysMatch);
  const days = requiredSocialDays(task);
  const lines = String(output || '').split(/\r?\n/);
  const starts = collectSocialPostStarts(lines);
  const missing = [];
  const seen = new Set();
  const requiredFields = requiredPostFields(task);
  for (let position = 0; position < starts.length; position += 1) {
    const item = starts[position];
    if (!item.platform || !platforms.some(platform => platform.toLowerCase() === item.platform.toLowerCase())) {
      missing.push(`Post ${item.number}: missing or unrequested platform.`);
    }
    const key = `${item.kind}:${item.number}:${String(item.platform).toLowerCase()}`;
    if (seen.has(key)) missing.push(`Post ${item.number}: duplicate post.`);
    seen.add(key);
    const end = starts[position + 1]?.index ?? lines.length;
    const block = lines.slice(item.index + 1, end);
    const platformFound = Boolean(item.platform) || block.some(line => PLATFORM_FIELD.test(line));
    if (!platformFound) missing.push(`Post ${item.number}: missing Platform.`);
    for (const name of requiredFields) {
      const field = POST_FIELDS.find(([fieldName]) => fieldName === name);
      if (!field) continue;
      const [, pattern] = field;
      let found = false;
      for (let offset = 0; offset < block.length; offset += 1) {
        const match = block[offset].match(pattern);
        if (match && fieldHasContent(block, offset, match[1])) { found = true; break; }
      }
      if (!found) missing.push(item.kind === 'day' ? `Day ${item.number} — ${item.platform || 'platform unknown'}: missing ${name}` : `Post ${item.number} — ${item.platform || 'platform unknown'}: missing ${name}.`);
    }
  }
  let expectedPosts;
  if (useDayGrid && requestedCount === null) {
    expectedPosts = days * platforms.length;
    for (let day = 1; day <= days; day += 1) {
      for (const platform of platforms) {
        if (!starts.some(item => item.kind === 'day' && item.number === day && item.platform.toLowerCase() === platform.toLowerCase())) {
          missing.push(`Day ${day} — ${platform}: post missing.`);
        }
      }
    }
  } else {
    expectedPosts = requestedCount ?? starts.length;
    if (starts.length !== expectedPosts) missing.push(`Expected exactly ${expectedPosts} posts; found ${starts.length}.`);
    for (const platform of platforms) {
      if (!starts.some(item => item.platform.toLowerCase() === platform.toLowerCase())) missing.push(`${platform}: no post supplied.`);
    }
  }
  return { applicable: true, complete: missing.length === 0 && starts.length === expectedPosts, expectedPosts, foundPosts: starts.length, missing };
}

/** Extract only post blocks, including numbered posts whose platform is a separate field. */
export function extractSocialCalendarPosts(output, task = {}) {
  if (!isSocialCalendarTask(task)) return '';
  const lines = String(output || '').split(/\r?\n/);
  const starts = collectSocialPostStarts(lines);
  const expectedCount = requiredSocialPostCount(task);
  const blocks = [];
  for (let position = 0; position < starts.length; position += 1) {
    let end = starts[position + 1]?.index ?? lines.length;
    for (let cursor = starts[position].index + 1; cursor < end; cursor += 1) {
      if (/^#{1,6}\s+/.test(lines[cursor].trim())) { end = cursor; break; }
    }
    const block = lines.slice(starts[position].index, end).join('\n').trim();
    if (block) blocks.push(block);
  }
  if (expectedCount !== null && blocks.length !== expectedCount) return '';
  const extracted = blocks.join('\n\n');
  return validateSocialCalendarCompleteness(extracted, task).complete ? extracted : '';
}

function assertion(sentence) {
  const match = sentence.trim().match(/^(?:[-*+]\s*)?(.{2,60}?)\s+(is|are|has|have|will be|costs|launches on|starts on)\s+(not\s+)?(.{2,100}?)[.!?]?$/i);
  if (!match) return null;
  const subject = match[1].replace(/\*|`/g, '').trim().toLowerCase();
  if (/^(?:it|this|that|there|we|they|i|our team|the recommendation|the strategy)$/.test(subject)) return null;
  const predicate = `${match[2].toLowerCase()} ${match[4].trim().toLowerCase().replace(/[.!?]+$/, '')}`;
  return { subject, negative: Boolean(match[3]), predicate, sentence: sentence.trim() };
}

export function findSpecialistContradictions(specialistResults = []) {
  const assertions = specialistResults.flatMap(result =>
    String(result.output || '').split(/[\n.!?]+/).map(assertion).filter(Boolean).map(item => ({
      ...item,
      employeeName: result.employeeName || result.employeeSlug || 'Specialist'
    }))
  );
  const contradictions = [];
  for (let left = 0; left < assertions.length; left += 1) {
    for (let right = left + 1; right < assertions.length; right += 1) {
      const a = assertions[left];
      const b = assertions[right];
      if (a.employeeName === b.employeeName || a.subject !== b.subject) continue;
      if (a.negative !== b.negative || a.predicate !== b.predicate) {
        contradictions.push({
          type: 'potential_specialist_contradiction',
          text: `${a.employeeName}: “${a.sentence}” | ${b.employeeName}: “${b.sentence}”`,
          action: 'Flagged differing statements for Project Manager reconciliation. No independent fact check was performed.'
        });
      }
    }
  }
  return contradictions;
}
