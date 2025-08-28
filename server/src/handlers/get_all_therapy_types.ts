import { db } from '../db';
import { therapyTypesTable } from '../db/schema';
import { type TherapyType } from '../schema';

export const getAllTherapyTypes = async (): Promise<TherapyType[]> => {
  try {
    // Fetch all therapy types from the database
    const result = await db.select()
      .from(therapyTypesTable)
      .execute();

    // Return the results as-is since no numeric conversions are needed
    return result;
  } catch (error) {
    console.error('Failed to fetch therapy types:', error);
    throw error;
  }
};