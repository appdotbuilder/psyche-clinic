import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable } from '../db/schema';
import { type CreateTherapistInput } from '../schema';
import { createTherapist } from '../handlers/create_therapist';
import { eq } from 'drizzle-orm';

// Test user data (therapist role)
const testUser = {
  email: 'therapist@test.com',
  password_hash: 'hashed_password_123',
  first_name: 'Jane',
  last_name: 'Doe',
  phone: '555-1234',
  role: 'THERAPIST' as const
};

// Test user data (patient role - for testing role validation)
const testPatientUser = {
  email: 'patient@test.com',
  password_hash: 'hashed_password_456',
  first_name: 'John',
  last_name: 'Smith',
  phone: '555-5678',
  role: 'PATIENT' as const
};

describe('createTherapist', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a therapist profile', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    const testInput: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC123456',
      specialization: 'Cognitive Behavioral Therapy',
      bio: 'Experienced therapist specializing in anxiety and depression',
      years_of_experience: 5,
      hourly_rate: 150.00
    };

    const result = await createTherapist(testInput);

    // Basic field validation
    expect(result.user_id).toEqual(userId);
    expect(result.license_number).toEqual('LIC123456');
    expect(result.specialization).toEqual('Cognitive Behavioral Therapy');
    expect(result.bio).toEqual('Experienced therapist specializing in anxiety and depression');
    expect(result.years_of_experience).toEqual(5);
    expect(result.hourly_rate).toEqual(150.00);
    expect(typeof result.hourly_rate).toBe('number');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save therapist to database', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    const testInput: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC789012',
      specialization: 'Family Therapy',
      bio: null,
      years_of_experience: 10,
      hourly_rate: 200.50
    };

    const result = await createTherapist(testInput);

    // Query database to verify therapist was saved
    const therapists = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.id, result.id))
      .execute();

    expect(therapists).toHaveLength(1);
    expect(therapists[0].user_id).toEqual(userId);
    expect(therapists[0].license_number).toEqual('LIC789012');
    expect(therapists[0].specialization).toEqual('Family Therapy');
    expect(therapists[0].bio).toBeNull();
    expect(therapists[0].years_of_experience).toEqual(10);
    expect(parseFloat(therapists[0].hourly_rate)).toEqual(200.50);
    expect(therapists[0].created_at).toBeInstanceOf(Date);
    expect(therapists[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle optional bio field correctly', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Test without bio field
    const testInputNoBio: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC345678',
      specialization: 'EMDR Therapy',
      years_of_experience: 3,
      hourly_rate: 125.00
    };

    const result = await createTherapist(testInputNoBio);

    expect(result.bio).toBeNull();

    // Verify in database
    const therapists = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.id, result.id))
      .execute();

    expect(therapists[0].bio).toBeNull();
  });

  it('should throw error when user does not exist', async () => {
    const testInput: CreateTherapistInput = {
      user_id: 999999, // Non-existent user ID
      license_number: 'LIC999999',
      specialization: 'Art Therapy',
      years_of_experience: 2,
      hourly_rate: 100.00
    };

    await expect(createTherapist(testInput)).rejects.toThrow(/User with id 999999 not found/i);
  });

  it('should throw error when user does not have THERAPIST role', async () => {
    // Create user with PATIENT role
    const userResult = await db.insert(usersTable)
      .values(testPatientUser)
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    const testInput: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC111111',
      specialization: 'Music Therapy',
      years_of_experience: 1,
      hourly_rate: 80.00
    };

    await expect(createTherapist(testInput)).rejects.toThrow(/User must have THERAPIST role/i);
  });

  it('should handle duplicate user_id constraint violation', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    const testInput: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC222222',
      specialization: 'Gestalt Therapy',
      years_of_experience: 4,
      hourly_rate: 140.00
    };

    // Create first therapist profile
    await createTherapist(testInput);

    // Try to create second therapist profile for same user
    const duplicateInput: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC333333',
      specialization: 'Play Therapy',
      years_of_experience: 6,
      hourly_rate: 160.00
    };

    await expect(createTherapist(duplicateInput)).rejects.toThrow(/violates unique constraint/i);
  });

  it('should handle numeric precision correctly', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    const testInput: CreateTherapistInput = {
      user_id: userId,
      license_number: 'LIC444444',
      specialization: 'Mindfulness-Based Therapy',
      bio: 'Specializing in mindfulness and meditation techniques',
      years_of_experience: 8,
      hourly_rate: 175.99 // Test precise decimal handling
    };

    const result = await createTherapist(testInput);

    expect(result.hourly_rate).toEqual(175.99);
    expect(typeof result.hourly_rate).toBe('number');

    // Verify precision is maintained in database
    const therapists = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.id, result.id))
      .execute();

    expect(parseFloat(therapists[0].hourly_rate)).toEqual(175.99);
  });
});