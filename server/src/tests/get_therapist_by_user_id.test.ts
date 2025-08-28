import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable } from '../db/schema';
import { type GetUserByIdInput, type CreateUserInput, type CreateTherapistInput } from '../schema';
import { getTherapistByUserId } from '../handlers/get_therapist_by_user_id';
import { eq } from 'drizzle-orm';

// Test data
const testUser: CreateUserInput = {
  email: 'therapist@test.com',
  password: 'password123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '555-0123',
  role: 'THERAPIST'
};

const testTherapist: CreateTherapistInput = {
  user_id: 1, // Will be updated with actual user ID
  license_number: 'LIC123456',
  specialization: 'Cognitive Behavioral Therapy',
  bio: 'Experienced therapist with 10 years of practice',
  years_of_experience: 10,
  hourly_rate: 150.75
};

describe('getTherapistByUserId', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return therapist when user exists and is a therapist', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        password_hash: 'hashed_password',
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        phone: testUser.phone,
        role: testUser.role
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create therapist
    await db.insert(therapistsTable)
      .values({
        user_id: userId,
        license_number: testTherapist.license_number,
        specialization: testTherapist.specialization,
        bio: testTherapist.bio,
        years_of_experience: testTherapist.years_of_experience,
        hourly_rate: testTherapist.hourly_rate.toString() // Convert to string for insertion
      })
      .execute();

    const input: GetUserByIdInput = { id: userId };
    const result = await getTherapistByUserId(input);

    // Verify therapist data
    expect(result).not.toBeNull();
    expect(result!.user_id).toEqual(userId);
    expect(result!.license_number).toEqual('LIC123456');
    expect(result!.specialization).toEqual('Cognitive Behavioral Therapy');
    expect(result!.bio).toEqual('Experienced therapist with 10 years of practice');
    expect(result!.years_of_experience).toEqual(10);
    expect(result!.hourly_rate).toEqual(150.75);
    expect(typeof result!.hourly_rate).toBe('number'); // Verify numeric conversion
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when user exists but is not a therapist', async () => {
    // Create user with PATIENT role
    const userResult = await db.insert(usersTable)
      .values({
        email: 'patient@test.com',
        password_hash: 'hashed_password',
        first_name: 'Jane',
        last_name: 'Smith',
        phone: '555-0456',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;
    const input: GetUserByIdInput = { id: userId };
    const result = await getTherapistByUserId(input);

    expect(result).toBeNull();
  });

  it('should return null when user does not exist', async () => {
    const input: GetUserByIdInput = { id: 999 };
    const result = await getTherapistByUserId(input);

    expect(result).toBeNull();
  });

  it('should handle therapist with minimal data correctly', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'minimal@therapist.com',
        password_hash: 'hashed_password',
        first_name: 'Min',
        last_name: 'Therapist',
        phone: null,
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create therapist with minimal required data (nullable fields as null)
    await db.insert(therapistsTable)
      .values({
        user_id: userId,
        license_number: 'MIN123',
        specialization: 'General Therapy',
        bio: null, // Nullable field
        years_of_experience: 0,
        hourly_rate: '100.00' // Convert to string for insertion
      })
      .execute();

    const input: GetUserByIdInput = { id: userId };
    const result = await getTherapistByUserId(input);

    expect(result).not.toBeNull();
    expect(result!.user_id).toEqual(userId);
    expect(result!.license_number).toEqual('MIN123');
    expect(result!.specialization).toEqual('General Therapy');
    expect(result!.bio).toBeNull();
    expect(result!.years_of_experience).toEqual(0);
    expect(result!.hourly_rate).toEqual(100);
    expect(typeof result!.hourly_rate).toBe('number'); // Verify numeric conversion
  });

  it('should save therapist data correctly in database', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        password_hash: 'hashed_password',
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        phone: testUser.phone,
        role: testUser.role
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create therapist
    await db.insert(therapistsTable)
      .values({
        user_id: userId,
        license_number: testTherapist.license_number,
        specialization: testTherapist.specialization,
        bio: testTherapist.bio,
        years_of_experience: testTherapist.years_of_experience,
        hourly_rate: testTherapist.hourly_rate.toString()
      })
      .execute();

    // Fetch therapist using handler
    const input: GetUserByIdInput = { id: userId };
    const result = await getTherapistByUserId(input);

    // Verify data was saved and retrieved correctly from database
    const directDbResult = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.user_id, userId))
      .execute();

    expect(directDbResult).toHaveLength(1);
    expect(result!.id).toEqual(directDbResult[0].id);
    expect(result!.user_id).toEqual(directDbResult[0].user_id);
    expect(result!.license_number).toEqual(directDbResult[0].license_number);
    
    // Verify numeric field is properly converted
    expect(parseFloat(directDbResult[0].hourly_rate)).toEqual(result!.hourly_rate);
    expect(typeof result!.hourly_rate).toBe('number');
    expect(typeof directDbResult[0].hourly_rate).toBe('string'); // Raw DB value is string
  });
});