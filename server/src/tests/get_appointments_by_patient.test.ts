import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable, therapistsTable, therapyTypesTable, appointmentsTable } from '../db/schema';
import { type GetAppointmentsByPatientInput } from '../schema';
import { getAppointmentsByPatient } from '../handlers/get_appointments_by_patient';

describe('getAppointmentsByPatient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return appointments for a specific patient', async () => {
    // Create prerequisite data
    const [patientUser] = await db.insert(usersTable)
      .values({
        email: 'patient@test.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Patient',
        phone: '123-456-7890',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const [therapistUser] = await db.insert(usersTable)
      .values({
        email: 'therapist@test.com',
        password_hash: 'hashedpassword',
        first_name: 'Jane',
        last_name: 'Therapist',
        phone: '098-765-4321',
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    const [patient] = await db.insert(patientsTable)
      .values({
        user_id: patientUser.id,
        date_of_birth: new Date('1990-01-01'),
        emergency_contact_name: 'Emergency Contact',
        emergency_contact_phone: '555-555-5555',
        medical_history: 'No known allergies'
      })
      .returning()
      .execute();

    const [therapist] = await db.insert(therapistsTable)
      .values({
        user_id: therapistUser.id,
        license_number: 'LIC12345',
        specialization: 'Cognitive Behavioral Therapy',
        bio: 'Experienced therapist',
        years_of_experience: 10,
        hourly_rate: '150.00'
      })
      .returning()
      .execute();

    const [therapyType] = await db.insert(therapyTypesTable)
      .values({
        name: 'Individual Therapy',
        description: 'One-on-one therapy session',
        duration_minutes: 60
      })
      .returning()
      .execute();

    // Create test appointments
    const [appointment1] = await db.insert(appointmentsTable)
      .values({
        patient_id: patient.id,
        therapist_id: therapist.id,
        therapy_type_id: therapyType.id,
        scheduled_date: new Date('2024-01-15'),
        scheduled_time: '10:00',
        status: 'SCHEDULED',
        notes: 'Initial consultation'
      })
      .returning()
      .execute();

    const [appointment2] = await db.insert(appointmentsTable)
      .values({
        patient_id: patient.id,
        therapist_id: therapist.id,
        therapy_type_id: therapyType.id,
        scheduled_date: new Date('2024-01-22'),
        scheduled_time: '14:30',
        status: 'CONFIRMED',
        notes: 'Follow-up session'
      })
      .returning()
      .execute();

    // Test the handler
    const input: GetAppointmentsByPatientInput = {
      patient_id: patient.id
    };

    const result = await getAppointmentsByPatient(input);

    // Validate results
    expect(result).toHaveLength(2);
    
    // Sort results by id for consistent testing
    const sortedResults = result.sort((a, b) => a.id - b.id);

    // Verify first appointment
    expect(sortedResults[0].id).toEqual(appointment1.id);
    expect(sortedResults[0].patient_id).toEqual(patient.id);
    expect(sortedResults[0].therapist_id).toEqual(therapist.id);
    expect(sortedResults[0].therapy_type_id).toEqual(therapyType.id);
    expect(sortedResults[0].scheduled_date).toEqual(new Date('2024-01-15'));
    expect(sortedResults[0].scheduled_time).toEqual('10:00');
    expect(sortedResults[0].status).toEqual('SCHEDULED');
    expect(sortedResults[0].notes).toEqual('Initial consultation');
    expect(sortedResults[0].created_at).toBeInstanceOf(Date);
    expect(sortedResults[0].updated_at).toBeInstanceOf(Date);

    // Verify second appointment
    expect(sortedResults[1].id).toEqual(appointment2.id);
    expect(sortedResults[1].patient_id).toEqual(patient.id);
    expect(sortedResults[1].therapist_id).toEqual(therapist.id);
    expect(sortedResults[1].therapy_type_id).toEqual(therapyType.id);
    expect(sortedResults[1].scheduled_date).toEqual(new Date('2024-01-22'));
    expect(sortedResults[1].scheduled_time).toEqual('14:30');
    expect(sortedResults[1].status).toEqual('CONFIRMED');
    expect(sortedResults[1].notes).toEqual('Follow-up session');
  });

  it('should return empty array when patient has no appointments', async () => {
    // Create a patient with no appointments
    const [patientUser] = await db.insert(usersTable)
      .values({
        email: 'lonely@test.com',
        password_hash: 'hashedpassword',
        first_name: 'Lonely',
        last_name: 'Patient',
        phone: '123-456-7890',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const [patient] = await db.insert(patientsTable)
      .values({
        user_id: patientUser.id,
        date_of_birth: new Date('1985-05-15'),
        emergency_contact_name: 'Emergency Contact',
        emergency_contact_phone: '555-555-5555',
        medical_history: null
      })
      .returning()
      .execute();

    const input: GetAppointmentsByPatientInput = {
      patient_id: patient.id
    };

    const result = await getAppointmentsByPatient(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent patient', async () => {
    const input: GetAppointmentsByPatientInput = {
      patient_id: 999999 // Non-existent patient ID
    };

    const result = await getAppointmentsByPatient(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should handle appointments with different statuses', async () => {
    // Create prerequisite data
    const [patientUser] = await db.insert(usersTable)
      .values({
        email: 'multi@test.com',
        password_hash: 'hashedpassword',
        first_name: 'Multi',
        last_name: 'Status',
        phone: '123-456-7890',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const [therapistUser] = await db.insert(usersTable)
      .values({
        email: 'therapist2@test.com',
        password_hash: 'hashedpassword',
        first_name: 'Doctor',
        last_name: 'Smith',
        phone: '098-765-4321',
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    const [patient] = await db.insert(patientsTable)
      .values({
        user_id: patientUser.id,
        date_of_birth: new Date('1992-03-10'),
        emergency_contact_name: 'Contact Person',
        emergency_contact_phone: '444-444-4444',
        medical_history: 'Some history'
      })
      .returning()
      .execute();

    const [therapist] = await db.insert(therapistsTable)
      .values({
        user_id: therapistUser.id,
        license_number: 'LIC67890',
        specialization: 'Family Therapy',
        bio: 'Family specialist',
        years_of_experience: 8,
        hourly_rate: '120.00'
      })
      .returning()
      .execute();

    const [therapyType] = await db.insert(therapyTypesTable)
      .values({
        name: 'Group Therapy',
        description: 'Group therapy session',
        duration_minutes: 90
      })
      .returning()
      .execute();

    // Create appointments with different statuses
    await db.insert(appointmentsTable)
      .values([
        {
          patient_id: patient.id,
          therapist_id: therapist.id,
          therapy_type_id: therapyType.id,
          scheduled_date: new Date('2024-02-01'),
          scheduled_time: '09:00',
          status: 'SCHEDULED',
          notes: 'Scheduled appointment'
        },
        {
          patient_id: patient.id,
          therapist_id: therapist.id,
          therapy_type_id: therapyType.id,
          scheduled_date: new Date('2024-02-08'),
          scheduled_time: '11:00',
          status: 'CONFIRMED',
          notes: 'Confirmed appointment'
        },
        {
          patient_id: patient.id,
          therapist_id: therapist.id,
          therapy_type_id: therapyType.id,
          scheduled_date: new Date('2024-02-15'),
          scheduled_time: '13:00',
          status: 'COMPLETED',
          notes: 'Completed appointment'
        },
        {
          patient_id: patient.id,
          therapist_id: therapist.id,
          therapy_type_id: therapyType.id,
          scheduled_date: new Date('2024-02-22'),
          scheduled_time: '15:00',
          status: 'CANCELLED',
          notes: 'Cancelled appointment'
        }
      ])
      .execute();

    const input: GetAppointmentsByPatientInput = {
      patient_id: patient.id
    };

    const result = await getAppointmentsByPatient(input);

    // Should return all appointments regardless of status
    expect(result).toHaveLength(4);
    
    // Verify we have all different statuses
    const statuses = result.map(apt => apt.status).sort();
    expect(statuses).toEqual(['CANCELLED', 'COMPLETED', 'CONFIRMED', 'SCHEDULED']);
  });
});