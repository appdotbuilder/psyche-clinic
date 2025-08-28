import { db } from '../db';
import { messagesTable, usersTable } from '../db/schema';
import { type CreateMessageInput, type Message } from '../schema';
import { eq } from 'drizzle-orm';

export const createMessage = async (input: CreateMessageInput): Promise<Message> => {
  try {
    // Verify that both sender and receiver exist
    const [sender, receiver] = await Promise.all([
      db.select().from(usersTable).where(eq(usersTable.id, input.sender_id)).execute(),
      db.select().from(usersTable).where(eq(usersTable.id, input.receiver_id)).execute()
    ]);

    if (sender.length === 0) {
      throw new Error('Sender not found');
    }

    if (receiver.length === 0) {
      throw new Error('Receiver not found');
    }

    // Insert message record
    const result = await db.insert(messagesTable)
      .values({
        sender_id: input.sender_id,
        receiver_id: input.receiver_id,
        content: input.content,
        sent_at: new Date(),
        read_at: null
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Message creation failed:', error);
    throw error;
  }
};