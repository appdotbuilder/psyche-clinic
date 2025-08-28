import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable, therapistsTable, therapyTypesTable, appointmentsTable } from '../db/schema';
import { type CreateAppointmentInput } from '../schema';
import { createAppointment } from '../handlers/create_appointment';
import { eq } from 'drizzle-orm';

describe('createAppointment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create prerequisite data
  const setupTestData = async () => {
    // Create users
    const patientUser = await db.insert(usersTable)
      .values({
        email: 'patient@test.com',
        password_hash: 'hashed_password',
        first_name: 'John',
        last_name: 'Doe',
        phone: '555-0123',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const therapistUser = await db.insert(usersTable)
      .values({
        email: 'therapist@test.com',
        password_hash: 'hashed_password',
        first_name: 'Jane',
        last_name: 'Smith',
        phone: '555-0124',
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    // Create patient
    const patient = await db.insert(patientsTable)
      .values({
        user_id: patientUser[0].id,
        date_of_birth: new Date('1990-01-01'),
        emergency_contact_name: 'Emergency Contact',
        emergency_contact_phone: '555-9999',
        medical_history: 'No known allergies'
      })
      .returning()
      .execute();

    // Create therapist
    const therapist = await db.insert(therapistsTable)
      .values({
        user_id: therapistUser[0].id,
        license_number: 'LIC123456',
        specialization: 'Cognitive Behavioral Therapy',
        bio: 'Experienced therapist',
        years_of_experience: 10,
        hourly_rate: '150.00'
      })
      .returning()
      .execute();

    // Create therapy type
    const therapyType = await db.insert(therapyTypesTable)
      .values({
        name: 'Individual Therapy',
        description: 'One-on-one therapy session',
        duration_minutes: 60
      })
      .returning()
      .execute();

    return {
      patient: patient[0],
      therapist: therapist[0],
      therapyType: therapyType[0]
    };
  };

  it('should create an appointment', async () => {
    const { patient, therapist, therapyType } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-01-15'),
      scheduled_time: '10:00',
      notes: 'Initial consultation'
    };

    const result = await createAppointment(testInput);

    // Basic field validation
    expect(result.patient_id).toEqual(patient.id);
    expect(result.therapist_id).toEqual(therapist.id);
    expect(result.therapy_type_id).toEqual(therapyType.id);
    expect(result.scheduled_date).toBeInstanceOf(Date);
    expect(result.scheduled_time).toEqual('10:00');
    expect(result.status).toEqual('SCHEDULED');
    expect(result.notes).toEqual('Initial consultation');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create an appointment without notes', async () => {
    const { patient, therapist, therapyType } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-02-20'),
      scheduled_time: '14:30'
    };

    const result = await createAppointment(testInput);

    expect(result.patient_id).toEqual(patient.id);
    expect(result.therapist_id).toEqual(therapist.id);
    expect(result.therapy_type_id).toEqual(therapyType.id);
    expect(result.scheduled_date).toBeInstanceOf(Date);
    expect(result.scheduled_time).toEqual('14:30');
    expect(result.status).toEqual('SCHEDULED');
    expect(result.notes).toBeNull();
  });

  it('should save appointment to database', async () => {
    const { patient, therapist, therapyType } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-03-10'),
      scheduled_time: '09:00',
      notes: 'Follow-up session'
    };

    const result = await createAppointment(testInput);

    // Query the database to verify the appointment was saved
    const appointments = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, result.id))
      .execute();

    expect(appointments).toHaveLength(1);
    expect(appointments[0].patient_id).toEqual(patient.id);
    expect(appointments[0].therapist_id).toEqual(therapist.id);
    expect(appointments[0].therapy_type_id).toEqual(therapyType.id);
    expect(appointments[0].scheduled_date).toBeInstanceOf(Date);
    expect(appointments[0].scheduled_time).toEqual('09:00');
    expect(appointments[0].status).toEqual('SCHEDULED');
    expect(appointments[0].notes).toEqual('Follow-up session');
  });

  it('should throw error when patient does not exist', async () => {
    const { therapist, therapyType } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: 99999, // Non-existent patient ID
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-01-15'),
      scheduled_time: '10:00'
    };

    await expect(createAppointment(testInput))
      .rejects.toThrow(/patient with id 99999 not found/i);
  });

  it('should throw error when therapist does not exist', async () => {
    const { patient, therapyType } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: patient.id,
      therapist_id: 99999, // Non-existent therapist ID
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-01-15'),
      scheduled_time: '10:00'
    };

    await expect(createAppointment(testInput))
      .rejects.toThrow(/therapist with id 99999 not found/i);
  });

  it('should throw error when therapy type does not exist', async () => {
    const { patient, therapist } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: 99999, // Non-existent therapy type ID
      scheduled_date: new Date('2024-01-15'),
      scheduled_time: '10:00'
    };

    await expect(createAppointment(testInput))
      .rejects.toThrow(/therapy type with id 99999 not found/i);
  });

  it('should handle different date and time formats', async () => {
    const { patient, therapist, therapyType } = await setupTestData();

    const testInput: CreateAppointmentInput = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-12-25'),
      scheduled_time: '16:45',
      notes: 'Holiday session'
    };

    const result = await createAppointment(testInput);

    expect(result.scheduled_date).toBeInstanceOf(Date);
    expect(result.scheduled_date.getFullYear()).toEqual(2024);
    expect(result.scheduled_date.getMonth()).toEqual(11); // December is month 11
    expect(result.scheduled_date.getDate()).toEqual(25);
    expect(result.scheduled_time).toEqual('16:45');
    expect(result.notes).toEqual('Holiday session');
  });
});