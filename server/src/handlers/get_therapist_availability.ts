import { db } from '../db';
import { therapistAvailabilityTable, therapistsTable } from '../db/schema';
import { type GetUserByIdInput, type TherapistAvailability } from '../schema';
import { eq, and, asc } from 'drizzle-orm';

export async function getTherapistAvailability(input: GetUserByIdInput): Promise<TherapistAvailability[]> {
  try {
    // Get therapist availability for the given user_id
    // First find the therapist record by user_id, then get their availability
    const results = await db.select({
      id: therapistAvailabilityTable.id,
      therapist_id: therapistAvailabilityTable.therapist_id,
      day_of_week: therapistAvailabilityTable.day_of_week,
      start_time: therapistAvailabilityTable.start_time,
      end_time: therapistAvailabilityTable.end_time,
      created_at: therapistAvailabilityTable.created_at,
      updated_at: therapistAvailabilityTable.updated_at
    })
      .from(therapistAvailabilityTable)
      .innerJoin(therapistsTable, eq(therapistAvailabilityTable.therapist_id, therapistsTable.id))
      .where(eq(therapistsTable.user_id, input.id))
      .orderBy(asc(therapistAvailabilityTable.day_of_week), asc(therapistAvailabilityTable.start_time))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get therapist availability:', error);
    throw error;
  }
}