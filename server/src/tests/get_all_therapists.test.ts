import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable } from '../db/schema';
import { type CreateUserInput, type CreateTherapistInput } from '../schema';
import { getAllTherapists } from '../handlers/get_all_therapists';

// Test data setup
const createTestUser = async (userData: Partial<CreateUserInput> = {}): Promise<number> => {
  const defaultUser: CreateUserInput = {
    email: 'therapist@example.com',
    password: 'password123',
    first_name: 'Dr. John',
    last_name: 'Smith',
    phone: '555-0123',
    role: 'THERAPIST'
  };

  const user = { ...defaultUser, ...userData };

  const result = await db.insert(usersTable)
    .values({
      email: user.email,
      password_hash: 'hashed_password_for_testing',
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      role: user.role
    })
    .returning()
    .execute();

  return result[0].id;
};

const createTestTherapist = async (therapistData: Partial<CreateTherapistInput> = {}, userEmail?: string): Promise<void> => {
  const userId = await createTestUser({
    email: userEmail || `therapist${Date.now()}@example.com`
  });

  const defaultTherapist: CreateTherapistInput = {
    user_id: userId,
    license_number: 'LIC123456',
    specialization: 'Cognitive Behavioral Therapy',
    bio: 'Experienced therapist specializing in anxiety and depression.',
    years_of_experience: 5,
    hourly_rate: 150.00
  };

  const therapist = { ...defaultTherapist, ...therapistData, user_id: userId };

  await db.insert(therapistsTable)
    .values({
      user_id: therapist.user_id,
      license_number: therapist.license_number,
      specialization: therapist.specialization,
      bio: therapist.bio,
      years_of_experience: therapist.years_of_experience,
      hourly_rate: therapist.hourly_rate.toString() // Convert number to string for numeric column
    })
    .execute();
};

describe('getAllTherapists', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no therapists exist', async () => {
    const result = await getAllTherapists();

    expect(result).toEqual([]);
  });

  it('should return single therapist with correct data', async () => {
    await createTestTherapist({
      license_number: 'LIC789012',
      specialization: 'Family Therapy',
      bio: 'Specializes in family counseling and relationship therapy.',
      years_of_experience: 10,
      hourly_rate: 175.50
    }, 'therapist.single@example.com');

    const result = await getAllTherapists();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      license_number: 'LIC789012',
      specialization: 'Family Therapy',
      bio: 'Specializes in family counseling and relationship therapy.',
      years_of_experience: 10,
      hourly_rate: 175.50
    });
    expect(result[0].id).toBeDefined();
    expect(result[0].user_id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return multiple therapists sorted by database order', async () => {
    // Create multiple therapists
    await createTestTherapist({
      license_number: 'LIC111111',
      specialization: 'Child Psychology',
      bio: 'Experienced in working with children and adolescents.',
      years_of_experience: 8,
      hourly_rate: 160.00
    }, 'therapist1@example.com');

    await createTestTherapist({
      license_number: 'LIC222222',
      specialization: 'Marriage Counseling',
      bio: 'Specializes in couples therapy and relationship issues.',
      years_of_experience: 12,
      hourly_rate: 185.75
    }, 'therapist2@example.com');

    await createTestTherapist({
      license_number: 'LIC333333',
      specialization: 'Trauma Therapy',
      bio: 'Expert in EMDR and trauma-focused therapy.',
      years_of_experience: 15,
      hourly_rate: 200.00
    }, 'therapist3@example.com');

    const result = await getAllTherapists();

    expect(result).toHaveLength(3);
    
    // Verify each therapist has correct structure and data types
    result.forEach(therapist => {
      expect(therapist.id).toBeDefined();
      expect(therapist.user_id).toBeDefined();
      expect(typeof therapist.license_number).toBe('string');
      expect(typeof therapist.specialization).toBe('string');
      expect(typeof therapist.years_of_experience).toBe('number');
      expect(typeof therapist.hourly_rate).toBe('number'); // Verify numeric conversion
      expect(therapist.created_at).toBeInstanceOf(Date);
      expect(therapist.updated_at).toBeInstanceOf(Date);
    });

    // Verify specific data
    const licenseNumbers = result.map(t => t.license_number);
    expect(licenseNumbers).toContain('LIC111111');
    expect(licenseNumbers).toContain('LIC222222');
    expect(licenseNumbers).toContain('LIC333333');
  });

  it('should handle therapists with null bio field', async () => {
    await createTestTherapist({
      license_number: 'LIC444444',
      specialization: 'General Therapy',
      bio: null,
      years_of_experience: 3,
      hourly_rate: 125.00
    }, 'therapist4@example.com');

    const result = await getAllTherapists();

    expect(result).toHaveLength(1);
    expect(result[0].bio).toBeNull();
    expect(result[0].license_number).toBe('LIC444444');
    expect(result[0].specialization).toBe('General Therapy');
  });

  it('should correctly convert numeric hourly_rate to number', async () => {
    await createTestTherapist({
      hourly_rate: 299.99
    }, 'therapist5@example.com');

    const result = await getAllTherapists();

    expect(result).toHaveLength(1);
    expect(typeof result[0].hourly_rate).toBe('number');
    expect(result[0].hourly_rate).toBe(299.99);
  });

  it('should include user_id foreign key reference', async () => {
    await createTestTherapist({
      license_number: 'LIC555555'
    }, 'therapist6@example.com');

    const result = await getAllTherapists();

    expect(result).toHaveLength(1);
    expect(result[0].user_id).toBeDefined();
    expect(typeof result[0].user_id).toBe('number');
  });
});