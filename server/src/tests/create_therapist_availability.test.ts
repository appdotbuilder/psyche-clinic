import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, therapistsTable, therapistAvailabilityTable } from '../db/schema';
import { type CreateTherapistAvailabilityInput } from '../schema';
import { createTherapistAvailability } from '../handlers/create_therapist_availability';
import { eq } from 'drizzle-orm';

describe('createTherapistAvailability', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let therapistId: number;

  beforeEach(async () => {
    // Create prerequisite user and therapist
    const userResult = await db.insert(usersTable)
      .values({
        email: 'therapist@test.com',
        password_hash: 'hashedpassword',
        first_name: 'John',
        last_name: 'Doe',
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    const therapistResult = await db.insert(therapistsTable)
      .values({
        user_id: userResult[0].id,
        license_number: 'LIC123456',
        specialization: 'Cognitive Behavioral Therapy',
        years_of_experience: 5,
        hourly_rate: '120.00'
      })
      .returning()
      .execute();

    therapistId = therapistResult[0].id;
  });

  it('should create therapist availability', async () => {
    const testInput: CreateTherapistAvailabilityInput = {
      therapist_id: therapistId,
      day_of_week: 1, // Monday
      start_time: '09:00',
      end_time: '17:00'
    };

    const result = await createTherapistAvailability(testInput);

    // Basic field validation
    expect(result.therapist_id).toEqual(therapistId);
    expect(result.day_of_week).toEqual(1);
    expect(result.start_time).toEqual('09:00');
    expect(result.end_time).toEqual('17:00');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save availability to database', async () => {
    const testInput: CreateTherapistAvailabilityInput = {
      therapist_id: therapistId,
      day_of_week: 2, // Tuesday
      start_time: '10:00',
      end_time: '18:00'
    };

    const result = await createTherapistAvailability(testInput);

    // Query using proper drizzle syntax
    const availabilities = await db.select()
      .from(therapistAvailabilityTable)
      .where(eq(therapistAvailabilityTable.id, result.id))
      .execute();

    expect(availabilities).toHaveLength(1);
    expect(availabilities[0].therapist_id).toEqual(therapistId);
    expect(availabilities[0].day_of_week).toEqual(2);
    expect(availabilities[0].start_time).toEqual('10:00');
    expect(availabilities[0].end_time).toEqual('18:00');
    expect(availabilities[0].created_at).toBeInstanceOf(Date);
    expect(availabilities[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle weekend availability', async () => {
    const testInput: CreateTherapistAvailabilityInput = {
      therapist_id: therapistId,
      day_of_week: 0, // Sunday
      start_time: '12:00',
      end_time: '16:00'
    };

    const result = await createTherapistAvailability(testInput);

    expect(result.day_of_week).toEqual(0);
    expect(result.start_time).toEqual('12:00');
    expect(result.end_time).toEqual('16:00');
  });

  it('should handle multiple time slots for same therapist', async () => {
    const morningSlot: CreateTherapistAvailabilityInput = {
      therapist_id: therapistId,
      day_of_week: 3, // Wednesday
      start_time: '09:00',
      end_time: '12:00'
    };

    const afternoonSlot: CreateTherapistAvailabilityInput = {
      therapist_id: therapistId,
      day_of_week: 3, // Wednesday
      start_time: '14:00',
      end_time: '18:00'
    };

    const morningResult = await createTherapistAvailability(morningSlot);
    const afternoonResult = await createTherapistAvailability(afternoonSlot);

    // Both slots should be created successfully
    expect(morningResult.id).not.toEqual(afternoonResult.id);
    expect(morningResult.day_of_week).toEqual(3);
    expect(afternoonResult.day_of_week).toEqual(3);
    expect(morningResult.start_time).toEqual('09:00');
    expect(afternoonResult.start_time).toEqual('14:00');

    // Verify both are in database
    const availabilities = await db.select()
      .from(therapistAvailabilityTable)
      .where(eq(therapistAvailabilityTable.therapist_id, therapistId))
      .execute();

    expect(availabilities).toHaveLength(2);
  });

  it('should throw error for non-existent therapist', async () => {
    const testInput: CreateTherapistAvailabilityInput = {
      therapist_id: 99999, // Non-existent therapist
      day_of_week: 4, // Thursday
      start_time: '09:00',
      end_time: '17:00'
    };

    await expect(createTherapistAvailability(testInput)).rejects.toThrow(/violates foreign key constraint/i);
  });

  it('should handle edge case day values', async () => {
    // Test Saturday (day 6)
    const saturdayInput: CreateTherapistAvailabilityInput = {
      therapist_id: therapistId,
      day_of_week: 6, // Saturday
      start_time: '08:00',
      end_time: '20:00'
    };

    const result = await createTherapistAvailability(saturdayInput);

    expect(result.day_of_week).toEqual(6);
    expect(result.start_time).toEqual('08:00');
    expect(result.end_time).toEqual('20:00');
  });
});