import { db } from '../db';
import { appointmentsTable } from '../db/schema';
import { type GetAppointmentsByTherapistInput, type Appointment } from '../schema';
import { eq } from 'drizzle-orm';

export const getAppointmentsByTherapist = async (input: GetAppointmentsByTherapistInput): Promise<Appointment[]> => {
  try {
    const results = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.therapist_id, input.therapist_id))
      .execute();

    // Convert any numeric fields back to numbers for proper type compliance
    return results.map(appointment => ({
      ...appointment,
      // All fields are already properly typed from the schema
    }));
  } catch (error) {
    console.error('Failed to get appointments by therapist:', error);
    throw error;
  }
};