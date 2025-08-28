import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { getAllUsers } from '../handlers/get_all_users';

// Test user inputs
const testUser1: CreateUserInput = {
  email: 'patient@example.com',
  password: 'password123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '555-0123',
  role: 'PATIENT'
};

const testUser2: CreateUserInput = {
  email: 'therapist@example.com',
  password: 'password456',
  first_name: 'Jane',
  last_name: 'Smith',
  phone: null,
  role: 'THERAPIST'
};

const testUser3: CreateUserInput = {
  email: 'admin@example.com',
  password: 'adminpass789',
  first_name: 'Admin',
  last_name: 'User',
  phone: '555-9999',
  role: 'ADMINISTRATOR'
};

describe('getAllUsers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no users exist', async () => {
    const result = await getAllUsers();
    
    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return all users when users exist', async () => {
    // Create test users first
    const testPasswordHash = 'hashed_password_for_testing';

    await db.insert(usersTable)
      .values([
        {
          email: testUser1.email,
          password_hash: testPasswordHash,
          first_name: testUser1.first_name,
          last_name: testUser1.last_name,
          phone: testUser1.phone,
          role: testUser1.role
        },
        {
          email: testUser2.email,
          password_hash: testPasswordHash,
          first_name: testUser2.first_name,
          last_name: testUser2.last_name,
          phone: testUser2.phone,
          role: testUser2.role
        },
        {
          email: testUser3.email,
          password_hash: testPasswordHash,
          first_name: testUser3.first_name,
          last_name: testUser3.last_name,
          phone: testUser3.phone,
          role: testUser3.role
        }
      ])
      .execute();

    const result = await getAllUsers();

    // Verify we get all users back
    expect(result).toHaveLength(3);
    expect(Array.isArray(result)).toBe(true);

    // Verify all users are returned with correct structure
    result.forEach(user => {
      expect(user.id).toBeDefined();
      expect(typeof user.id).toBe('number');
      expect(user.email).toBeDefined();
      expect(typeof user.email).toBe('string');
      expect(user.password_hash).toBeDefined();
      expect(typeof user.password_hash).toBe('string');
      expect(user.first_name).toBeDefined();
      expect(typeof user.first_name).toBe('string');
      expect(user.last_name).toBeDefined();
      expect(typeof user.last_name).toBe('string');
      expect(user.role).toBeDefined();
      expect(['PATIENT', 'THERAPIST', 'ADMINISTRATOR']).toContain(user.role);
      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);
      // phone can be null or string
      if (user.phone !== null) {
        expect(typeof user.phone).toBe('string');
      }
    });

    // Verify specific users are present
    const emails = result.map(u => u.email);
    expect(emails).toContain('patient@example.com');
    expect(emails).toContain('therapist@example.com');
    expect(emails).toContain('admin@example.com');
  });

  it('should return users with correct role types', async () => {
    // Create one user of each role type
    const testPasswordHash = 'hashed_password_for_testing';
    
    await db.insert(usersTable)
      .values([
        {
          email: testUser1.email,
          password_hash: testPasswordHash,
          first_name: testUser1.first_name,
          last_name: testUser1.last_name,
          phone: testUser1.phone,
          role: testUser1.role
        },
        {
          email: testUser2.email,
          password_hash: testPasswordHash,
          first_name: testUser2.first_name,
          last_name: testUser2.last_name,
          phone: testUser2.phone,
          role: testUser2.role
        },
        {
          email: testUser3.email,
          password_hash: testPasswordHash,
          first_name: testUser3.first_name,
          last_name: testUser3.last_name,
          phone: testUser3.phone,
          role: testUser3.role
        }
      ])
      .execute();

    const result = await getAllUsers();

    // Verify all role types are present
    const roles = result.map(u => u.role);
    expect(roles).toContain('PATIENT');
    expect(roles).toContain('THERAPIST');
    expect(roles).toContain('ADMINISTRATOR');
    
    // Verify each role appears exactly once
    expect(roles.filter(r => r === 'PATIENT')).toHaveLength(1);
    expect(roles.filter(r => r === 'THERAPIST')).toHaveLength(1);
    expect(roles.filter(r => r === 'ADMINISTRATOR')).toHaveLength(1);
  });

  it('should handle users with null phone numbers', async () => {
    // Create user with null phone
    const testPasswordHash = 'hashed_password_for_testing';
    
    await db.insert(usersTable)
      .values({
        email: testUser2.email,
        password_hash: testPasswordHash,
        first_name: testUser2.first_name,
        last_name: testUser2.last_name,
        phone: null, // Explicitly null
        role: testUser2.role
      })
      .execute();

    const result = await getAllUsers();

    expect(result).toHaveLength(1);
    expect(result[0].phone).toBeNull();
    expect(result[0].email).toBe(testUser2.email);
  });

  it('should return users ordered by database insertion order', async () => {
    // Create users with specific order
    const testPasswordHash = 'hashed_password_for_testing';
    
    // Insert users one by one to ensure order
    await db.insert(usersTable)
      .values({
        email: 'first@example.com',
        password_hash: testPasswordHash,
        first_name: 'First',
        last_name: 'User',
        phone: '555-0001',
        role: 'PATIENT'
      })
      .execute();

    await db.insert(usersTable)
      .values({
        email: 'second@example.com',
        password_hash: testPasswordHash,
        first_name: 'Second',
        last_name: 'User',
        phone: '555-0002',
        role: 'THERAPIST'
      })
      .execute();

    const result = await getAllUsers();

    expect(result).toHaveLength(2);
    // Users should be returned in order by their IDs (insertion order)
    expect(result[0].id).toBeLessThan(result[1].id);
    expect(result[0].email).toBe('first@example.com');
    expect(result[1].email).toBe('second@example.com');
  });
});