import { db } from '../db';
import { therapistsTable, usersTable } from '../db/schema';
import { type CreateTherapistInput, type Therapist } from '../schema';
import { eq } from 'drizzle-orm';

export const createTherapist = async (input: CreateTherapistInput): Promise<Therapist> => {
  try {
    // Verify user exists and has the correct role
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (user.length === 0) {
      throw new Error(`User with id ${input.user_id} not found`);
    }

    if (user[0].role !== 'THERAPIST') {
      throw new Error(`User must have THERAPIST role to create therapist profile`);
    }

    // Insert therapist record
    const result = await db.insert(therapistsTable)
      .values({
        user_id: input.user_id,
        license_number: input.license_number,
        specialization: input.specialization,
        bio: input.bio ?? null,
        years_of_experience: input.years_of_experience,
        hourly_rate: input.hourly_rate.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const therapist = result[0];
    return {
      ...therapist,
      hourly_rate: parseFloat(therapist.hourly_rate) // Convert string back to number
    };
  } catch (error) {
    console.error('Therapist creation failed:', error);
    throw error;
  }
};