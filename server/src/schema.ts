import { z } from 'zod';

// User role enum
export const userRoleSchema = z.enum(['PATIENT', 'THERAPIST', 'ADMINISTRATOR']);
export type UserRole = z.infer<typeof userRoleSchema>;

// User schema
export const userSchema = z.object({
  id: z.number(),
  email: z.string(),
  password_hash: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  phone: z.string().nullable(),
  role: userRoleSchema,
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// Patient schema
export const patientSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  date_of_birth: z.coerce.date(),
  emergency_contact_name: z.string().nullable(),
  emergency_contact_phone: z.string().nullable(),
  medical_history: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Patient = z.infer<typeof patientSchema>;

// Therapist schema
export const therapistSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  license_number: z.string(),
  specialization: z.string(),
  bio: z.string().nullable(),
  years_of_experience: z.number().int(),
  hourly_rate: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Therapist = z.infer<typeof therapistSchema>;

// Therapy type schema
export const therapyTypeSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  duration_minutes: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type TherapyType = z.infer<typeof therapyTypeSchema>;

// Appointment status enum
export const appointmentStatusSchema = z.enum(['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

// Appointment schema
export const appointmentSchema = z.object({
  id: z.number(),
  patient_id: z.number(),
  therapist_id: z.number(),
  therapy_type_id: z.number(),
  scheduled_date: z.coerce.date(),
  scheduled_time: z.string(),
  status: appointmentStatusSchema,
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Appointment = z.infer<typeof appointmentSchema>;

// Message schema
export const messageSchema = z.object({
  id: z.number(),
  sender_id: z.number(),
  receiver_id: z.number(),
  content: z.string(),
  sent_at: z.coerce.date(),
  read_at: z.coerce.date().nullable()
});

export type Message = z.infer<typeof messageSchema>;

// Therapist availability schema
export const therapistAvailabilitySchema = z.object({
  id: z.number(),
  therapist_id: z.number(),
  day_of_week: z.number().int().min(0).max(6), // 0 = Sunday, 6 = Saturday
  start_time: z.string(), // HH:MM format
  end_time: z.string(), // HH:MM format
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type TherapistAvailability = z.infer<typeof therapistAvailabilitySchema>;

// Input schemas for creating records
export const createUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  phone: z.string().nullable().optional(),
  role: userRoleSchema
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

export const createPatientInputSchema = z.object({
  user_id: z.number(),
  date_of_birth: z.coerce.date(),
  emergency_contact_name: z.string().nullable().optional(),
  emergency_contact_phone: z.string().nullable().optional(),
  medical_history: z.string().nullable().optional()
});

export type CreatePatientInput = z.infer<typeof createPatientInputSchema>;

export const createTherapistInputSchema = z.object({
  user_id: z.number(),
  license_number: z.string().min(1),
  specialization: z.string().min(1),
  bio: z.string().nullable().optional(),
  years_of_experience: z.number().int().nonnegative(),
  hourly_rate: z.number().positive()
});

export type CreateTherapistInput = z.infer<typeof createTherapistInputSchema>;

export const createTherapyTypeInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  duration_minutes: z.number().int().positive()
});

export type CreateTherapyTypeInput = z.infer<typeof createTherapyTypeInputSchema>;

export const createAppointmentInputSchema = z.object({
  patient_id: z.number(),
  therapist_id: z.number(),
  therapy_type_id: z.number(),
  scheduled_date: z.coerce.date(),
  scheduled_time: z.string(),
  notes: z.string().nullable().optional()
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentInputSchema>;

export const createMessageInputSchema = z.object({
  sender_id: z.number(),
  receiver_id: z.number(),
  content: z.string().min(1)
});

export type CreateMessageInput = z.infer<typeof createMessageInputSchema>;

export const createTherapistAvailabilityInputSchema = z.object({
  therapist_id: z.number(),
  day_of_week: z.number().int().min(0).max(6),
  start_time: z.string(),
  end_time: z.string()
});

export type CreateTherapistAvailabilityInput = z.infer<typeof createTherapistAvailabilityInputSchema>;

// Update schemas
export const updateUserInputSchema = z.object({
  id: z.number(),
  email: z.string().email().optional(),
  first_name: z.string().min(1).optional(),
  last_name: z.string().min(1).optional(),
  phone: z.string().nullable().optional()
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

export const updatePatientInputSchema = z.object({
  id: z.number(),
  date_of_birth: z.coerce.date().optional(),
  emergency_contact_name: z.string().nullable().optional(),
  emergency_contact_phone: z.string().nullable().optional(),
  medical_history: z.string().nullable().optional()
});

export type UpdatePatientInput = z.infer<typeof updatePatientInputSchema>;

export const updateTherapistInputSchema = z.object({
  id: z.number(),
  license_number: z.string().min(1).optional(),
  specialization: z.string().min(1).optional(),
  bio: z.string().nullable().optional(),
  years_of_experience: z.number().int().nonnegative().optional(),
  hourly_rate: z.number().positive().optional()
});

export type UpdateTherapistInput = z.infer<typeof updateTherapistInputSchema>;

export const updateAppointmentInputSchema = z.object({
  id: z.number(),
  scheduled_date: z.coerce.date().optional(),
  scheduled_time: z.string().optional(),
  status: appointmentStatusSchema.optional(),
  notes: z.string().nullable().optional()
});

export type UpdateAppointmentInput = z.infer<typeof updateAppointmentInputSchema>;

// Query input schemas
export const getUserByIdInputSchema = z.object({
  id: z.number()
});

export type GetUserByIdInput = z.infer<typeof getUserByIdInputSchema>;

export const getAppointmentsByPatientInputSchema = z.object({
  patient_id: z.number()
});

export type GetAppointmentsByPatientInput = z.infer<typeof getAppointmentsByPatientInputSchema>;

export const getAppointmentsByTherapistInputSchema = z.object({
  therapist_id: z.number()
});

export type GetAppointmentsByTherapistInput = z.infer<typeof getAppointmentsByTherapistInputSchema>;

export const getMessagesBetweenUsersInputSchema = z.object({
  user1_id: z.number(),
  user2_id: z.number()
});

export type GetMessagesBetweenUsersInput = z.infer<typeof getMessagesBetweenUsersInputSchema>;

export const markMessageAsReadInputSchema = z.object({
  message_id: z.number()
});

export type MarkMessageAsReadInput = z.infer<typeof markMessageAsReadInputSchema>;