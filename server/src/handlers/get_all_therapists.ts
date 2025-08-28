import { db } from '../db';
import { therapistsTable, usersTable } from '../db/schema';
import { type Therapist } from '../schema';
import { eq } from 'drizzle-orm';

export const getAllTherapists = async (): Promise<Therapist[]> => {
  try {
    // Join therapists with users table to get complete therapist profiles
    const results = await db.select()
      .from(therapistsTable)
      .innerJoin(usersTable, eq(therapistsTable.user_id, usersTable.id))
      .execute();

    // Map the joined results to the Therapist schema
    return results.map(result => ({
      id: result.therapists.id,
      user_id: result.therapists.user_id,
      license_number: result.therapists.license_number,
      specialization: result.therapists.specialization,
      bio: result.therapists.bio,
      years_of_experience: result.therapists.years_of_experience,
      hourly_rate: parseFloat(result.therapists.hourly_rate), // Convert numeric to number
      created_at: result.therapists.created_at,
      updated_at: result.therapists.updated_at
    }));
  } catch (error) {
    console.error('Failed to fetch therapists:', error);
    throw error;
  }
};