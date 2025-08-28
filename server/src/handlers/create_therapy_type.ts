import { type CreateTherapyTypeInput, type TherapyType } from '../schema';

export async function createTherapyType(input: CreateTherapyTypeInput): Promise<TherapyType> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is creating a new therapy type that can be offered by the clinic
    // and persisting it in the database.
    return Promise.resolve({
        id: 0, // Placeholder ID
        name: input.name,
        description: input.description || null,
        duration_minutes: input.duration_minutes,
        created_at: new Date(),
        updated_at: new Date()
    } as TherapyType);
}