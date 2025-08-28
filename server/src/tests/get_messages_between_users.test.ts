import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, messagesTable } from '../db/schema';
import { type GetMessagesBetweenUsersInput, type CreateUserInput, type CreateMessageInput } from '../schema';
import { getMessagesBetweenUsers } from '../handlers/get_messages_between_users';

// Helper function to create a test user
const createTestUser = async (userData: Partial<CreateUserInput> & { email: string }): Promise<number> => {
  const defaultUserData: CreateUserInput = {
    email: userData.email,
    password: 'password123',
    first_name: 'Test',
    last_name: 'User',
    phone: null,
    role: 'PATIENT'
  };

  const result = await db.insert(usersTable)
    .values({
      ...defaultUserData,
      ...userData,
      password_hash: 'hashed_password'
    })
    .returning()
    .execute();

  return result[0].id;
};

// Helper function to create a test message
const createTestMessage = async (messageData: CreateMessageInput): Promise<number> => {
  const result = await db.insert(messagesTable)
    .values({
      sender_id: messageData.sender_id,
      receiver_id: messageData.receiver_id,
      content: messageData.content
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('getMessagesBetweenUsers', () => {
  let user1Id: number;
  let user2Id: number;
  let user3Id: number;

  beforeEach(async () => {
    await createDB();
    
    // Create test users
    user1Id = await createTestUser({ email: 'user1@test.com', first_name: 'User', last_name: 'One' });
    user2Id = await createTestUser({ email: 'user2@test.com', first_name: 'User', last_name: 'Two' });
    user3Id = await createTestUser({ email: 'user3@test.com', first_name: 'User', last_name: 'Three' });
  });

  afterEach(resetDB);

  it('should return empty array when no messages exist between users', async () => {
    const input: GetMessagesBetweenUsersInput = {
      user1_id: user1Id,
      user2_id: user2Id
    };

    const result = await getMessagesBetweenUsers(input);

    expect(result).toHaveLength(0);
  });

  it('should return messages between two users in both directions', async () => {
    // Create messages in both directions
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user2Id,
      content: 'Hello from user 1'
    });

    await createTestMessage({
      sender_id: user2Id,
      receiver_id: user1Id,
      content: 'Hello back from user 2'
    });

    const input: GetMessagesBetweenUsersInput = {
      user1_id: user1Id,
      user2_id: user2Id
    };

    const result = await getMessagesBetweenUsers(input);

    expect(result).toHaveLength(2);
    expect(result[0].content).toEqual('Hello from user 1');
    expect(result[0].sender_id).toEqual(user1Id);
    expect(result[0].receiver_id).toEqual(user2Id);
    expect(result[1].content).toEqual('Hello back from user 2');
    expect(result[1].sender_id).toEqual(user2Id);
    expect(result[1].receiver_id).toEqual(user1Id);
  });

  it('should return messages ordered by sent_at timestamp', async () => {
    // Create messages with slight delays to ensure different timestamps
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user2Id,
      content: 'First message'
    });

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    await createTestMessage({
      sender_id: user2Id,
      receiver_id: user1Id,
      content: 'Second message'
    });

    await new Promise(resolve => setTimeout(resolve, 10));

    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user2Id,
      content: 'Third message'
    });

    const input: GetMessagesBetweenUsersInput = {
      user1_id: user1Id,
      user2_id: user2Id
    };

    const result = await getMessagesBetweenUsers(input);

    expect(result).toHaveLength(3);
    expect(result[0].content).toEqual('First message');
    expect(result[1].content).toEqual('Second message');
    expect(result[2].content).toEqual('Third message');

    // Verify chronological order
    expect(result[0].sent_at <= result[1].sent_at).toBe(true);
    expect(result[1].sent_at <= result[2].sent_at).toBe(true);
  });

  it('should not return messages involving other users', async () => {
    // Create messages between user1 and user2
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user2Id,
      content: 'Message between 1 and 2'
    });

    // Create messages involving user3 (should not be returned)
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user3Id,
      content: 'Message from 1 to 3'
    });

    await createTestMessage({
      sender_id: user3Id,
      receiver_id: user2Id,
      content: 'Message from 3 to 2'
    });

    const input: GetMessagesBetweenUsersInput = {
      user1_id: user1Id,
      user2_id: user2Id
    };

    const result = await getMessagesBetweenUsers(input);

    expect(result).toHaveLength(1);
    expect(result[0].content).toEqual('Message between 1 and 2');
    expect(result[0].sender_id).toEqual(user1Id);
    expect(result[0].receiver_id).toEqual(user2Id);
  });

  it('should handle same user IDs correctly', async () => {
    // Create a self-message
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user1Id,
      content: 'Self message'
    });

    // Create messages between different users
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user2Id,
      content: 'Message to user 2'
    });

    const input: GetMessagesBetweenUsersInput = {
      user1_id: user1Id,
      user2_id: user1Id
    };

    const result = await getMessagesBetweenUsers(input);

    expect(result).toHaveLength(1);
    expect(result[0].content).toEqual('Self message');
    expect(result[0].sender_id).toEqual(user1Id);
    expect(result[0].receiver_id).toEqual(user1Id);
  });

  it('should include message metadata fields', async () => {
    await createTestMessage({
      sender_id: user1Id,
      receiver_id: user2Id,
      content: 'Test message with metadata'
    });

    const input: GetMessagesBetweenUsersInput = {
      user1_id: user1Id,
      user2_id: user2Id
    };

    const result = await getMessagesBetweenUsers(input);

    expect(result).toHaveLength(1);
    const message = result[0];
    
    expect(message.id).toBeDefined();
    expect(typeof message.id).toBe('number');
    expect(message.sender_id).toEqual(user1Id);
    expect(message.receiver_id).toEqual(user2Id);
    expect(message.content).toEqual('Test message with metadata');
    expect(message.sent_at).toBeInstanceOf(Date);
    expect(message.read_at).toBeNull();
  });
});