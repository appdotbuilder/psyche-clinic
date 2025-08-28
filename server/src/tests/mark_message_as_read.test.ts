import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, messagesTable } from '../db/schema';
import { type MarkMessageAsReadInput, type CreateUserInput, type CreateMessageInput } from '../schema';
import { markMessageAsRead } from '../handlers/mark_message_as_read';
import { eq } from 'drizzle-orm';

// Test data
const testUser1: CreateUserInput = {
  email: 'sender@example.com',
  password: 'password123',
  first_name: 'John',
  last_name: 'Doe',
  phone: '+1234567890',
  role: 'PATIENT'
};

const testUser2: CreateUserInput = {
  email: 'receiver@example.com',
  password: 'password456',
  first_name: 'Jane',
  last_name: 'Smith',
  phone: '+0987654321',
  role: 'THERAPIST'
};

describe('markMessageAsRead', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should mark an unread message as read', async () => {
    // Create test users
    const user1Result = await db.insert(usersTable)
      .values({
        ...testUser1,
        password_hash: 'hashed_password_1'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        ...testUser2,
        password_hash: 'hashed_password_2'
      })
      .returning()
      .execute();

    const sender = user1Result[0];
    const receiver = user2Result[0];

    // Create test message (initially unread)
    const messageInput: CreateMessageInput = {
      sender_id: sender.id,
      receiver_id: receiver.id,
      content: 'Test message content'
    };

    const messageResult = await db.insert(messagesTable)
      .values(messageInput)
      .returning()
      .execute();

    const originalMessage = messageResult[0];
    
    // Verify message is initially unread
    expect(originalMessage.read_at).toBeNull();

    // Mark message as read
    const markInput: MarkMessageAsReadInput = {
      message_id: originalMessage.id
    };

    const result = await markMessageAsRead(markInput);

    // Verify response
    expect(result.id).toEqual(originalMessage.id);
    expect(result.sender_id).toEqual(sender.id);
    expect(result.receiver_id).toEqual(receiver.id);
    expect(result.content).toEqual('Test message content');
    expect(result.sent_at).toBeInstanceOf(Date);
    expect(result.read_at).toBeInstanceOf(Date);
    expect(result.read_at).not.toBeNull();
  });

  it('should update the message in database with read timestamp', async () => {
    // Create test users
    const user1Result = await db.insert(usersTable)
      .values({
        ...testUser1,
        password_hash: 'hashed_password_1'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        ...testUser2,
        password_hash: 'hashed_password_2'
      })
      .returning()
      .execute();

    const sender = user1Result[0];
    const receiver = user2Result[0];

    // Create test message
    const messageInput: CreateMessageInput = {
      sender_id: sender.id,
      receiver_id: receiver.id,
      content: 'Another test message'
    };

    const messageResult = await db.insert(messagesTable)
      .values(messageInput)
      .returning()
      .execute();

    const originalMessage = messageResult[0];

    // Mark message as read
    const markInput: MarkMessageAsReadInput = {
      message_id: originalMessage.id
    };

    const beforeTimestamp = new Date();
    await markMessageAsRead(markInput);
    const afterTimestamp = new Date();

    // Query the database to verify the update
    const updatedMessages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, originalMessage.id))
      .execute();

    expect(updatedMessages).toHaveLength(1);
    const updatedMessage = updatedMessages[0];
    
    expect(updatedMessage.read_at).toBeInstanceOf(Date);
    expect(updatedMessage.read_at).not.toBeNull();
    
    // Verify the timestamp is reasonable (between before and after our operation)
    if (updatedMessage.read_at) {
      expect(updatedMessage.read_at >= beforeTimestamp).toBe(true);
      expect(updatedMessage.read_at <= afterTimestamp).toBe(true);
    }
    
    // Other fields should remain unchanged
    expect(updatedMessage.id).toEqual(originalMessage.id);
    expect(updatedMessage.sender_id).toEqual(originalMessage.sender_id);
    expect(updatedMessage.receiver_id).toEqual(originalMessage.receiver_id);
    expect(updatedMessage.content).toEqual(originalMessage.content);
  });

  it('should handle marking an already read message as read again', async () => {
    // Create test users
    const user1Result = await db.insert(usersTable)
      .values({
        ...testUser1,
        password_hash: 'hashed_password_1'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        ...testUser2,
        password_hash: 'hashed_password_2'
      })
      .returning()
      .execute();

    const sender = user1Result[0];
    const receiver = user2Result[0];

    // Create test message with read_at already set
    const initialReadTime = new Date('2023-01-01T10:00:00Z');
    const messageResult = await db.insert(messagesTable)
      .values({
        sender_id: sender.id,
        receiver_id: receiver.id,
        content: 'Already read message',
        read_at: initialReadTime
      })
      .returning()
      .execute();

    const originalMessage = messageResult[0];

    // Mark message as read again
    const markInput: MarkMessageAsReadInput = {
      message_id: originalMessage.id
    };

    const result = await markMessageAsRead(markInput);

    // Verify the read_at timestamp is updated to a new value
    expect(result.read_at).toBeInstanceOf(Date);
    expect(result.read_at).not.toBeNull();
    expect(result.read_at).not.toEqual(initialReadTime);
    
    // The new timestamp should be more recent than the initial one
    if (result.read_at) {
      expect(result.read_at > initialReadTime).toBe(true);
    }
  });

  it('should throw error when message does not exist', async () => {
    const markInput: MarkMessageAsReadInput = {
      message_id: 99999 // Non-existent message ID
    };

    await expect(markMessageAsRead(markInput)).rejects.toThrow(/Message with id 99999 not found/i);
  });
});