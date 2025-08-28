import { db } from '../db';
import { appointmentsTable } from '../db/schema';
import { type UpdateAppointmentInput, type Appointment } from '../schema';
import { eq } from 'drizzle-orm';

export const updateAppointment = async (input: UpdateAppointmentInput): Promise<Appointment> => {
  try {
    // Build the update data object, only including provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.scheduled_date !== undefined) {
      updateData.scheduled_date = input.scheduled_date;
    }

    if (input.scheduled_time !== undefined) {
      updateData.scheduled_time = input.scheduled_time;
    }

    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    if (input.notes !== undefined) {
      updateData.notes = input.notes;
    }

    // Update the appointment
    const result = await db.update(appointmentsTable)
      .set(updateData)
      .where(eq(appointmentsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Appointment with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Appointment update failed:', error);
    throw error;
  }
};