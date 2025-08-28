import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import all input schemas
import {
  createUserInputSchema,
  getUserByIdInputSchema,
  updateUserInputSchema,
  createPatientInputSchema,
  updatePatientInputSchema,
  createTherapistInputSchema,
  updateTherapistInputSchema,
  createTherapyTypeInputSchema,
  createAppointmentInputSchema,
  getAppointmentsByPatientInputSchema,
  getAppointmentsByTherapistInputSchema,
  updateAppointmentInputSchema,
  createMessageInputSchema,
  getMessagesBetweenUsersInputSchema,
  markMessageAsReadInputSchema,
  createTherapistAvailabilityInputSchema
} from './schema';

// Import all handlers
import { createUser } from './handlers/create_user';
import { getUserById } from './handlers/get_user_by_id';
import { updateUser } from './handlers/update_user';
import { createPatient } from './handlers/create_patient';
import { getPatientByUserId } from './handlers/get_patient_by_user_id';
import { updatePatient } from './handlers/update_patient';
import { createTherapist } from './handlers/create_therapist';
import { getTherapistByUserId } from './handlers/get_therapist_by_user_id';
import { getAllTherapists } from './handlers/get_all_therapists';
import { updateTherapist } from './handlers/update_therapist';
import { createTherapyType } from './handlers/create_therapy_type';
import { getAllTherapyTypes } from './handlers/get_all_therapy_types';
import { createAppointment } from './handlers/create_appointment';
import { getAppointmentsByPatient } from './handlers/get_appointments_by_patient';
import { getAppointmentsByTherapist } from './handlers/get_appointments_by_therapist';
import { updateAppointment } from './handlers/update_appointment';
import { createMessage } from './handlers/create_message';
import { getMessagesBetweenUsers } from './handlers/get_messages_between_users';
import { markMessageAsRead } from './handlers/mark_message_as_read';
import { createTherapistAvailability } from './handlers/create_therapist_availability';
import { getTherapistAvailability } from './handlers/get_therapist_availability';
import { getAllAppointments } from './handlers/get_all_appointments';
import { getAllUsers } from './handlers/get_all_users';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  getUserById: publicProcedure
    .input(getUserByIdInputSchema)
    .query(({ input }) => getUserById(input)),
  
  updateUser: publicProcedure
    .input(updateUserInputSchema)
    .mutation(({ input }) => updateUser(input)),

  getAllUsers: publicProcedure
    .query(() => getAllUsers()),

  // Patient management
  createPatient: publicProcedure
    .input(createPatientInputSchema)
    .mutation(({ input }) => createPatient(input)),
  
  getPatientByUserId: publicProcedure
    .input(getUserByIdInputSchema)
    .query(({ input }) => getPatientByUserId(input)),
  
  updatePatient: publicProcedure
    .input(updatePatientInputSchema)
    .mutation(({ input }) => updatePatient(input)),

  // Therapist management
  createTherapist: publicProcedure
    .input(createTherapistInputSchema)
    .mutation(({ input }) => createTherapist(input)),
  
  getTherapistByUserId: publicProcedure
    .input(getUserByIdInputSchema)
    .query(({ input }) => getTherapistByUserId(input)),
  
  getAllTherapists: publicProcedure
    .query(() => getAllTherapists()),
  
  updateTherapist: publicProcedure
    .input(updateTherapistInputSchema)
    .mutation(({ input }) => updateTherapist(input)),

  // Therapist availability
  createTherapistAvailability: publicProcedure
    .input(createTherapistAvailabilityInputSchema)
    .mutation(({ input }) => createTherapistAvailability(input)),
  
  getTherapistAvailability: publicProcedure
    .input(getUserByIdInputSchema)
    .query(({ input }) => getTherapistAvailability(input)),

  // Therapy type management
  createTherapyType: publicProcedure
    .input(createTherapyTypeInputSchema)
    .mutation(({ input }) => createTherapyType(input)),
  
  getAllTherapyTypes: publicProcedure
    .query(() => getAllTherapyTypes()),

  // Appointment management
  createAppointment: publicProcedure
    .input(createAppointmentInputSchema)
    .mutation(({ input }) => createAppointment(input)),
  
  getAppointmentsByPatient: publicProcedure
    .input(getAppointmentsByPatientInputSchema)
    .query(({ input }) => getAppointmentsByPatient(input)),
  
  getAppointmentsByTherapist: publicProcedure
    .input(getAppointmentsByTherapistInputSchema)
    .query(({ input }) => getAppointmentsByTherapist(input)),
  
  getAllAppointments: publicProcedure
    .query(() => getAllAppointments()),
  
  updateAppointment: publicProcedure
    .input(updateAppointmentInputSchema)
    .mutation(({ input }) => updateAppointment(input)),

  // Message management
  createMessage: publicProcedure
    .input(createMessageInputSchema)
    .mutation(({ input }) => createMessage(input)),
  
  getMessagesBetweenUsers: publicProcedure
    .input(getMessagesBetweenUsersInputSchema)
    .query(({ input }) => getMessagesBetweenUsers(input)),
  
  markMessageAsRead: publicProcedure
    .input(markMessageAsReadInputSchema)
    .mutation(({ input }) => markMessageAsRead(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Psychology Clinic TRPC server listening at port: ${port}`);
}

start();