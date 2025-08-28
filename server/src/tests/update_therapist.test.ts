import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable } from '../db/schema';
import { type UpdateTherapistInput, type CreateUserInput, type CreateTherapistInput } from '../schema';
import { updateTherapist } from '../handlers/update_therapist';
import { eq } from 'drizzle-orm';
// Helper function to create a user
const createTestUser = async (): Promise<number> => {
  const userInput: CreateUserInput = {
    email: 'therapist@example.com',
    password: 'password123',
    first_name: 'John',
    last_name: 'Doe',
    role: 'THERAPIST'
  };

  const result = await db.insert(usersTable)
    .values({
      email: userInput.email,
      password_hash: 'hashed_password_123', // Simple hash for testing
      first_name: userInput.first_name,
      last_name: userInput.last_name,
      phone: userInput.phone || null,
      role: userInput.role
    })
    .returning()
    .execute();

  return result[0].id;
};

// Helper function to create a therapist
const createTestTherapist = async (userId: number): Promise<number> => {
  const therapistInput: CreateTherapistInput = {
    user_id: userId,
    license_number: 'LIC123456',
    specialization: 'Clinical Psychology',
    bio: 'Experienced therapist',
    years_of_experience: 5,
    hourly_rate: 120.00
  };

  const result = await db.insert(therapistsTable)
    .values({
      user_id: therapistInput.user_id,
      license_number: therapistInput.license_number,
      specialization: therapistInput.specialization,
      bio: therapistInput.bio || null,
      years_of_experience: therapistInput.years_of_experience,
      hourly_rate: therapistInput.hourly_rate.toString()
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('updateTherapist', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update therapist license number', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      license_number: 'NEW123789'
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.license_number).toEqual('NEW123789');
    expect(result.specialization).toEqual('Clinical Psychology'); // Should remain unchanged
    expect(result.hourly_rate).toEqual(120.00);
    expect(typeof result.hourly_rate).toBe('number');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update therapist specialization', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      specialization: 'Cognitive Behavioral Therapy'
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.specialization).toEqual('Cognitive Behavioral Therapy');
    expect(result.license_number).toEqual('LIC123456'); // Should remain unchanged
    expect(result.hourly_rate).toEqual(120.00);
  });

  it('should update therapist bio', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      bio: 'Updated professional bio with new information'
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.bio).toEqual('Updated professional bio with new information');
    expect(result.specialization).toEqual('Clinical Psychology'); // Should remain unchanged
  });

  it('should update therapist years of experience', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      years_of_experience: 10
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.years_of_experience).toEqual(10);
    expect(result.specialization).toEqual('Clinical Psychology'); // Should remain unchanged
  });

  it('should update therapist hourly rate', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      hourly_rate: 150.75
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.hourly_rate).toEqual(150.75);
    expect(typeof result.hourly_rate).toBe('number');
    expect(result.specialization).toEqual('Clinical Psychology'); // Should remain unchanged
  });

  it('should update multiple fields at once', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      license_number: 'MULTI456',
      specialization: 'Family Therapy',
      bio: 'Updated bio for family therapy specialist',
      years_of_experience: 8,
      hourly_rate: 135.50
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.license_number).toEqual('MULTI456');
    expect(result.specialization).toEqual('Family Therapy');
    expect(result.bio).toEqual('Updated bio for family therapy specialist');
    expect(result.years_of_experience).toEqual(8);
    expect(result.hourly_rate).toEqual(135.50);
    expect(typeof result.hourly_rate).toBe('number');
  });

  it('should set bio to null when explicitly provided', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      bio: null
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.bio).toBeNull();
    expect(result.specialization).toEqual('Clinical Psychology'); // Should remain unchanged
  });

  it('should save changes to database', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      specialization: 'Art Therapy',
      hourly_rate: 110.25
    };

    await updateTherapist(updateInput);

    // Query database to verify changes were persisted
    const therapists = await db.select()
      .from(therapistsTable)
      .where(eq(therapistsTable.id, therapistId))
      .execute();

    expect(therapists).toHaveLength(1);
    const savedTherapist = therapists[0];
    expect(savedTherapist.specialization).toEqual('Art Therapy');
    expect(parseFloat(savedTherapist.hourly_rate)).toEqual(110.25);
    expect(savedTherapist.license_number).toEqual('LIC123456'); // Should remain unchanged
    expect(savedTherapist.updated_at).toBeInstanceOf(Date);
  });

  it('should throw error when therapist not found', async () => {
    const updateInput: UpdateTherapistInput = {
      id: 99999, // Non-existent ID
      specialization: 'Does Not Matter'
    };

    await expect(updateTherapist(updateInput)).rejects.toThrow(/Therapist with id 99999 not found/i);
  });

  it('should handle zero values for numeric fields', async () => {
    const userId = await createTestUser();
    const therapistId = await createTestTherapist(userId);

    const updateInput: UpdateTherapistInput = {
      id: therapistId,
      years_of_experience: 0,
      hourly_rate: 75.00
    };

    const result = await updateTherapist(updateInput);

    expect(result.id).toEqual(therapistId);
    expect(result.years_of_experience).toEqual(0);
    expect(result.hourly_rate).toEqual(75.00);
    expect(typeof result.hourly_rate).toBe('number');
  });
});