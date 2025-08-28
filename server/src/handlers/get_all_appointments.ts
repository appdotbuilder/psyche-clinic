import { db } from '../db';
import { appointmentsTable } from '../db/schema';
import { type Appointment } from '../schema';
import { desc } from 'drizzle-orm';

export const getAllAppointments = async (): Promise<Appointment[]> => {
  try {
    // Fetch all appointments ordered by scheduled date (most recent first)
    const results = await db.select()
      .from(appointmentsTable)
      .orderBy(desc(appointmentsTable.scheduled_date))
      .execute();

    // Return appointments with proper date conversions
    return results.map(appointment => ({
      ...appointment,
      scheduled_date: new Date(appointment.scheduled_date),
      created_at: new Date(appointment.created_at),
      updated_at: new Date(appointment.updated_at)
    }));
  } catch (error) {
    console.error('Failed to fetch all appointments:', error);
    throw error;
  }
};