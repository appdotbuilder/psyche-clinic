import { db } from '../db';
import { usersTable } from '../db/schema';
import { type GetUserByIdInput, type User } from '../schema';
import { eq } from 'drizzle-orm';

export async function getUserById(input: GetUserByIdInput): Promise<User | null> {
  try {
    // Query the database for a user with the specified ID
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.id))
      .execute();

    // Return the user if found, null otherwise
    if (users.length === 0) {
      return null;
    }

    return users[0];
  } catch (error) {
    console.error('Failed to fetch user by ID:', error);
    throw error;
  }
}