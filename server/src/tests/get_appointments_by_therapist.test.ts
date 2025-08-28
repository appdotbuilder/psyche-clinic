import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable, patientsTable, therapyTypesTable, appointmentsTable } from '../db/schema';
import { type GetAppointmentsByTherapistInput } from '../schema';
import { getAppointmentsByTherapist } from '../handlers/get_appointments_by_therapist';

describe('getAppointmentsByTherapist', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return appointments for a specific therapist', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable).values({
      email: 'therapist@example.com',
      password_hash: 'hashed_password',
      first_name: 'Dr. Sarah',
      last_name: 'Johnson',
      role: 'THERAPIST'
    }).returning().execute();
    const therapistUserId = userResult[0].id;

    const patientUserResult = await db.insert(usersTable).values({
      email: 'patient@example.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Doe',
      role: 'PATIENT'
    }).returning().execute();
    const patientUserId = patientUserResult[0].id;

    const therapistResult = await db.insert(therapistsTable).values({
      user_id: therapistUserId,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      years_of_experience: 5,
      hourly_rate: '120.00'
    }).returning().execute();
    const therapistId = therapistResult[0].id;

    const patientResult = await db.insert(patientsTable).values({
      user_id: patientUserId,
      date_of_birth: new Date('1990-01-01')
    }).returning().execute();
    const patientId = patientResult[0].id;

    const therapyTypeResult = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      duration_minutes: 60
    }).returning().execute();
    const therapyTypeId = therapyTypeResult[0].id;

    // Create test appointments
    const appointment1 = await db.insert(appointmentsTable).values({
      patient_id: patientId,
      therapist_id: therapistId,
      therapy_type_id: therapyTypeId,
      scheduled_date: new Date('2024-01-15'),
      scheduled_time: '10:00',
      status: 'SCHEDULED',
      notes: 'Initial consultation'
    }).returning().execute();

    const appointment2 = await db.insert(appointmentsTable).values({
      patient_id: patientId,
      therapist_id: therapistId,
      therapy_type_id: therapyTypeId,
      scheduled_date: new Date('2024-01-22'),
      scheduled_time: '14:30',
      status: 'CONFIRMED',
      notes: 'Follow-up session'
    }).returning().execute();

    // Test the handler
    const input: GetAppointmentsByTherapistInput = {
      therapist_id: therapistId
    };

    const result = await getAppointmentsByTherapist(input);

    // Verify results
    expect(result).toHaveLength(2);
    
    // Check first appointment
    const foundAppointment1 = result.find(a => a.id === appointment1[0].id);
    expect(foundAppointment1).toBeDefined();
    expect(foundAppointment1!.patient_id).toEqual(patientId);
    expect(foundAppointment1!.therapist_id).toEqual(therapistId);
    expect(foundAppointment1!.therapy_type_id).toEqual(therapyTypeId);
    expect(foundAppointment1!.scheduled_date).toBeInstanceOf(Date);
    expect(foundAppointment1!.scheduled_time).toEqual('10:00');
    expect(foundAppointment1!.status).toEqual('SCHEDULED');
    expect(foundAppointment1!.notes).toEqual('Initial consultation');

    // Check second appointment
    const foundAppointment2 = result.find(a => a.id === appointment2[0].id);
    expect(foundAppointment2).toBeDefined();
    expect(foundAppointment2!.scheduled_time).toEqual('14:30');
    expect(foundAppointment2!.status).toEqual('CONFIRMED');
    expect(foundAppointment2!.notes).toEqual('Follow-up session');
  });

  it('should return empty array when therapist has no appointments', async () => {
    // Create a therapist without appointments
    const userResult = await db.insert(usersTable).values({
      email: 'therapist@example.com',
      password_hash: 'hashed_password',
      first_name: 'Dr. Sarah',
      last_name: 'Johnson',
      role: 'THERAPIST'
    }).returning().execute();
    const therapistUserId = userResult[0].id;

    const therapistResult = await db.insert(therapistsTable).values({
      user_id: therapistUserId,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      years_of_experience: 5,
      hourly_rate: '120.00'
    }).returning().execute();
    const therapistId = therapistResult[0].id;

    const input: GetAppointmentsByTherapistInput = {
      therapist_id: therapistId
    };

    const result = await getAppointmentsByTherapist(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent therapist', async () => {
    const input: GetAppointmentsByTherapistInput = {
      therapist_id: 999999
    };

    const result = await getAppointmentsByTherapist(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should filter appointments correctly by therapist_id', async () => {
    // Create two therapists with different appointments
    const therapist1UserResult = await db.insert(usersTable).values({
      email: 'therapist1@example.com',
      password_hash: 'hashed_password',
      first_name: 'Dr. Sarah',
      last_name: 'Johnson',
      role: 'THERAPIST'
    }).returning().execute();

    const therapist2UserResult = await db.insert(usersTable).values({
      email: 'therapist2@example.com',
      password_hash: 'hashed_password',
      first_name: 'Dr. Michael',
      last_name: 'Smith',
      role: 'THERAPIST'
    }).returning().execute();

    const patientUserResult = await db.insert(usersTable).values({
      email: 'patient@example.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Doe',
      role: 'PATIENT'
    }).returning().execute();

    const therapist1Result = await db.insert(therapistsTable).values({
      user_id: therapist1UserResult[0].id,
      license_number: 'LIC123456',
      specialization: 'CBT',
      years_of_experience: 5,
      hourly_rate: '120.00'
    }).returning().execute();

    const therapist2Result = await db.insert(therapistsTable).values({
      user_id: therapist2UserResult[0].id,
      license_number: 'LIC789012',
      specialization: 'DBT',
      years_of_experience: 8,
      hourly_rate: '140.00'
    }).returning().execute();

    const patientResult = await db.insert(patientsTable).values({
      user_id: patientUserResult[0].id,
      date_of_birth: new Date('1990-01-01')
    }).returning().execute();

    const therapyTypeResult = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      duration_minutes: 60
    }).returning().execute();

    // Create appointments for both therapists
    await db.insert(appointmentsTable).values({
      patient_id: patientResult[0].id,
      therapist_id: therapist1Result[0].id,
      therapy_type_id: therapyTypeResult[0].id,
      scheduled_date: new Date('2024-01-15'),
      scheduled_time: '10:00',
      status: 'SCHEDULED'
    }).execute();

    await db.insert(appointmentsTable).values({
      patient_id: patientResult[0].id,
      therapist_id: therapist2Result[0].id,
      therapy_type_id: therapyTypeResult[0].id,
      scheduled_date: new Date('2024-01-16'),
      scheduled_time: '11:00',
      status: 'SCHEDULED'
    }).execute();

    await db.insert(appointmentsTable).values({
      patient_id: patientResult[0].id,
      therapist_id: therapist1Result[0].id,
      therapy_type_id: therapyTypeResult[0].id,
      scheduled_date: new Date('2024-01-17'),
      scheduled_time: '14:00',
      status: 'CONFIRMED'
    }).execute();

    // Test that we only get appointments for therapist1
    const input: GetAppointmentsByTherapistInput = {
      therapist_id: therapist1Result[0].id
    };

    const result = await getAppointmentsByTherapist(input);

    expect(result).toHaveLength(2);
    result.forEach(appointment => {
      expect(appointment.therapist_id).toEqual(therapist1Result[0].id);
    });
  });

  it('should handle different appointment statuses', async () => {
    // Create prerequisite data
    const userResult = await db.insert(usersTable).values({
      email: 'therapist@example.com',
      password_hash: 'hashed_password',
      first_name: 'Dr. Sarah',
      last_name: 'Johnson',
      role: 'THERAPIST'
    }).returning().execute();

    const patientUserResult = await db.insert(usersTable).values({
      email: 'patient@example.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Doe',
      role: 'PATIENT'
    }).returning().execute();

    const therapistResult = await db.insert(therapistsTable).values({
      user_id: userResult[0].id,
      license_number: 'LIC123456',
      specialization: 'CBT',
      years_of_experience: 5,
      hourly_rate: '120.00'
    }).returning().execute();

    const patientResult = await db.insert(patientsTable).values({
      user_id: patientUserResult[0].id,
      date_of_birth: new Date('1990-01-01')
    }).returning().execute();

    const therapyTypeResult = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      duration_minutes: 60
    }).returning().execute();

    // Create appointments with different statuses
    await db.insert(appointmentsTable).values([
      {
        patient_id: patientResult[0].id,
        therapist_id: therapistResult[0].id,
        therapy_type_id: therapyTypeResult[0].id,
        scheduled_date: new Date('2024-01-15'),
        scheduled_time: '10:00',
        status: 'SCHEDULED'
      },
      {
        patient_id: patientResult[0].id,
        therapist_id: therapistResult[0].id,
        therapy_type_id: therapyTypeResult[0].id,
        scheduled_date: new Date('2024-01-16'),
        scheduled_time: '11:00',
        status: 'CONFIRMED'
      },
      {
        patient_id: patientResult[0].id,
        therapist_id: therapistResult[0].id,
        therapy_type_id: therapyTypeResult[0].id,
        scheduled_date: new Date('2024-01-17'),
        scheduled_time: '14:00',
        status: 'COMPLETED'
      },
      {
        patient_id: patientResult[0].id,
        therapist_id: therapistResult[0].id,
        therapy_type_id: therapyTypeResult[0].id,
        scheduled_date: new Date('2024-01-18'),
        scheduled_time: '09:00',
        status: 'CANCELLED'
      }
    ]).execute();

    const input: GetAppointmentsByTherapistInput = {
      therapist_id: therapistResult[0].id
    };

    const result = await getAppointmentsByTherapist(input);

    expect(result).toHaveLength(4);

    // Verify all different statuses are included
    const statuses = result.map(a => a.status).sort();
    expect(statuses).toEqual(['CANCELLED', 'COMPLETED', 'CONFIRMED', 'SCHEDULED']);
  });
});