import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type CreatePatientInput, type Patient } from '../schema';

export const createPatient = async (input: CreatePatientInput): Promise<Patient> => {
  try {
    // Insert patient record
    const result = await db.insert(patientsTable)
      .values({
        user_id: input.user_id,
        date_of_birth: input.date_of_birth,
        emergency_contact_name: input.emergency_contact_name || null,
        emergency_contact_phone: input.emergency_contact_phone || null,
        medical_history: input.medical_history || null
      })
      .returning()
      .execute();

    const patient = result[0];
    return patient;
  } catch (error) {
    console.error('Patient creation failed:', error);
    throw error;
  }
};