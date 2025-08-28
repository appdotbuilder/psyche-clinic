import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable, therapistAvailabilityTable } from '../db/schema';
import { type GetUserByIdInput, type CreateUserInput, type CreateTherapistInput, type CreateTherapistAvailabilityInput } from '../schema';
import { getTherapistAvailability } from '../handlers/get_therapist_availability';
import { eq } from 'drizzle-orm';


// Test data
const testUser: CreateUserInput = {
  email: 'therapist@test.com',
  password: 'password123',
  first_name: 'John',
  last_name: 'Smith',
  phone: '555-0123',
  role: 'THERAPIST'
};

const testTherapist: Omit<CreateTherapistInput, 'user_id'> = {
  license_number: 'LIC12345',
  specialization: 'Cognitive Behavioral Therapy',
  bio: 'Experienced therapist',
  years_of_experience: 5,
  hourly_rate: 150.00
};

const testAvailability1: Omit<CreateTherapistAvailabilityInput, 'therapist_id'> = {
  day_of_week: 1, // Monday
  start_time: '09:00',
  end_time: '17:00'
};

const testAvailability2: Omit<CreateTherapistAvailabilityInput, 'therapist_id'> = {
  day_of_week: 2, // Tuesday
  start_time: '10:00',
  end_time: '16:00'
};

const testAvailability3: Omit<CreateTherapistAvailabilityInput, 'therapist_id'> = {
  day_of_week: 1, // Monday (different time slot)
  start_time: '18:00',
  end_time: '20:00'
};

describe('getTherapistAvailability', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return therapist availability ordered by day and time', async () => {
    // Create user
    const [user] = await db.insert(usersTable)
      .values({
        ...testUser,
        password_hash: 'hashed_password'
      })
      .returning()
      .execute();

    // Create therapist
    const [therapist] = await db.insert(therapistsTable)
      .values({
        ...testTherapist,
        user_id: user.id,
        hourly_rate: testTherapist.hourly_rate.toString()
      })
      .returning()
      .execute();

    // Create availability records
    await db.insert(therapistAvailabilityTable)
      .values([
        { ...testAvailability2, therapist_id: therapist.id },
        { ...testAvailability1, therapist_id: therapist.id },
        { ...testAvailability3, therapist_id: therapist.id }
      ])
      .execute();

    const input: GetUserByIdInput = { id: user.id };
    const result = await getTherapistAvailability(input);

    // Should return 3 availability records
    expect(result).toHaveLength(3);

    // Should be ordered by day_of_week, then start_time
    expect(result[0].day_of_week).toBe(1);
    expect(result[0].start_time).toBe('09:00');
    expect(result[1].day_of_week).toBe(1);
    expect(result[1].start_time).toBe('18:00');
    expect(result[2].day_of_week).toBe(2);
    expect(result[2].start_time).toBe('10:00');

    // Verify all fields are present
    result.forEach(availability => {
      expect(availability.id).toBeDefined();
      expect(availability.therapist_id).toBe(therapist.id);
      expect(availability.day_of_week).toBeGreaterThanOrEqual(0);
      expect(availability.day_of_week).toBeLessThanOrEqual(6);
      expect(availability.start_time).toBeDefined();
      expect(availability.end_time).toBeDefined();
      expect(availability.created_at).toBeInstanceOf(Date);
      expect(availability.updated_at).toBeInstanceOf(Date);
    });
  });

  it('should return empty array for therapist with no availability', async () => {
    // Create user
    const [user] = await db.insert(usersTable)
      .values({
        ...testUser,
        password_hash: 'hashed_password'
      })
      .returning()
      .execute();

    // Create therapist (but no availability records)
    await db.insert(therapistsTable)
      .values({
        ...testTherapist,
        user_id: user.id,
        hourly_rate: testTherapist.hourly_rate.toString()
      })
      .execute();

    const input: GetUserByIdInput = { id: user.id };
    const result = await getTherapistAvailability(input);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for non-existent user', async () => {
    const input: GetUserByIdInput = { id: 99999 };
    const result = await getTherapistAvailability(input);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for user who is not a therapist', async () => {
    // Create a patient user (not therapist)
    const patientUser: CreateUserInput = {
      ...testUser,
      email: 'patient@test.com',
      role: 'PATIENT'
    };

    const [user] = await db.insert(usersTable)
      .values({
        ...patientUser,
        password_hash: 'hashed_password'
      })
      .returning()
      .execute();

    const input: GetUserByIdInput = { id: user.id };
    const result = await getTherapistAvailability(input);

    expect(result).toHaveLength(0);
  });

  it('should handle multiple therapists correctly', async () => {
    // Create first therapist
    const [user1] = await db.insert(usersTable)
      .values({
        ...testUser,
        password_hash: 'hashed_password1'
      })
      .returning()
      .execute();

    const [therapist1] = await db.insert(therapistsTable)
      .values({
        ...testTherapist,
        user_id: user1.id,
        hourly_rate: testTherapist.hourly_rate.toString()
      })
      .returning()
      .execute();

    // Create second therapist
    const [user2] = await db.insert(usersTable)
      .values({
        ...testUser,
        email: 'therapist2@test.com',
        password_hash: 'hashed_password2'
      })
      .returning()
      .execute();

    const [therapist2] = await db.insert(therapistsTable)
      .values({
        ...testTherapist,
        user_id: user2.id,
        hourly_rate: testTherapist.hourly_rate.toString(),
        license_number: 'LIC67890'
      })
      .returning()
      .execute();

    // Create availability for both therapists
    await db.insert(therapistAvailabilityTable)
      .values([
        { ...testAvailability1, therapist_id: therapist1.id },
        { ...testAvailability2, therapist_id: therapist2.id }
      ])
      .execute();

    // Get availability for first therapist
    const input1: GetUserByIdInput = { id: user1.id };
    const result1 = await getTherapistAvailability(input1);

    expect(result1).toHaveLength(1);
    expect(result1[0].therapist_id).toBe(therapist1.id);
    expect(result1[0].day_of_week).toBe(1);

    // Get availability for second therapist
    const input2: GetUserByIdInput = { id: user2.id };
    const result2 = await getTherapistAvailability(input2);

    expect(result2).toHaveLength(1);
    expect(result2[0].therapist_id).toBe(therapist2.id);
    expect(result2[0].day_of_week).toBe(2);
  });
});