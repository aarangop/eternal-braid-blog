import { db, users } from './index';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me-in-production';
const SALT_ROUNDS = 10;

async function seed() {
  console.log('Starting database seed...');

  // Check if admin user already exists
  const existingUsers = await db.select().from(users).where(eq(users.username, ADMIN_USERNAME));

  if (existingUsers.length > 0) {
    console.log(`Admin user '${ADMIN_USERNAME}' already exists. Skipping seed.`);
    return;
  }

  // Hash password
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);

  // Create admin user
  const [adminUser] = await db
    .insert(users)
    .values({
      username: ADMIN_USERNAME,
      passwordHash
    })
    .returning();

  console.log(`Created admin user: ${adminUser.username} (id: ${adminUser.id})`);
  console.log(`Password: ${ADMIN_PASSWORD}`);
  console.log('Seed complete!');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
