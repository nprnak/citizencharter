import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const INITIAL_ADMIN_EMAIL = 'pranayanakarmi@gmail.com';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null
): Promise<DbUser> {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing[0]) {
      const shouldPromoteOwner =
        normalizedEmail === INITIAL_ADMIN_EMAIL && existing[0].role !== 'admin';
      const updated = await db
        .update(users)
        .set({
          email: normalizedEmail || existing[0].email,
          displayName: displayName ?? existing[0].displayName,
          role: shouldPromoteOwner ? 'admin' : existing[0].role,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const adminCountRows = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAnyAdmin = Number(adminCountRows[0]?.value ?? 0) > 0;

    const assignedRole =
      normalizedEmail === INITIAL_ADMIN_EMAIL || !hasAnyAdmin ? 'admin' : 'citizen';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: displayName ?? null,
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          displayName: displayName ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAllUsers(): Promise<DbUser[]> {
  try {
    return await db.select().from(users).orderBy(users.id);
  } catch (error) {
    console.error('Failed to list users:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserRoleById(
  userId: number,
  role: 'admin' | 'citizen'
): Promise<DbUser | null> {
  try {
    const updated = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Failed to update user role:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
