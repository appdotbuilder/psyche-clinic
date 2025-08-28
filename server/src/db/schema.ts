import { serial, text, pgTable, timestamp, numeric, integer, pgEnum } from 'drizzle-orm/pg-core';

// Enum definitions
export const userRoleEnum = pgEnum('user_role', ['PATIENT', 'THERAPIST', 'ADMINISTRATOR']);
export const appointmentStatusEnum = pgEnum('appointment_status', ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  first_name: text('first_name').notNull(),
  last_name: text('last_name').notNull(),
  phone: text('phone'),
  role: userRoleEnum('role').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Patients table
export const patientsTable = pgTable('patients', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull().unique(),
  date_of_birth: timestamp('date_of_birth').notNull(),
  emergency_contact_name: text('emergency_contact_name'),
  emergency_contact_phone: text('emergency_contact_phone'),
  medical_history: text('medical_history'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Therapists table
export const therapistsTable = pgTable('therapists', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull().unique(),
  license_number: text('license_number').notNull(),
  specialization: text('specialization').notNull(),
  bio: text('bio'),
  years_of_experience: integer('years_of_experience').notNull(),
  hourly_rate: numeric('hourly_rate', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Therapy types table
export const therapyTypesTable = pgTable('therapy_types', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  duration_minutes: integer('duration_minutes').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Appointments table
export const appointmentsTable = pgTable('appointments', {
  id: serial('id').primaryKey(),
  patient_id: integer('patient_id').references(() => patientsTable.id).notNull(),
  therapist_id: integer('therapist_id').references(() => therapistsTable.id).notNull(),
  therapy_type_id: integer('therapy_type_id').references(() => therapyTypesTable.id).notNull(),
  scheduled_date: timestamp('scheduled_date').notNull(),
  scheduled_time: text('scheduled_time').notNull(), // HH:MM format
  status: appointmentStatusEnum('status').notNull().default('SCHEDULED'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Messages table
export const messagesTable = pgTable('messages', {
  id: serial('id').primaryKey(),
  sender_id: integer('sender_id').references(() => usersTable.id).notNull(),
  receiver_id: integer('receiver_id').references(() => usersTable.id).notNull(),
  content: text('content').notNull(),
  sent_at: timestamp('sent_at').defaultNow().notNull(),
  read_at: timestamp('read_at')
});

// Therapist availability table
export const therapistAvailabilityTable = pgTable('therapist_availability', {
  id: serial('id').primaryKey(),
  therapist_id: integer('therapist_id').references(() => therapistsTable.id).notNull(),
  day_of_week: integer('day_of_week').notNull(), // 0 = Sunday, 6 = Saturday
  start_time: text('start_time').notNull(), // HH:MM format
  end_time: text('end_time').notNull(), // HH:MM format
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Patient = typeof patientsTable.$inferSelect;
export type NewPatient = typeof patientsTable.$inferInsert;

export type Therapist = typeof therapistsTable.$inferSelect;
export type NewTherapist = typeof therapistsTable.$inferInsert;

export type TherapyType = typeof therapyTypesTable.$inferSelect;
export type NewTherapyType = typeof therapyTypesTable.$inferInsert;

export type Appointment = typeof appointmentsTable.$inferSelect;
export type NewAppointment = typeof appointmentsTable.$inferInsert;

export type Message = typeof messagesTable.$inferSelect;
export type NewMessage = typeof messagesTable.$inferInsert;

export type TherapistAvailability = typeof therapistAvailabilityTable.$inferSelect;
export type NewTherapistAvailability = typeof therapistAvailabilityTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  users: usersTable,
  patients: patientsTable,
  therapists: therapistsTable,
  therapyTypes: therapyTypesTable,
  appointments: appointmentsTable,
  messages: messagesTable,
  therapistAvailability: therapistAvailabilityTable
};