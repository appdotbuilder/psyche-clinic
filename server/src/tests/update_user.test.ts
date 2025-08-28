import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UpdateUserInput } from '../schema';
import { updateUser } from '../handlers/update_user';
import { eq } from 'drizzle-orm';

describe('updateUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create a test user
  const createTestUser = async () => {
    const result = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password_placeholder',
        first_name: 'John',
        last_name: 'Doe',
        phone: '123-456-7890',
        role: 'PATIENT'
      })
      .returning()
      .execute();

    return result[0];
  };

  it('should update user email', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id,
      email: 'newemail@example.com'
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(user.id);
    expect(result.email).toEqual('newemail@example.com');
    expect(result.first_name).toEqual('John'); // Unchanged
    expect(result.last_name).toEqual('Doe'); // Unchanged
    expect(result.phone).toEqual('123-456-7890'); // Unchanged
    expect(result.role).toEqual('PATIENT'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(user.updated_at.getTime());
  });

  it('should update user name fields', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id,
      first_name: 'Jane',
      last_name: 'Smith'
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(user.id);
    expect(result.email).toEqual('test@example.com'); // Unchanged
    expect(result.first_name).toEqual('Jane');
    expect(result.last_name).toEqual('Smith');
    expect(result.phone).toEqual('123-456-7890'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(user.updated_at.getTime());
  });

  it('should update phone number', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id,
      phone: '987-654-3210'
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(user.id);
    expect(result.phone).toEqual('987-654-3210');
    expect(result.email).toEqual('test@example.com'); // Unchanged
    expect(result.first_name).toEqual('John'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should set phone to null', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id,
      phone: null
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(user.id);
    expect(result.phone).toBeNull();
    expect(result.email).toEqual('test@example.com'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update multiple fields at once', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id,
      email: 'updated@example.com',
      first_name: 'Updated',
      last_name: 'User',
      phone: '555-123-4567'
    };

    const result = await updateUser(updateInput);

    expect(result.id).toEqual(user.id);
    expect(result.email).toEqual('updated@example.com');
    expect(result.first_name).toEqual('Updated');
    expect(result.last_name).toEqual('User');
    expect(result.phone).toEqual('555-123-4567');
    expect(result.role).toEqual('PATIENT'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(user.updated_at.getTime());
  });

  it('should persist changes to database', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id,
      email: 'persisted@example.com',
      first_name: 'Persisted'
    };

    await updateUser(updateInput);

    // Query database directly to verify changes were persisted
    const persistedUser = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, user.id))
      .execute();

    expect(persistedUser).toHaveLength(1);
    expect(persistedUser[0].email).toEqual('persisted@example.com');
    expect(persistedUser[0].first_name).toEqual('Persisted');
    expect(persistedUser[0].last_name).toEqual('Doe'); // Unchanged
    expect(persistedUser[0].updated_at).toBeInstanceOf(Date);
    expect(persistedUser[0].updated_at.getTime()).toBeGreaterThan(user.updated_at.getTime());
  });

  it('should throw error when user does not exist', async () => {
    const updateInput: UpdateUserInput = {
      id: 99999, // Non-existent ID
      email: 'nonexistent@example.com'
    };

    expect(updateUser(updateInput)).rejects.toThrow(/User with id 99999 not found/i);
  });

  it('should handle update with only ID provided', async () => {
    const user = await createTestUser();
    
    const updateInput: UpdateUserInput = {
      id: user.id
    };

    const result = await updateUser(updateInput);

    // All original values should remain unchanged except updated_at
    expect(result.id).toEqual(user.id);
    expect(result.email).toEqual(user.email);
    expect(result.first_name).toEqual(user.first_name);
    expect(result.last_name).toEqual(user.last_name);
    expect(result.phone).toEqual(user.phone);
    expect(result.role).toEqual(user.role);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(user.updated_at.getTime());
  });

  it('should handle email uniqueness constraint violation', async () => {
    // Create two users
    const user1 = await createTestUser();
    
    const user2 = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        password_hash: 'hashed_password_placeholder',
        first_name: 'User',
        last_name: 'Two',
        role: 'THERAPIST'
      })
      .returning()
      .execute();

    // Try to update user2 with user1's email
    const updateInput: UpdateUserInput = {
      id: user2[0].id,
      email: user1.email // This should cause a unique constraint violation
    };

    expect(updateUser(updateInput)).rejects.toThrow();
  });
});