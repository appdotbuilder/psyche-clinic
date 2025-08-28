import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Test input for patient user
const testPatientInput: CreateUserInput = {
  email: 'patient@example.com',
  password: 'securePassword123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '+1234567890',
  role: 'PATIENT'
};

// Test input for therapist user
const testTherapistInput: CreateUserInput = {
  email: 'therapist@example.com',
  password: 'therapistPass456',
  first_name: 'Dr. Jane',
  last_name: 'Smith',
  phone: null,
  role: 'THERAPIST'
};

// Test input for administrator user
const testAdminInput: CreateUserInput = {
  email: 'admin@clinic.com',
  password: 'adminSecure789',
  first_name: 'Admin',
  last_name: 'User',
  role: 'ADMINISTRATOR'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a patient user with all fields', async () => {
    const result = await createUser(testPatientInput);

    // Verify returned user data
    expect(result.email).toEqual('patient@example.com');
    expect(result.first_name).toEqual('John');
    expect(result.last_name).toEqual('Doe');
    expect(result.phone).toEqual('+1234567890');
    expect(result.role).toEqual('PATIENT');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    
    // Verify password is hashed (not the original)
    expect(result.password_hash).toBeDefined();
    expect(result.password_hash).not.toEqual('securePassword123');
    expect(result.password_hash.length).toBeGreaterThan(20);
  });

  it('should create a therapist user with null phone', async () => {
    const result = await createUser(testTherapistInput);

    expect(result.email).toEqual('therapist@example.com');
    expect(result.first_name).toEqual('Dr. Jane');
    expect(result.last_name).toEqual('Smith');
    expect(result.phone).toBeNull();
    expect(result.role).toEqual('THERAPIST');
    expect(result.id).toBeDefined();
    expect(result.password_hash).toBeDefined();
  });

  it('should create an administrator user without phone field', async () => {
    const result = await createUser(testAdminInput);

    expect(result.email).toEqual('admin@clinic.com');
    expect(result.first_name).toEqual('Admin');
    expect(result.last_name).toEqual('User');
    expect(result.phone).toBeNull(); // Should default to null when not provided
    expect(result.role).toEqual('ADMINISTRATOR');
    expect(result.id).toBeDefined();
    expect(result.password_hash).toBeDefined();
  });

  it('should save user to database correctly', async () => {
    const result = await createUser(testPatientInput);

    // Query database to verify user was saved
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    const savedUser = users[0];
    
    expect(savedUser.email).toEqual('patient@example.com');
    expect(savedUser.first_name).toEqual('John');
    expect(savedUser.last_name).toEqual('Doe');
    expect(savedUser.phone).toEqual('+1234567890');
    expect(savedUser.role).toEqual('PATIENT');
    expect(savedUser.password_hash).toBeDefined();
    expect(savedUser.password_hash).not.toEqual('securePassword123');
    expect(savedUser.created_at).toBeInstanceOf(Date);
    expect(savedUser.updated_at).toBeInstanceOf(Date);
  });

  it('should hash passwords correctly', async () => {
    const result = await createUser(testPatientInput);

    // Verify password was hashed using Bun's password verification
    const isValidPassword = await Bun.password.verify(
      'securePassword123',
      result.password_hash
    );
    expect(isValidPassword).toBe(true);

    // Verify wrong password doesn't match
    const isInvalidPassword = await Bun.password.verify(
      'wrongPassword',
      result.password_hash
    );
    expect(isInvalidPassword).toBe(false);
  });

  it('should enforce unique email constraint', async () => {
    // Create first user
    await createUser(testPatientInput);

    // Attempt to create second user with same email
    const duplicateEmailInput: CreateUserInput = {
      ...testTherapistInput,
      email: 'patient@example.com' // Same email as first user
    };

    await expect(createUser(duplicateEmailInput)).rejects.toThrow(/unique/i);
  });

  it('should create multiple users with different emails', async () => {
    const user1 = await createUser(testPatientInput);
    const user2 = await createUser(testTherapistInput);
    const user3 = await createUser(testAdminInput);

    // Verify all users have different IDs and emails
    expect(user1.id).not.toEqual(user2.id);
    expect(user1.id).not.toEqual(user3.id);
    expect(user2.id).not.toEqual(user3.id);
    
    expect(user1.email).toEqual('patient@example.com');
    expect(user2.email).toEqual('therapist@example.com');
    expect(user3.email).toEqual('admin@clinic.com');
    
    // Verify all users exist in database
    const allUsers = await db.select()
      .from(usersTable)
      .execute();
    
    expect(allUsers).toHaveLength(3);
  });
});