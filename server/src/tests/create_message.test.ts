import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { messagesTable, usersTable } from '../db/schema';
import { type CreateMessageInput } from '../schema';
import { createMessage } from '../handlers/create_message';
import { eq } from 'drizzle-orm';

// Test users for message sending
const testSender = {
  email: 'sender@example.com',
  password_hash: 'hashed_password_123',
  first_name: 'John',
  last_name: 'Sender',
  phone: '555-0001',
  role: 'PATIENT' as const
};

const testReceiver = {
  email: 'receiver@example.com',
  password_hash: 'hashed_password_456',
  first_name: 'Jane',
  last_name: 'Receiver',
  phone: '555-0002',
  role: 'THERAPIST' as const
};

describe('createMessage', () => {
  let senderId: number;
  let receiverId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create test users
    const senderResult = await db.insert(usersTable).values(testSender).returning().execute();
    const receiverResult = await db.insert(usersTable).values(testReceiver).returning().execute();
    
    senderId = senderResult[0].id;
    receiverId = receiverResult[0].id;
  });

  afterEach(resetDB);

  it('should create a message between two users', async () => {
    const testInput: CreateMessageInput = {
      sender_id: senderId,
      receiver_id: receiverId,
      content: 'Hello, this is a test message!'
    };

    const result = await createMessage(testInput);

    // Basic field validation
    expect(result.sender_id).toEqual(senderId);
    expect(result.receiver_id).toEqual(receiverId);
    expect(result.content).toEqual('Hello, this is a test message!');
    expect(result.id).toBeDefined();
    expect(result.sent_at).toBeInstanceOf(Date);
    expect(result.read_at).toBeNull();
  });

  it('should save message to database', async () => {
    const testInput: CreateMessageInput = {
      sender_id: senderId,
      receiver_id: receiverId,
      content: 'Database persistence test message'
    };

    const result = await createMessage(testInput);

    // Query database to verify message was saved
    const messages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, result.id))
      .execute();

    expect(messages).toHaveLength(1);
    expect(messages[0].sender_id).toEqual(senderId);
    expect(messages[0].receiver_id).toEqual(receiverId);
    expect(messages[0].content).toEqual('Database persistence test message');
    expect(messages[0].sent_at).toBeInstanceOf(Date);
    expect(messages[0].read_at).toBeNull();
  });

  it('should handle long message content', async () => {
    const longContent = 'This is a very long message content that tests the system\'s ability to handle longer text messages between patients and therapists in the therapy management system. '.repeat(10);
    
    const testInput: CreateMessageInput = {
      sender_id: senderId,
      receiver_id: receiverId,
      content: longContent
    };

    const result = await createMessage(testInput);

    expect(result.content).toEqual(longContent);
    expect(result.content.length).toBeGreaterThan(1000);
  });

  it('should throw error when sender does not exist', async () => {
    const testInput: CreateMessageInput = {
      sender_id: 99999, // Non-existent user ID
      receiver_id: receiverId,
      content: 'This should fail'
    };

    await expect(createMessage(testInput)).rejects.toThrow(/sender not found/i);
  });

  it('should throw error when receiver does not exist', async () => {
    const testInput: CreateMessageInput = {
      sender_id: senderId,
      receiver_id: 99999, // Non-existent user ID
      content: 'This should also fail'
    };

    await expect(createMessage(testInput)).rejects.toThrow(/receiver not found/i);
  });

  it('should create message with reverse sender and receiver', async () => {
    const testInput: CreateMessageInput = {
      sender_id: receiverId, // Therapist sending to patient
      receiver_id: senderId,
      content: 'Reply message from therapist'
    };

    const result = await createMessage(testInput);

    expect(result.sender_id).toEqual(receiverId);
    expect(result.receiver_id).toEqual(senderId);
    expect(result.content).toEqual('Reply message from therapist');
  });

  it('should create multiple messages between same users', async () => {
    const messages = [
      'First message',
      'Second message',  
      'Third message'
    ];

    const results = [];
    for (const content of messages) {
      const testInput: CreateMessageInput = {
        sender_id: senderId,
        receiver_id: receiverId,
        content
      };
      const result = await createMessage(testInput);
      results.push(result);
    }

    expect(results).toHaveLength(3);
    expect(results[0].content).toEqual('First message');
    expect(results[1].content).toEqual('Second message');
    expect(results[2].content).toEqual('Third message');

    // Verify all messages have unique IDs and proper timestamps
    const ids = results.map(r => r.id);
    expect(new Set(ids).size).toEqual(3); // All unique IDs

    // Check chronological order
    expect(results[1].sent_at >= results[0].sent_at).toBe(true);
    expect(results[2].sent_at >= results[1].sent_at).toBe(true);
  });
});