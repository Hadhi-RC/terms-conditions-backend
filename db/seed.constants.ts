export const SEED_BCRYPT_ROUNDS = 12;

export const SEED_SAMPLE_ENVIRONMENTS = new Set(['local', 'development', 'uat']);

export const DEFAULT_SUPER_ADMIN = {
  name: 'Platform Super Admin',
  email: 'superadmin@provenance.local',
  devPassword: 'ChangeMe123!SuperAdmin',
  role: 'Super Admin',
  status: 'ACTIVE',
  mustChangePassword: true,
} as const;

export const SAMPLE_TENANT = {
  id: '01JPROVDEFAULTORG000000001',
  accountId: 'prov-default-org',
  name: 'Provenance Demo Organization',
  legalName: 'Provenance Demo Organization LLC',
  type: 'Brand',
  description: 'Sample organization seeded for DEV/UAT environments.',
  isActive: true,
} as const;

export const SAMPLE_AGREEMENTS = [
  {
    agreementKey: 'EULA-001',
    slug: 'consumer-terms',
    title: 'Consumer Terms of Use',
    description: 'Standard end-user license agreement for consumers.',
    category: 'EULA / Terms of Use',
    audience: 'Consumers',
    acceptanceType: 'contractual',
    orgLevel: false,
    legalEntity: 'Provenance Demo Organization LLC',
    versionLabel: '1.0',
    status: 'PUBLISHED',
    content:
      '<h1>Consumer Terms of Use</h1><p>By using this application, you agree to these Consumer Terms of Use.</p>',
    acceptanceStatement: 'I have read and agree to the Consumer Terms of Use.',
  },
  {
    agreementKey: 'PP-001',
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    description: 'Standard privacy notice and data processing acknowledgment.',
    category: 'Privacy Policy',
    audience: 'All Users',
    acceptanceType: 'privacy_ack',
    orgLevel: false,
    legalEntity: 'Provenance Demo Organization LLC',
    versionLabel: '1.0',
    status: 'PUBLISHED',
    content:
      '<h1>Privacy Policy</h1><p>This Privacy Policy explains how personal data is collected and processed.</p>',
    acceptanceStatement: 'I acknowledge that I have read the Privacy Policy.',
  },
] as const;
