import { type CreateMessageInput, type Message } from '../schema';

export async function createMessage(input: CreateMessageInput): Promise<Message> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is creating a new secure message between users (patient-therapist)
    // and persisting it in the database.
    return Promise.resolve({
        id: 0, // Placeholder ID
        sender_id: input.sender_id,
        receiver_id: input.receiver_id,
        content: input.content,
        sent_at: new Date(),
        read_at: null
    } as Message);
}