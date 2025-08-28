import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  usersTable, 
  patientsTable, 
  therapistsTable, 
  therapyTypesTable, 
  appointmentsTable 
} from '../db/schema';
import { getAllAppointments } from '../handlers/get_all_appointments';

describe('getAllAppointments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no appointments exist', async () => {
    const result = await getAllAppointments();
    
    expect(result).toEqual([]);
  });

  it('should fetch all appointments', async () => {
    // Create test users
    const [patientUser] = await db.insert(usersTable).values({
      email: 'patient@test.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Patient',
      role: 'PATIENT'
    }).returning();

    const [therapistUser] = await db.insert(usersTable).values({
      email: 'therapist@test.com',
      password_hash: 'hashed_password',
      first_name: 'Jane',
      last_name: 'Therapist',
      role: 'THERAPIST'
    }).returning();

    // Create patient and therapist
    const [patient] = await db.insert(patientsTable).values({
      user_id: patientUser.id,
      date_of_birth: new Date('1990-01-01'),
      emergency_contact_name: 'Emergency Contact',
      emergency_contact_phone: '555-0123'
    }).returning();

    const [therapist] = await db.insert(therapistsTable).values({
      user_id: therapistUser.id,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      years_of_experience: 5,
      hourly_rate: '150.00'
    }).returning();

    // Create therapy type
    const [therapyType] = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      description: 'One-on-one therapy session',
      duration_minutes: 60
    }).returning();

    // Create test appointments
    const appointment1Data = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-12-15T10:00:00Z'),
      scheduled_time: '10:00',
      status: 'SCHEDULED' as const,
      notes: 'First appointment'
    };

    const appointment2Data = {
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-12-20T14:30:00Z'),
      scheduled_time: '14:30',
      status: 'CONFIRMED' as const,
      notes: 'Follow-up session'
    };

    await db.insert(appointmentsTable).values([appointment1Data, appointment2Data]);

    const result = await getAllAppointments();

    // Should return both appointments
    expect(result).toHaveLength(2);
    
    // Verify appointment fields
    expect(result[0]).toMatchObject({
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_time: expect.any(String),
      status: expect.stringMatching(/^(SCHEDULED|CONFIRMED|IN_PROGRESS|COMPLETED|CANCELLED)$/),
      notes: expect.any(String)
    });

    // Verify date fields are proper Date objects
    expect(result[0].scheduled_date).toBeInstanceOf(Date);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);

    // Verify appointments have unique IDs
    expect(result[0].id).not.toEqual(result[1].id);
  });

  it('should order appointments by scheduled date descending', async () => {
    // Create prerequisite data
    const [patientUser] = await db.insert(usersTable).values({
      email: 'patient@test.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Patient',
      role: 'PATIENT'
    }).returning();

    const [therapistUser] = await db.insert(usersTable).values({
      email: 'therapist@test.com',
      password_hash: 'hashed_password',
      first_name: 'Jane',
      last_name: 'Therapist',
      role: 'THERAPIST'
    }).returning();

    const [patient] = await db.insert(patientsTable).values({
      user_id: patientUser.id,
      date_of_birth: new Date('1990-01-01')
    }).returning();

    const [therapist] = await db.insert(therapistsTable).values({
      user_id: therapistUser.id,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      years_of_experience: 5,
      hourly_rate: '150.00'
    }).returning();

    const [therapyType] = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      duration_minutes: 60
    }).returning();

    // Create appointments with different dates
    const earlierDate = new Date('2024-12-10T10:00:00Z');
    const laterDate = new Date('2024-12-20T10:00:00Z');

    await db.insert(appointmentsTable).values([
      {
        patient_id: patient.id,
        therapist_id: therapist.id,
        therapy_type_id: therapyType.id,
        scheduled_date: earlierDate,
        scheduled_time: '10:00',
        status: 'SCHEDULED'
      },
      {
        patient_id: patient.id,
        therapist_id: therapist.id,
        therapy_type_id: therapyType.id,
        scheduled_date: laterDate,
        scheduled_time: '11:00',
        status: 'CONFIRMED'
      }
    ]);

    const result = await getAllAppointments();

    expect(result).toHaveLength(2);
    
    // Most recent date should be first (descending order)
    expect(result[0].scheduled_date.getTime()).toBeGreaterThan(
      result[1].scheduled_date.getTime()
    );
    expect(result[0].scheduled_date).toEqual(laterDate);
    expect(result[1].scheduled_date).toEqual(earlierDate);
  });

  it('should handle different appointment statuses', async () => {
    // Create prerequisite data
    const [patientUser] = await db.insert(usersTable).values({
      email: 'patient@test.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Patient',
      role: 'PATIENT'
    }).returning();

    const [therapistUser] = await db.insert(usersTable).values({
      email: 'therapist@test.com',
      password_hash: 'hashed_password',
      first_name: 'Jane',
      last_name: 'Therapist',
      role: 'THERAPIST'
    }).returning();

    const [patient] = await db.insert(patientsTable).values({
      user_id: patientUser.id,
      date_of_birth: new Date('1990-01-01')
    }).returning();

    const [therapist] = await db.insert(therapistsTable).values({
      user_id: therapistUser.id,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      years_of_experience: 5,
      hourly_rate: '150.00'
    }).returning();

    const [therapyType] = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      duration_minutes: 60
    }).returning();

    // Create appointments with different statuses
    const appointmentStatuses = ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
    
    for (let i = 0; i < appointmentStatuses.length; i++) {
      await db.insert(appointmentsTable).values({
        patient_id: patient.id,
        therapist_id: therapist.id,
        therapy_type_id: therapyType.id,
        scheduled_date: new Date(`2024-12-${10 + i}T10:00:00Z`),
        scheduled_time: '10:00',
        status: appointmentStatuses[i]
      });
    }

    const result = await getAllAppointments();

    expect(result).toHaveLength(5);
    
    // Verify all statuses are present
    const resultStatuses = result.map(appointment => appointment.status);
    appointmentStatuses.forEach(status => {
      expect(resultStatuses).toContain(status);
    });
  });

  it('should handle appointments with null notes', async () => {
    // Create prerequisite data
    const [patientUser] = await db.insert(usersTable).values({
      email: 'patient@test.com',
      password_hash: 'hashed_password',
      first_name: 'John',
      last_name: 'Patient',
      role: 'PATIENT'
    }).returning();

    const [therapistUser] = await db.insert(usersTable).values({
      email: 'therapist@test.com',
      password_hash: 'hashed_password',
      first_name: 'Jane',
      last_name: 'Therapist',
      role: 'THERAPIST'
    }).returning();

    const [patient] = await db.insert(patientsTable).values({
      user_id: patientUser.id,
      date_of_birth: new Date('1990-01-01')
    }).returning();

    const [therapist] = await db.insert(therapistsTable).values({
      user_id: therapistUser.id,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      years_of_experience: 5,
      hourly_rate: '150.00'
    }).returning();

    const [therapyType] = await db.insert(therapyTypesTable).values({
      name: 'Individual Therapy',
      duration_minutes: 60
    }).returning();

    // Create appointment without notes
    await db.insert(appointmentsTable).values({
      patient_id: patient.id,
      therapist_id: therapist.id,
      therapy_type_id: therapyType.id,
      scheduled_date: new Date('2024-12-15T10:00:00Z'),
      scheduled_time: '10:00',
      status: 'SCHEDULED'
      // notes is omitted (will be null)
    });

    const result = await getAllAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].notes).toBeNull();
  });
});