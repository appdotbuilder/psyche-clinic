import { db } from '../db';
import { messagesTable } from '../db/schema';
import { type MarkMessageAsReadInput, type Message } from '../schema';
import { eq } from 'drizzle-orm';

export const markMessageAsRead = async (input: MarkMessageAsReadInput): Promise<Message> => {
  try {
    // Update the message with the current timestamp as read_at
    const result = await db.update(messagesTable)
      .set({
        read_at: new Date()
      })
      .where(eq(messagesTable.id, input.message_id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Message with id ${input.message_id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Mark message as read failed:', error);
    throw error;
  }
};