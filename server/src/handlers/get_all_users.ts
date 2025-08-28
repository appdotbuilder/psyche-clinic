import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User } from '../schema';

export const getAllUsers = async (): Promise<User[]> => {
  try {
    // Select all users from the database
    const results = await db.select()
      .from(usersTable)
      .execute();

    // Return the results (no numeric conversions needed for users table)
    return results;
  } catch (error) {
    console.error('Failed to fetch all users:', error);
    throw error;
  }
};