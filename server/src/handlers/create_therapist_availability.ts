import { db } from '../db';
import { therapistAvailabilityTable } from '../db/schema';
import { type CreateTherapistAvailabilityInput, type TherapistAvailability } from '../schema';

export const createTherapistAvailability = async (input: CreateTherapistAvailabilityInput): Promise<TherapistAvailability> => {
  try {
    // Insert therapist availability record
    const result = await db.insert(therapistAvailabilityTable)
      .values({
        therapist_id: input.therapist_id,
        day_of_week: input.day_of_week,
        start_time: input.start_time,
        end_time: input.end_time
      })
      .returning()
      .execute();

    // Return the created availability record
    const availability = result[0];
    return availability;
  } catch (error) {
    console.error('Therapist availability creation failed:', error);
    throw error;
  }
};