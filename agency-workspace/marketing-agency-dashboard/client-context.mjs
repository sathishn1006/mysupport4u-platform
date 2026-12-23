import { randomUUID } from 'node:crypto';

export const DEMO_CLIENT_PROFILE = Object.freeze({
  id: 'demo-sample-business',
  name: 'Sample Business',
  industry: 'Restaurant and food service',
  businessDescription: 'Sample client described in the existing project materials as a small restaurant.',
  productOrService: '',
  targetCustomers: '',
  marketLocation: '',
  website: '',
  marketingObjective: '',
  budget: '',
  claimEvidence: '',
  constraints: 'Demonstration context only. No publishing, customer contact or advertising spend is authorized.',
  preferences: '',
  source: 'demonstration',
  evidenceNote: 'This is a generic demonstration profile. Details have not been independently verified.'
});

const FIELD_LIMITS = Object.freeze({
  name: 140,
  industry: 160,
  businessDescription: 1200,
  productOrService: 1200,
  targetCustomers: 1000,
  marketLocation: 400,
  website: 500,
  marketingObjective: 800,
  budget: 240,
  claimEvidence: 2000,
  constraints: 1200,
  preferences: 1200
});

export function normalizeClientContext(input = {}) {
  const context = {};
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    const value = input[field] ?? '';
    if (typeof value !== 'string') throw new Error(`Client profile field ${field} must be text.`);
    if (value.length > limit) throw new Error(`Client profile field ${field} exceeds its ${limit} character limit.`);
    context[field] = value;
  }
  return context;
}

export function createClientProfile(input = {}) {
  const context = normalizeClientContext(input);
  if (!context.name.trim()) throw new Error('Enter a client or business name to save this profile.');
  return {
    id: randomUUID(),
    ...context,
    source: 'user-provided',
    evidenceNote: 'Profile information was provided by the user and has not been independently verified.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export function clientProfileForTask(profile) {
  if (!profile) return null;
  return {
    ...profile,
    source: profile.source || 'user-provided',
    evidenceNote: profile.evidenceNote || 'Profile information was provided by the user and has not been independently verified.'
  };
}
