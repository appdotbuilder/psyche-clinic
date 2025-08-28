import { db } from '../db';
import { appointmentsTable, patientsTable, therapistsTable, therapyTypesTable } from '../db/schema';
import { type CreateAppointmentInput, type Appointment } from '../schema';
import { eq } from 'drizzle-orm';

export const createAppointment = async (input: CreateAppointmentInput): Promise<Appointment> => {
  try {
    // Verify that the patient exists
    const patient = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, input.patient_id))
      .execute();

    if (patient.length === 0) {
      throw new Error(`Patient with ID ${input.patient_id} not found`);
    }

    // Verify that the therapist exists
    const therapist = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.id, input.therapist_id))
      .execute();

    if (therapist.length === 0) {
      throw new Error(`Therapist with ID ${input.therapist_id} not found`);
    }

    // Verify that the therapy type exists
    const therapyType = await db.select()
      .from(therapyTypesTable)
      .where(eq(therapyTypesTable.id, input.therapy_type_id))
      .execute();

    if (therapyType.length === 0) {
      throw new Error(`Therapy type with ID ${input.therapy_type_id} not found`);
    }

    // Insert appointment record
    const result = await db.insert(appointmentsTable)
      .values({
        patient_id: input.patient_id,
        therapist_id: input.therapist_id,
        therapy_type_id: input.therapy_type_id,
        scheduled_date: input.scheduled_date,
        scheduled_time: input.scheduled_time,
        status: 'SCHEDULED',
        notes: input.notes || null
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Appointment creation failed:', error);
    throw error;
  }
};