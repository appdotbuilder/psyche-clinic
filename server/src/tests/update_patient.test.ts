import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable } from '../db/schema';
import { type UpdatePatientInput } from '../schema';
import { updatePatient } from '../handlers/update_patient';
import { eq } from 'drizzle-orm';

describe('updatePatient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test user and patient
  const createTestUserAndPatient = async () => {
    // Create a test user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'patient@test.com',
        password_hash: 'hashed_password_123',
        first_name: 'John',
        last_name: 'Doe',
        phone: '555-0123',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const user = userResult[0];

    // Create a test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        user_id: user.id,
        date_of_birth: new Date('1990-01-15'),
        emergency_contact_name: 'Jane Doe',
        emergency_contact_phone: '555-0456',
        medical_history: 'No known allergies'
      })
      .returning()
      .execute();

    return { user, patient: patientResult[0] };
  };

  it('should update patient date of birth', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const newDateOfBirth = new Date('1985-03-20');
    const updateInput: UpdatePatientInput = {
      id: patient.id,
      date_of_birth: newDateOfBirth
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patient.id);
    expect(result.date_of_birth).toEqual(newDateOfBirth);
    expect(result.emergency_contact_name).toEqual('Jane Doe'); // Should remain unchanged
    expect(result.emergency_contact_phone).toEqual('555-0456'); // Should remain unchanged
    expect(result.medical_history).toEqual('No known allergies'); // Should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(patient.updated_at.getTime());
  });

  it('should update emergency contact information', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const updateInput: UpdatePatientInput = {
      id: patient.id,
      emergency_contact_name: 'Bob Smith',
      emergency_contact_phone: '555-9999'
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patient.id);
    expect(result.emergency_contact_name).toEqual('Bob Smith');
    expect(result.emergency_contact_phone).toEqual('555-9999');
    expect(result.date_of_birth).toEqual(patient.date_of_birth); // Should remain unchanged
    expect(result.medical_history).toEqual('No known allergies'); // Should remain unchanged
  });

  it('should update medical history', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const updateInput: UpdatePatientInput = {
      id: patient.id,
      medical_history: 'Allergic to penicillin, history of asthma'
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patient.id);
    expect(result.medical_history).toEqual('Allergic to penicillin, history of asthma');
    expect(result.date_of_birth).toEqual(patient.date_of_birth); // Should remain unchanged
    expect(result.emergency_contact_name).toEqual('Jane Doe'); // Should remain unchanged
    expect(result.emergency_contact_phone).toEqual('555-0456'); // Should remain unchanged
  });

  it('should update multiple fields at once', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const newDateOfBirth = new Date('1988-07-10');
    const updateInput: UpdatePatientInput = {
      id: patient.id,
      date_of_birth: newDateOfBirth,
      emergency_contact_name: 'Mary Johnson',
      emergency_contact_phone: '555-1111',
      medical_history: 'Diabetes type 2, high blood pressure'
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patient.id);
    expect(result.date_of_birth).toEqual(newDateOfBirth);
    expect(result.emergency_contact_name).toEqual('Mary Johnson');
    expect(result.emergency_contact_phone).toEqual('555-1111');
    expect(result.medical_history).toEqual('Diabetes type 2, high blood pressure');
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(patient.updated_at.getTime());
  });

  it('should set fields to null when explicitly provided', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const updateInput: UpdatePatientInput = {
      id: patient.id,
      emergency_contact_name: null,
      emergency_contact_phone: null,
      medical_history: null
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patient.id);
    expect(result.emergency_contact_name).toBeNull();
    expect(result.emergency_contact_phone).toBeNull();
    expect(result.medical_history).toBeNull();
    expect(result.date_of_birth).toEqual(patient.date_of_birth); // Should remain unchanged
  });

  it('should persist changes in database', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const newDateOfBirth = new Date('1992-12-05');
    const updateInput: UpdatePatientInput = {
      id: patient.id,
      date_of_birth: newDateOfBirth,
      emergency_contact_name: 'Updated Contact'
    };

    await updatePatient(updateInput);

    // Verify changes were persisted in the database
    const persistedPatients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patient.id))
      .execute();

    expect(persistedPatients).toHaveLength(1);
    const persistedPatient = persistedPatients[0];
    expect(persistedPatient.date_of_birth).toEqual(newDateOfBirth);
    expect(persistedPatient.emergency_contact_name).toEqual('Updated Contact');
    expect(persistedPatient.emergency_contact_phone).toEqual('555-0456'); // Should remain unchanged
    expect(persistedPatient.updated_at).toBeInstanceOf(Date);
    expect(persistedPatient.updated_at.getTime()).toBeGreaterThan(patient.updated_at.getTime());
  });

  it('should throw error for non-existent patient', async () => {
    const updateInput: UpdatePatientInput = {
      id: 99999,
      emergency_contact_name: 'New Contact'
    };

    await expect(updatePatient(updateInput)).rejects.toThrow(/Patient with id 99999 not found/i);
  });

  it('should only update updated_at when no other fields are provided', async () => {
    const { patient } = await createTestUserAndPatient();
    
    const updateInput: UpdatePatientInput = {
      id: patient.id
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patient.id);
    expect(result.date_of_birth).toEqual(patient.date_of_birth);
    expect(result.emergency_contact_name).toEqual(patient.emergency_contact_name);
    expect(result.emergency_contact_phone).toEqual(patient.emergency_contact_phone);
    expect(result.medical_history).toEqual(patient.medical_history);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(patient.updated_at.getTime());
  });
});