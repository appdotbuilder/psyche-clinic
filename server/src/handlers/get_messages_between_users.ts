import { db } from '../db';
import { messagesTable } from '../db/schema';
import { type GetMessagesBetweenUsersInput, type Message } from '../schema';
import { eq, or, and, asc } from 'drizzle-orm';

export const getMessagesBetweenUsers = async (input: GetMessagesBetweenUsersInput): Promise<Message[]> => {
  try {
    // Query for messages between two users in both directions
    // (user1 -> user2 OR user2 -> user1) ordered by sent_at
    const results = await db.select()
      .from(messagesTable)
      .where(
        or(
          and(
            eq(messagesTable.sender_id, input.user1_id),
            eq(messagesTable.receiver_id, input.user2_id)
          ),
          and(
            eq(messagesTable.sender_id, input.user2_id),
            eq(messagesTable.receiver_id, input.user1_id)
          )
        )
      )
      .orderBy(asc(messagesTable.sent_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get messages between users:', error);
    throw error;
  }
};