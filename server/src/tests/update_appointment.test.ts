import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable, therapistsTable, therapyTypesTable, appointmentsTable } from '../db/schema';
import { type UpdateAppointmentInput } from '../schema';
import { updateAppointment } from '../handlers/update_appointment';
import { eq } from 'drizzle-orm';

describe('updateAppointment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let patientId: number;
  let therapistUserId: number;
  let therapistId: number;
  let therapyTypeId: number;
  let appointmentId: number;

  beforeEach(async () => {
    // Create test user for patient
    const userResult = await db.insert(usersTable)
      .values({
        email: 'patient@test.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe',
        role: 'PATIENT'
      })
      .returning()
      .execute();
    testUserId = userResult[0].id;

    // Create patient
    const patientResult = await db.insert(patientsTable)
      .values({
        user_id: testUserId,
        date_of_birth: new Date('1990-01-01'),
        medical_history: 'No known allergies'
      })
      .returning()
      .execute();
    patientId = patientResult[0].id;

    // Create therapist user
    const therapistUserResult = await db.insert(usersTable)
      .values({
        email: 'therapist@test.com',
        password_hash: 'hashedpassword',
        first_name: 'Dr. Jane',
        last_name: 'Smith',
        role: 'THERAPIST'
      })
      .returning()
      .execute();
    therapistUserId = therapistUserResult[0].id;

    // Create therapist
    const therapistResult = await db.insert(therapistsTable)
      .values({
        user_id: therapistUserId,
        license_number: 'LIC123456',
        specialization: 'Cognitive Behavioral Therapy',
        years_of_experience: 5,
        hourly_rate: '150.00'
      })
      .returning()
      .execute();
    therapistId = therapistResult[0].id;

    // Create therapy type
    const therapyTypeResult = await db.insert(therapyTypesTable)
      .values({
        name: 'Individual Therapy',
        description: 'One-on-one therapy session',
        duration_minutes: 60
      })
      .returning()
      .execute();
    therapyTypeId = therapyTypeResult[0].id;

    // Create test appointment
    const appointmentResult = await db.insert(appointmentsTable)
      .values({
        patient_id: patientId,
        therapist_id: therapistId,
        therapy_type_id: therapyTypeId,
        scheduled_date: new Date('2024-06-15'),
        scheduled_time: '10:00',
        status: 'SCHEDULED',
        notes: 'Initial consultation'
      })
      .returning()
      .execute();
    appointmentId = appointmentResult[0].id;
  });

  it('should update appointment status', async () => {
    const input: UpdateAppointmentInput = {
      id: appointmentId,
      status: 'CONFIRMED'
    };

    const result = await updateAppointment(input);

    expect(result.id).toEqual(appointmentId);
    expect(result.status).toEqual('CONFIRMED');
    expect(result.patient_id).toEqual(patientId);
    expect(result.therapist_id).toEqual(therapistId);
    expect(result.therapy_type_id).toEqual(therapyTypeId);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(result.created_at.getTime());
  });

  it('should update scheduled date and time', async () => {
    const newDate = new Date('2024-06-20');
    const newTime = '14:30';

    const input: UpdateAppointmentInput = {
      id: appointmentId,
      scheduled_date: newDate,
      scheduled_time: newTime
    };

    const result = await updateAppointment(input);

    expect(result.id).toEqual(appointmentId);
    expect(result.scheduled_date).toEqual(newDate);
    expect(result.scheduled_time).toEqual(newTime);
    expect(result.status).toEqual('SCHEDULED'); // Should remain unchanged
  });

  it('should update notes', async () => {
    const newNotes = 'Updated appointment notes - patient requested time change';

    const input: UpdateAppointmentInput = {
      id: appointmentId,
      notes: newNotes
    };

    const result = await updateAppointment(input);

    expect(result.id).toEqual(appointmentId);
    expect(result.notes).toEqual(newNotes);
    expect(result.status).toEqual('SCHEDULED'); // Should remain unchanged
  });

  it('should update multiple fields simultaneously', async () => {
    const newDate = new Date('2024-07-01');
    const newTime = '16:00';
    const newStatus = 'COMPLETED';
    const newNotes = 'Session completed successfully';

    const input: UpdateAppointmentInput = {
      id: appointmentId,
      scheduled_date: newDate,
      scheduled_time: newTime,
      status: newStatus,
      notes: newNotes
    };

    const result = await updateAppointment(input);

    expect(result.id).toEqual(appointmentId);
    expect(result.scheduled_date).toEqual(newDate);
    expect(result.scheduled_time).toEqual(newTime);
    expect(result.status).toEqual(newStatus);
    expect(result.notes).toEqual(newNotes);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should set notes to null when explicitly provided', async () => {
    const input: UpdateAppointmentInput = {
      id: appointmentId,
      notes: null
    };

    const result = await updateAppointment(input);

    expect(result.id).toEqual(appointmentId);
    expect(result.notes).toBeNull();
  });

  it('should save updated appointment to database', async () => {
    const input: UpdateAppointmentInput = {
      id: appointmentId,
      status: 'IN_PROGRESS',
      notes: 'Session in progress'
    };

    await updateAppointment(input);

    // Verify the changes are persisted in the database
    const appointments = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, appointmentId))
      .execute();

    expect(appointments).toHaveLength(1);
    expect(appointments[0].status).toEqual('IN_PROGRESS');
    expect(appointments[0].notes).toEqual('Session in progress');
    expect(appointments[0].updated_at).toBeInstanceOf(Date);
  });

  it('should only update provided fields', async () => {
    // First, get the original appointment data
    const originalAppointment = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, appointmentId))
      .execute();

    const input: UpdateAppointmentInput = {
      id: appointmentId,
      status: 'CONFIRMED'
    };

    const result = await updateAppointment(input);

    // Only status should change, other fields should remain the same
    expect(result.status).toEqual('CONFIRMED');
    expect(result.scheduled_date).toEqual(originalAppointment[0].scheduled_date);
    expect(result.scheduled_time).toEqual(originalAppointment[0].scheduled_time);
    expect(result.notes).toEqual(originalAppointment[0].notes);
    expect(result.patient_id).toEqual(originalAppointment[0].patient_id);
    expect(result.therapist_id).toEqual(originalAppointment[0].therapist_id);
  });

  it('should throw error for non-existent appointment', async () => {
    const input: UpdateAppointmentInput = {
      id: 99999,
      status: 'CONFIRMED'
    };

    await expect(updateAppointment(input)).rejects.toThrow(/Appointment with id 99999 not found/i);
  });
});