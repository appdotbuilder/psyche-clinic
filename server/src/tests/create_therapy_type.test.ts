import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { therapyTypesTable } from '../db/schema';
import { type CreateTherapyTypeInput } from '../schema';
import { createTherapyType } from '../handlers/create_therapy_type';
import { eq, gte, like } from 'drizzle-orm';

// Simple test input
const testInput: CreateTherapyTypeInput = {
  name: 'Cognitive Behavioral Therapy',
  description: 'A form of psychotherapy that focuses on changing negative thought patterns',
  duration_minutes: 60
};

describe('createTherapyType', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a therapy type with all fields', async () => {
    const result = await createTherapyType(testInput);

    // Basic field validation
    expect(result.name).toEqual('Cognitive Behavioral Therapy');
    expect(result.description).toEqual('A form of psychotherapy that focuses on changing negative thought patterns');
    expect(result.duration_minutes).toEqual(60);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a therapy type without optional description', async () => {
    const inputWithoutDescription: CreateTherapyTypeInput = {
      name: 'Group Therapy',
      duration_minutes: 90
    };

    const result = await createTherapyType(inputWithoutDescription);

    expect(result.name).toEqual('Group Therapy');
    expect(result.description).toBeNull();
    expect(result.duration_minutes).toEqual(90);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save therapy type to database', async () => {
    const result = await createTherapyType(testInput);

    // Query the database to verify the therapy type was saved
    const therapyTypes = await db.select()
      .from(therapyTypesTable)
      .where(eq(therapyTypesTable.id, result.id))
      .execute();

    expect(therapyTypes).toHaveLength(1);
    expect(therapyTypes[0].name).toEqual('Cognitive Behavioral Therapy');
    expect(therapyTypes[0].description).toEqual('A form of psychotherapy that focuses on changing negative thought patterns');
    expect(therapyTypes[0].duration_minutes).toEqual(60);
    expect(therapyTypes[0].created_at).toBeInstanceOf(Date);
    expect(therapyTypes[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle different duration values correctly', async () => {
    const shortTherapyInput: CreateTherapyTypeInput = {
      name: 'Brief Consultation',
      description: 'Quick consultation session',
      duration_minutes: 30
    };

    const longTherapyInput: CreateTherapyTypeInput = {
      name: 'Extended Session',
      description: 'Extended therapeutic session',
      duration_minutes: 120
    };

    const shortResult = await createTherapyType(shortTherapyInput);
    const longResult = await createTherapyType(longTherapyInput);

    expect(shortResult.duration_minutes).toEqual(30);
    expect(longResult.duration_minutes).toEqual(120);

    // Verify both are saved to database
    const allTherapyTypes = await db.select()
      .from(therapyTypesTable)
      .where(gte(therapyTypesTable.id, shortResult.id))
      .execute();

    expect(allTherapyTypes.length).toBeGreaterThanOrEqual(2);
  });

  it('should query therapy types by name pattern correctly', async () => {
    // Create multiple therapy types
    await createTherapyType({
      name: 'Individual Therapy',
      description: 'One-on-one therapy session',
      duration_minutes: 50
    });

    await createTherapyType({
      name: 'Family Therapy',
      description: 'Therapy session with family members',
      duration_minutes: 75
    });

    await createTherapyType({
      name: 'Art Therapy',
      description: 'Creative expression therapy',
      duration_minutes: 60
    });

    // Query for therapy types containing 'Therapy'
    const therapyTypes = await db.select()
      .from(therapyTypesTable)
      .where(like(therapyTypesTable.name, '%Therapy%'))
      .execute();

    expect(therapyTypes.length).toBeGreaterThanOrEqual(3);
    therapyTypes.forEach(therapyType => {
      expect(therapyType.name).toMatch(/Therapy/);
      expect(therapyType.created_at).toBeInstanceOf(Date);
      expect(therapyType.updated_at).toBeInstanceOf(Date);
      expect(therapyType.duration_minutes).toBeGreaterThan(0);
    });
  });

  it('should create therapy types with explicit null description', async () => {
    const inputWithNullDescription: CreateTherapyTypeInput = {
      name: 'Basic Session',
      description: null,
      duration_minutes: 45
    };

    const result = await createTherapyType(inputWithNullDescription);

    expect(result.name).toEqual('Basic Session');
    expect(result.description).toBeNull();
    expect(result.duration_minutes).toEqual(45);

    // Verify in database
    const therapyTypes = await db.select()
      .from(therapyTypesTable)
      .where(eq(therapyTypesTable.id, result.id))
      .execute();

    expect(therapyTypes[0].description).toBeNull();
  });
});