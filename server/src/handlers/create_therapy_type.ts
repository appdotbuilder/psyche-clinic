import { db } from '../db';
import { therapyTypesTable } from '../db/schema';
import { type CreateTherapyTypeInput, type TherapyType } from '../schema';

export const createTherapyType = async (input: CreateTherapyTypeInput): Promise<TherapyType> => {
  try {
    // Insert therapy type record
    const result = await db.insert(therapyTypesTable)
      .values({
        name: input.name,
        description: input.description || null,
        duration_minutes: input.duration_minutes
      })
      .returning()
      .execute();

    // Return the created therapy type
    const therapyType = result[0];
    return therapyType;
  } catch (error) {
    console.error('Therapy type creation failed:', error);
    throw error;
  }
};