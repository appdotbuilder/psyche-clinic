import { db } from '../db';
import { appointmentsTable, therapistsTable, therapyTypesTable, patientsTable, usersTable } from '../db/schema';
import { type GetAppointmentsByPatientInput, type Appointment } from '../schema';
import { eq } from 'drizzle-orm';

export const getAppointmentsByPatient = async (input: GetAppointmentsByPatientInput): Promise<Appointment[]> => {
  try {
    // Fetch all appointments for the specified patient
    // Join with related tables to ensure data completeness validation
    const results = await db.select({
      appointment: appointmentsTable,
      therapist: therapistsTable,
      therapy_type: therapyTypesTable
    })
    .from(appointmentsTable)
    .innerJoin(therapistsTable, eq(appointmentsTable.therapist_id, therapistsTable.id))
    .innerJoin(therapyTypesTable, eq(appointmentsTable.therapy_type_id, therapyTypesTable.id))
    .where(eq(appointmentsTable.patient_id, input.patient_id))
    .execute();

    // Map results back to Appointment schema format
    return results.map(result => ({
      id: result.appointment.id,
      patient_id: result.appointment.patient_id,
      therapist_id: result.appointment.therapist_id,
      therapy_type_id: result.appointment.therapy_type_id,
      scheduled_date: result.appointment.scheduled_date,
      scheduled_time: result.appointment.scheduled_time,
      status: result.appointment.status,
      notes: result.appointment.notes,
      created_at: result.appointment.created_at,
      updated_at: result.appointment.updated_at
    }));
  } catch (error) {
    console.error('Failed to get appointments by patient:', error);
    throw error;
  }
};