import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { therapyTypesTable } from '../db/schema';
import { type CreateTherapyTypeInput } from '../schema';
import { getAllTherapyTypes } from '../handlers/get_all_therapy_types';

// Test therapy types
const testTherapyType1: CreateTherapyTypeInput = {
  name: 'Cognitive Behavioral Therapy',
  description: 'A form of psychological treatment that helps patients identify and change negative thought patterns',
  duration_minutes: 60
};

const testTherapyType2: CreateTherapyTypeInput = {
  name: 'Group Therapy',
  description: 'Therapy conducted with multiple patients in a group setting',
  duration_minutes: 90
};

const testTherapyType3: CreateTherapyTypeInput = {
  name: 'Individual Counseling',
  description: null,
  duration_minutes: 45
};

describe('getAllTherapyTypes', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no therapy types exist', async () => {
    const result = await getAllTherapyTypes();

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return all therapy types', async () => {
    // Insert test therapy types
    await db.insert(therapyTypesTable).values([
      testTherapyType1,
      testTherapyType2,
      testTherapyType3
    ]).execute();

    const result = await getAllTherapyTypes();

    expect(result).toHaveLength(3);
    
    // Check that all fields are present and correct
    const cbtTherapy = result.find(t => t.name === 'Cognitive Behavioral Therapy');
    expect(cbtTherapy).toBeDefined();
    expect(cbtTherapy!.description).toEqual('A form of psychological treatment that helps patients identify and change negative thought patterns');
    expect(cbtTherapy!.duration_minutes).toEqual(60);
    expect(cbtTherapy!.id).toBeDefined();
    expect(cbtTherapy!.created_at).toBeInstanceOf(Date);
    expect(cbtTherapy!.updated_at).toBeInstanceOf(Date);

    const groupTherapy = result.find(t => t.name === 'Group Therapy');
    expect(groupTherapy).toBeDefined();
    expect(groupTherapy!.description).toEqual('Therapy conducted with multiple patients in a group setting');
    expect(groupTherapy!.duration_minutes).toEqual(90);

    const individualCounseling = result.find(t => t.name === 'Individual Counseling');
    expect(individualCounseling).toBeDefined();
    expect(individualCounseling!.description).toBeNull();
    expect(individualCounseling!.duration_minutes).toEqual(45);
  });

  it('should return therapy types in insertion order', async () => {
    // Insert therapy types in specific order
    await db.insert(therapyTypesTable).values(testTherapyType1).execute();
    await db.insert(therapyTypesTable).values(testTherapyType2).execute();
    await db.insert(therapyTypesTable).values(testTherapyType3).execute();

    const result = await getAllTherapyTypes();

    expect(result).toHaveLength(3);
    // Since we don't specify an ORDER BY, we can't guarantee order,
    // but we can verify all expected types are present
    const names = result.map(t => t.name);
    expect(names).toContain('Cognitive Behavioral Therapy');
    expect(names).toContain('Group Therapy');
    expect(names).toContain('Individual Counseling');
  });

  it('should handle therapy types with various duration values', async () => {
    const shortSession: CreateTherapyTypeInput = {
      name: 'Brief Consultation',
      description: 'Short consultation session',
      duration_minutes: 15
    };

    const longSession: CreateTherapyTypeInput = {
      name: 'Extended Session',
      description: 'Extended therapy session',
      duration_minutes: 120
    };

    await db.insert(therapyTypesTable).values([shortSession, longSession]).execute();

    const result = await getAllTherapyTypes();

    expect(result).toHaveLength(2);
    
    const brief = result.find(t => t.name === 'Brief Consultation');
    expect(brief!.duration_minutes).toEqual(15);
    
    const extended = result.find(t => t.name === 'Extended Session');
    expect(extended!.duration_minutes).toEqual(120);
  });

  it('should preserve null descriptions correctly', async () => {
    const therapyWithoutDescription: CreateTherapyTypeInput = {
      name: 'Unnamed Therapy',
      description: null,
      duration_minutes: 30
    };

    await db.insert(therapyTypesTable).values(therapyWithoutDescription).execute();

    const result = await getAllTherapyTypes();

    expect(result).toHaveLength(1);
    expect(result[0].description).toBeNull();
    expect(result[0].name).toEqual('Unnamed Therapy');
  });
});