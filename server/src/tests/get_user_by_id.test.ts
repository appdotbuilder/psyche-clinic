import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type GetUserByIdInput } from '../schema';
import { getUserById } from '../handlers/get_user_by_id';

// Test user data
const testUser = {
  email: 'test@example.com',
  password_hash: 'hashed_password_123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '+1234567890',
  role: 'PATIENT' as const
};

const secondUser = {
  email: 'jane@example.com',
  password_hash: 'hashed_password_456',
  first_name: 'Jane',
  last_name: 'Smith',
  phone: null,
  role: 'THERAPIST' as const
};

describe('getUserById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user when found', async () => {
    // Insert test user
    const insertResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const userId = insertResult[0].id;

    // Test the handler
    const input: GetUserByIdInput = { id: userId };
    const result = await getUserById(input);

    // Verify the result
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(userId);
    expect(result!.email).toEqual(testUser.email);
    expect(result!.first_name).toEqual(testUser.first_name);
    expect(result!.last_name).toEqual(testUser.last_name);
    expect(result!.phone).toEqual(testUser.phone);
    expect(result!.role).toEqual(testUser.role);
    expect(result!.password_hash).toEqual(testUser.password_hash);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when user not found', async () => {
    // Test with non-existent user ID
    const input: GetUserByIdInput = { id: 999 };
    const result = await getUserById(input);

    expect(result).toBeNull();
  });

  it('should return correct user when multiple users exist', async () => {
    // Insert multiple users
    const insertResult1 = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const insertResult2 = await db.insert(usersTable)
      .values(secondUser)
      .returning()
      .execute();

    const user1Id = insertResult1[0].id;
    const user2Id = insertResult2[0].id;

    // Test retrieving first user
    const input1: GetUserByIdInput = { id: user1Id };
    const result1 = await getUserById(input1);

    expect(result1).not.toBeNull();
    expect(result1!.id).toEqual(user1Id);
    expect(result1!.email).toEqual(testUser.email);
    expect(result1!.first_name).toEqual(testUser.first_name);
    expect(result1!.role).toEqual(testUser.role);

    // Test retrieving second user
    const input2: GetUserByIdInput = { id: user2Id };
    const result2 = await getUserById(input2);

    expect(result2).not.toBeNull();
    expect(result2!.id).toEqual(user2Id);
    expect(result2!.email).toEqual(secondUser.email);
    expect(result2!.first_name).toEqual(secondUser.first_name);
    expect(result2!.role).toEqual(secondUser.role);
    expect(result2!.phone).toBeNull();
  });

  it('should handle user with null phone field', async () => {
    // Insert user with null phone
    const insertResult = await db.insert(usersTable)
      .values(secondUser)
      .returning()
      .execute();

    const userId = insertResult[0].id;

    // Test the handler
    const input: GetUserByIdInput = { id: userId };
    const result = await getUserById(input);

    // Verify the result includes null phone
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(userId);
    expect(result!.phone).toBeNull();
    expect(result!.email).toEqual(secondUser.email);
  });

  it('should handle different user roles correctly', async () => {
    // Insert administrator user
    const adminUser = {
      email: 'admin@example.com',
      password_hash: 'admin_password_hash',
      first_name: 'Admin',
      last_name: 'User',
      phone: '+9876543210',
      role: 'ADMINISTRATOR' as const
    };

    const insertResult = await db.insert(usersTable)
      .values(adminUser)
      .returning()
      .execute();

    const userId = insertResult[0].id;

    // Test the handler
    const input: GetUserByIdInput = { id: userId };
    const result = await getUserById(input);

    // Verify the result
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(userId);
    expect(result!.role).toEqual('ADMINISTRATOR');
    expect(result!.first_name).toEqual(adminUser.first_name);
  });

  it('should return null for zero and negative IDs', async () => {
    // Test with zero ID
    const zeroInput: GetUserByIdInput = { id: 0 };
    const zeroResult = await getUserById(zeroInput);
    expect(zeroResult).toBeNull();

    // Test with negative ID
    const negativeInput: GetUserByIdInput = { id: -1 };
    const negativeResult = await getUserById(negativeInput);
    expect(negativeResult).toBeNull();
  });
});