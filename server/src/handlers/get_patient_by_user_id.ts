import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type GetUserByIdInput, type Patient } from '../schema';
import { eq } from 'drizzle-orm';

export async function getPatientByUserId(input: GetUserByIdInput): Promise<Patient | null> {
  try {
    // Query the patients table by user_id
    const results = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.user_id, input.id))
      .execute();

    // Return null if no patient found
    if (results.length === 0) {
      return null;
    }

    // Return the first (and should be only) patient record
    const patient = results[0];
    return patient;
  } catch (error) {
    console.error('Failed to get patient by user ID:', error);
    throw error;
  }
}