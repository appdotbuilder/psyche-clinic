import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable } from '../db/schema';
import { type GetUserByIdInput } from '../schema';
import { getPatientByUserId } from '../handlers/get_patient_by_user_id';
import { eq } from 'drizzle-orm';

describe('getPatientByUserId', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return patient when user exists and has patient record', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'patient@example.com',
        password_hash: 'hashed_password',
        first_name: 'John',
        last_name: 'Doe',
        phone: '555-0123',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create a patient record
    const patientResult = await db.insert(patientsTable)
      .values({
        user_id: userId,
        date_of_birth: new Date('1990-01-01'),
        emergency_contact_name: 'Jane Doe',
        emergency_contact_phone: '555-0456',
        medical_history: 'No known allergies'
      })
      .returning()
      .execute();

    const testInput: GetUserByIdInput = {
      id: userId
    };

    // Execute the handler
    const result = await getPatientByUserId(testInput);

    // Verify the result
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(patientResult[0].id);
    expect(result!.user_id).toEqual(userId);
    expect(result!.date_of_birth).toBeInstanceOf(Date);
    expect(result!.emergency_contact_name).toEqual('Jane Doe');
    expect(result!.emergency_contact_phone).toEqual('555-0456');
    expect(result!.medical_history).toEqual('No known allergies');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when user exists but has no patient record', async () => {
    // Create a user (therapist role, not patient)
    const userResult = await db.insert(usersTable)
      .values({
        email: 'therapist@example.com',
        password_hash: 'hashed_password',
        first_name: 'Dr. Jane',
        last_name: 'Smith',
        phone: '555-0789',
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const testInput: GetUserByIdInput = {
      id: userId
    };

    // Execute the handler
    const result = await getPatientByUserId(testInput);

    // Should return null since this user doesn't have a patient record
    expect(result).toBeNull();
  });

  it('should return null when user does not exist', async () => {
    const testInput: GetUserByIdInput = {
      id: 999 // Non-existent user ID
    };

    // Execute the handler
    const result = await getPatientByUserId(testInput);

    // Should return null since user doesn't exist
    expect(result).toBeNull();
  });

  it('should return patient with minimal data (nullable fields as null)', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'minimal@example.com',
        password_hash: 'hashed_password',
        first_name: 'Alice',
        last_name: 'Johnson',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create a patient record with minimal data (nullable fields as null)
    const patientResult = await db.insert(patientsTable)
      .values({
        user_id: userId,
        date_of_birth: new Date('1985-12-15'),
        emergency_contact_name: null,
        emergency_contact_phone: null,
        medical_history: null
      })
      .returning()
      .execute();

    const testInput: GetUserByIdInput = {
      id: userId
    };

    // Execute the handler
    const result = await getPatientByUserId(testInput);

    // Verify the result
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(patientResult[0].id);
    expect(result!.user_id).toEqual(userId);
    expect(result!.date_of_birth).toBeInstanceOf(Date);
    expect(result!.emergency_contact_name).toBeNull();
    expect(result!.emergency_contact_phone).toBeNull();
    expect(result!.medical_history).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should verify patient is stored correctly in database', async () => {
    // Create a user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'verify@example.com',
        password_hash: 'hashed_password',
        first_name: 'Bob',
        last_name: 'Wilson',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create a patient record
    await db.insert(patientsTable)
      .values({
        user_id: userId,
        date_of_birth: new Date('1975-06-30'),
        emergency_contact_name: 'Emergency Contact',
        emergency_contact_phone: '555-9999',
        medical_history: 'Previous surgery in 2020'
      })
      .returning()
      .execute();

    const testInput: GetUserByIdInput = {
      id: userId
    };

    // Execute the handler
    const result = await getPatientByUserId(testInput);

    // Verify by querying the database directly
    const patientsInDb = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.user_id, userId))
      .execute();

    expect(patientsInDb).toHaveLength(1);
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(patientsInDb[0].id);
    expect(result!.user_id).toEqual(patientsInDb[0].user_id);
    expect(result!.emergency_contact_name).toEqual(patientsInDb[0].emergency_contact_name);
    expect(result!.medical_history).toEqual(patientsInDb[0].medical_history);
  });
});