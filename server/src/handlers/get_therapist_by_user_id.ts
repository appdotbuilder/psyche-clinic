import { db } from '../db';
import { therapistsTable } from '../db/schema';
import { type GetUserByIdInput, type Therapist } from '../schema';
import { eq } from 'drizzle-orm';

export async function getTherapistByUserId(input: GetUserByIdInput): Promise<Therapist | null> {
  try {
    const results = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.user_id, input.id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const therapist = results[0];
    
    // Convert numeric fields back to numbers before returning
    return {
      ...therapist,
      hourly_rate: parseFloat(therapist.hourly_rate) // Convert string back to number
    };
  } catch (error) {
    console.error('Failed to fetch therapist by user ID:', error);
    throw error;
  }
}