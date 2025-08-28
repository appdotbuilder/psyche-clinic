import { db } from '../db';
import { therapistsTable } from '../db/schema';
import { type UpdateTherapistInput, type Therapist } from '../schema';
import { eq } from 'drizzle-orm';

export const updateTherapist = async (input: UpdateTherapistInput): Promise<Therapist> => {
  try {
    // Build the update data object with only provided fields
    const updateData: Record<string, any> = {};
    
    if (input.license_number !== undefined) {
      updateData['license_number'] = input.license_number;
    }
    
    if (input.specialization !== undefined) {
      updateData['specialization'] = input.specialization;
    }
    
    if (input.bio !== undefined) {
      updateData['bio'] = input.bio;
    }
    
    if (input.years_of_experience !== undefined) {
      updateData['years_of_experience'] = input.years_of_experience;
    }
    
    if (input.hourly_rate !== undefined) {
      updateData['hourly_rate'] = input.hourly_rate.toString(); // Convert number to string for numeric column
    }
    
    // Always update the updated_at timestamp
    updateData['updated_at'] = new Date();

    // Update the therapist record
    const result = await db.update(therapistsTable)
      .set(updateData)
      .where(eq(therapistsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Therapist with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const therapist = result[0];
    return {
      ...therapist,
      hourly_rate: parseFloat(therapist.hourly_rate) // Convert string back to number
    };
  } catch (error) {
    console.error('Therapist update failed:', error);
    throw error;
  }
};