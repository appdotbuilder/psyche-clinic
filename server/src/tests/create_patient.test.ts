import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable, usersTable } from '../db/schema';
import { type CreatePatientInput } from '../schema';
import { createPatient } from '../handlers/create_patient';
import { eq } from 'drizzle-orm';

describe('createPatient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;

  beforeEach(async () => {
    // Create a test user first (required for foreign key)
    const userResult = await db.insert(usersTable)
      .values({
        email: 'testpatient@example.com',
        password_hash: 'hashed_password',
        first_name: 'John',
        last_name: 'Doe',
        phone: '+1234567890',
        role: 'PATIENT'
      })
      .returning()
      .execute();
    
    testUserId = userResult[0].id;
  });

  it('should create a patient with all fields', async () => {
    const testInput: CreatePatientInput = {
      user_id: testUserId,
      date_of_birth: new Date('1990-05-15'),
      emergency_contact_name: 'Jane Doe',
      emergency_contact_phone: '+1987654321',
      medical_history: 'No significant medical history'
    };

    const result = await createPatient(testInput);

    // Basic field validation
    expect(result.user_id).toEqual(testUserId);
    expect(result.date_of_birth).toEqual(new Date('1990-05-15'));
    expect(result.emergency_contact_name).toEqual('Jane Doe');
    expect(result.emergency_contact_phone).toEqual('+1987654321');
    expect(result.medical_history).toEqual('No significant medical history');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a patient with only required fields', async () => {
    const testInput: CreatePatientInput = {
      user_id: testUserId,
      date_of_birth: new Date('1985-12-25')
    };

    const result = await createPatient(testInput);

    // Verify required fields
    expect(result.user_id).toEqual(testUserId);
    expect(result.date_of_birth).toEqual(new Date('1985-12-25'));
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify optional fields are null
    expect(result.emergency_contact_name).toBeNull();
    expect(result.emergency_contact_phone).toBeNull();
    expect(result.medical_history).toBeNull();
  });

  it('should create a patient with null optional fields explicitly set', async () => {
    const testInput: CreatePatientInput = {
      user_id: testUserId,
      date_of_birth: new Date('1995-03-10'),
      emergency_contact_name: null,
      emergency_contact_phone: null,
      medical_history: null
    };

    const result = await createPatient(testInput);

    expect(result.user_id).toEqual(testUserId);
    expect(result.date_of_birth).toEqual(new Date('1995-03-10'));
    expect(result.emergency_contact_name).toBeNull();
    expect(result.emergency_contact_phone).toBeNull();
    expect(result.medical_history).toBeNull();
  });

  it('should save patient to database', async () => {
    const testInput: CreatePatientInput = {
      user_id: testUserId,
      date_of_birth: new Date('1992-08-20'),
      emergency_contact_name: 'Emergency Contact',
      emergency_contact_phone: '+1555123456',
      medical_history: 'Allergic to penicillin'
    };

    const result = await createPatient(testInput);

    // Query database to verify patient was saved
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, result.id))
      .execute();

    expect(patients).toHaveLength(1);
    expect(patients[0].user_id).toEqual(testUserId);
    expect(patients[0].date_of_birth).toEqual(new Date('1992-08-20'));
    expect(patients[0].emergency_contact_name).toEqual('Emergency Contact');
    expect(patients[0].emergency_contact_phone).toEqual('+1555123456');
    expect(patients[0].medical_history).toEqual('Allergic to penicillin');
    expect(patients[0].created_at).toBeInstanceOf(Date);
    expect(patients[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent user_id', async () => {
    const testInput: CreatePatientInput = {
      user_id: 99999, // Non-existent user ID
      date_of_birth: new Date('1990-01-01')
    };

    await expect(createPatient(testInput)).rejects.toThrow(/foreign key constraint/i);
  });

  it('should throw error for duplicate user_id', async () => {
    const testInput: CreatePatientInput = {
      user_id: testUserId,
      date_of_birth: new Date('1990-01-01')
    };

    // Create first patient
    await createPatient(testInput);

    // Try to create second patient with same user_id (should fail due to unique constraint)
    await expect(createPatient(testInput)).rejects.toThrow();
  });

  it('should handle date objects correctly', async () => {
    const birthDate = new Date('1988-11-30');
    const testInput: CreatePatientInput = {
      user_id: testUserId,
      date_of_birth: birthDate
    };

    const result = await createPatient(testInput);

    expect(result.date_of_birth).toBeInstanceOf(Date);
    expect(result.date_of_birth.getFullYear()).toEqual(1988);
    expect(result.date_of_birth.getMonth()).toEqual(10); // November is month 10 (0-indexed)
    expect(result.date_of_birth.getDate()).toEqual(30);
  });
});