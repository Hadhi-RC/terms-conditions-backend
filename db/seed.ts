import { existsSync } from 'node:fs';
import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from '../libs/core/src/db/schema/index.js';
import {
  DEFAULT_SUPER_ADMIN,
  SAMPLE_AGREEMENTS,
  SAMPLE_TENANT,
  SEED_BCRYPT_ROUNDS,
  SEED_SAMPLE_ENVIRONMENTS,
} from './seed.constants.js';

const envCandidates = ['.env', '.env.development', '.env.local'];
for (const file of envCandidates) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
  }
}

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL must be set');
}

const nodeEnv = (process.env.NODE_ENV ?? 'local').trim().toLowerCase();
const superAdminEmail = (process.env.SEED_SUPER_ADMIN_EMAIL || DEFAULT_SUPER_ADMIN.email)
  .trim()
  .toLowerCase();
const superAdminName = (process.env.SEED_SUPER_ADMIN_NAME || DEFAULT_SUPER_ADMIN.name).trim();
const superAdminPassword =
  process.env.SEED_SUPER_ADMIN_PASSWORD?.trim() ||
  (nodeEnv === 'production' ? '' : DEFAULT_SUPER_ADMIN.devPassword);

if (!superAdminPassword) {
  throw new Error('SEED_SUPER_ADMIN_PASSWORD must be set in production');
}

const pool = new pg.Pool({ connectionString });
const db = drizzle(pool, { schema });

try {
  await db.transaction(async (tx) => {
    const passwordHash = await bcrypt.hash(superAdminPassword, SEED_BCRYPT_ROUNDS);

    await tx
      .insert(schema.adminUsers)
      .values({
        name: superAdminName,
        email: superAdminEmail,
        passwordHash,
        role: DEFAULT_SUPER_ADMIN.role,
        status: DEFAULT_SUPER_ADMIN.status,
        mustChangePassword: DEFAULT_SUPER_ADMIN.mustChangePassword,
      })
      .onConflictDoNothing({ target: schema.adminUsers.email });

    const [superAdmin] = await tx
      .select({ id: schema.adminUsers.id, email: schema.adminUsers.email })
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.email, superAdminEmail))
      .limit(1);

    if (!superAdmin) {
      throw new Error(`Failed to resolve seeded Super Admin: ${superAdminEmail}`);
    }

    console.log(`Super Admin ready: ${superAdmin.email} (id=${superAdmin.id})`);

    if (!SEED_SAMPLE_ENVIRONMENTS.has(nodeEnv)) {
      console.log(`Skipping sample agreements for NODE_ENV="${nodeEnv}".`);
      return;
    }

    await tx
      .insert(schema.tenants)
      .values({ ...SAMPLE_TENANT })
      .onConflictDoNothing({ target: schema.tenants.accountId });

    await tx
      .insert(schema.adminUserTenant)
      .values({
        userId: superAdmin.id,
        tenantId: SAMPLE_TENANT.id,
        isDefault: true,
      })
      .onConflictDoNothing();

    const now = new Date();

    for (const item of SAMPLE_AGREEMENTS) {
      await tx
        .insert(schema.agreement)
        .values({
          tenantId: SAMPLE_TENANT.id,
          agreementKey: item.agreementKey,
          slug: item.slug,
          title: item.title,
          description: item.description,
          category: item.category,
          audience: item.audience,
          acceptanceType: item.acceptanceType,
          orgLevel: item.orgLevel,
          ownerUserId: superAdmin.id,
          legalEntity: item.legalEntity,
        })
        .onConflictDoNothing({ target: schema.agreement.agreementKey });

      const [ag] = await tx
        .select({ id: schema.agreement.id })
        .from(schema.agreement)
        .where(eq(schema.agreement.agreementKey, item.agreementKey))
        .limit(1);

      if (!ag) {
        throw new Error(`Failed to resolve seeded agreement: ${item.agreementKey}`);
      }

      await tx
        .insert(schema.agreementVersion)
        .values({
          agreementId: ag.id,
          versionLabel: item.versionLabel,
          status: item.status,
          content: item.content,
          acceptanceStatement: item.acceptanceStatement,
          createdBy: superAdmin.id,
          approvedBy: superAdmin.id,
          approvedAt: now,
          publishedBy: superAdmin.id,
          publishedAt: now,
        })
        .onConflictDoNothing();
    }

    console.log(
      `Seeded sample tenant (${SAMPLE_TENANT.accountId}) and ${SAMPLE_AGREEMENTS.length} sample agreements for NODE_ENV="${nodeEnv}".`,
    );
  });
} finally {
  await pool.end();
}
