import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type UpdatePatientInput, type Patient } from '../schema';
import { eq } from 'drizzle-orm';

export const updatePatient = async (input: UpdatePatientInput): Promise<Patient> => {
  try {
    // Build update object with only provided fields
    const updateData: Partial<{
      date_of_birth: Date;
      emergency_contact_name: string | null;
      emergency_contact_phone: string | null;
      medical_history: string | null;
      updated_at: Date;
    }> = {
      updated_at: new Date()
    };

    if (input.date_of_birth !== undefined) {
      updateData.date_of_birth = input.date_of_birth;
    }

    if (input.emergency_contact_name !== undefined) {
      updateData.emergency_contact_name = input.emergency_contact_name;
    }

    if (input.emergency_contact_phone !== undefined) {
      updateData.emergency_contact_phone = input.emergency_contact_phone;
    }

    if (input.medical_history !== undefined) {
      updateData.medical_history = input.medical_history;
    }

    // Update the patient record
    const result = await db.update(patientsTable)
      .set(updateData)
      .where(eq(patientsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Patient with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Patient update failed:', error);
    throw error;
  }
};