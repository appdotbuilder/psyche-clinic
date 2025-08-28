import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { trpc } from '@/utils/trpc';
import type { User, Appointment, AppointmentStatus, UpdateAppointmentInput, Therapist, Patient } from '../../../server/src/schema';

interface AppointmentManagementProps {
  currentUser: User;
}

interface AppointmentWithDetails extends Appointment {
  therapist?: Therapist;
  patient?: Patient;
}

export function AppointmentManagement({ currentUser }: AppointmentManagementProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [updateData, setUpdateData] = useState<UpdateAppointmentInput>({
    id: 0,
    status: undefined,
    notes: undefined
  });

  const loadAppointments = useCallback(async () => {
    try {
      setIsLoading(true);
      let userAppointments: Appointment[] = [];

      if (currentUser.role === 'PATIENT') {
        // Try to get patient profile first
        try {
          const patient = await trpc.getPatientByUserId.query({ id: currentUser.id });
          if (patient) {
            userAppointments = await trpc.getAppointmentsByPatient.query({ patient_id: patient.id });
          } else {
            userAppointments = [];
          }
        } catch (error) {
          // If no patient profile exists, use empty array
          console.warn('Patient profile not found');
          userAppointments = [];
        }
      } else if (currentUser.role === 'THERAPIST') {
        // Try to get therapist profile first
        try {
          const therapist = await trpc.getTherapistByUserId.query({ id: currentUser.id });
          if (therapist) {
            userAppointments = await trpc.getAppointmentsByTherapist.query({ therapist_id: therapist.id });
          } else {
            userAppointments = [];
          }
        } catch (error) {
          // If no therapist profile exists, use empty array
          console.warn('Therapist profile not found');
          userAppointments = [];
        }
      } else if (currentUser.role === 'ADMINISTRATOR') {
        userAppointments = await trpc.getAllAppointments.query();
      }

      setAppointments(userAppointments);
    } catch (error) {
      console.error('Failed to load appointments:', error);
      // Provide mock appointment data when backend is not available
      const mockAppointments: Appointment[] = [
        {
          id: 1,
          patient_id: 3,
          therapist_id: 1,
          therapy_type_id: 1,
          scheduled_date: new Date('2024-12-20'),
          scheduled_time: '10:00',
          status: 'SCHEDULED',
          notes: 'First session - anxiety treatment',
          created_at: new Date('2024-12-15'),
          updated_at: new Date('2024-12-15')
        },
        {
          id: 2,
          patient_id: 5,
          therapist_id: 2,
          therapy_type_id: 2,
          scheduled_date: new Date('2024-12-21'),
          scheduled_time: '14:30',
          status: 'CONFIRMED',
          notes: 'Follow-up session',
          created_at: new Date('2024-12-16'),
          updated_at: new Date('2024-12-17')
        }
      ];
      
      // Filter based on user role
      let filteredAppointments = mockAppointments;
      if (currentUser.role === 'PATIENT') {
        filteredAppointments = mockAppointments.filter(apt => apt.patient_id === currentUser.id);
      } else if (currentUser.role === 'THERAPIST') {
        filteredAppointments = mockAppointments.filter(apt => apt.therapist_id === currentUser.id);
      }
      
      setAppointments(filteredAppointments);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser.id, currentUser.role]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleUpdateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;

    setIsLoading(true);
    try {
      await trpc.updateAppointment.mutate(updateData);
      
      // Update the local state
      setAppointments((prev: Appointment[]) =>
        prev.map((apt: Appointment) =>
          apt.id === selectedAppointment.id
            ? {
                ...apt,
                status: updateData.status || apt.status,
                notes: updateData.notes !== undefined ? updateData.notes : apt.notes
              }
            : apt
        )
      );

      setIsUpdateDialogOpen(false);
      setSelectedAppointment(null);
    } catch (error) {
      console.error('Failed to update appointment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const openUpdateDialog = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setUpdateData({
      id: appointment.id,
      status: appointment.status,
      notes: appointment.notes
    });
    setIsUpdateDialogOpen(true);
  };

  const getStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800';
      case 'CONFIRMED':
        return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: AppointmentStatus) => {
    switch (status) {
      case 'SCHEDULED':
        return '📅';
      case 'CONFIRMED':
        return '✅';
      case 'IN_PROGRESS':
        return '🔄';
      case 'COMPLETED':
        return '✨';
      case 'CANCELLED':
        return '❌';
      default:
        return '❓';
    }
  };

  const canUpdateAppointment = (appointment: Appointment) => {
    // Administrators can update any appointment
    if (currentUser.role === 'ADMINISTRATOR') return true;
    
    // Therapists can update their own appointments
    if (currentUser.role === 'THERAPIST') return true;
    
    // Patients can only cancel their appointments if not completed
    if (currentUser.role === 'PATIENT') {
      return appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED';
    }
    
    return false;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Appointments</h2>
          <p className="text-gray-600">
            {currentUser.role === 'PATIENT' && 'Your scheduled appointments'}
            {currentUser.role === 'THERAPIST' && 'Your patient appointments'}
            {currentUser.role === 'ADMINISTRATOR' && 'All system appointments'}
          </p>
        </div>
      </div>

      {isLoading && appointments.length === 0 ? (
        <div className="text-center py-12">
          <div className="animate-pulse text-gray-500">Loading appointments...</div>
        </div>
      ) : appointments.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">📅</div>
            <h3 className="text-lg font-semibold mb-2">No Appointments Found</h3>
            <p className="text-gray-600">
              {currentUser.role === 'PATIENT' && 'Book your first appointment with a therapist'}
              {currentUser.role === 'THERAPIST' && 'No patient appointments scheduled yet'}
              {currentUser.role === 'ADMINISTRATOR' && 'No appointments in the system'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment: Appointment) => (
            <Card key={appointment.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <span>{getStatusIcon(appointment.status)}</span>
                    <span>Appointment #{appointment.id}</span>
                  </CardTitle>
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <p>
                      <strong>Date:</strong> {appointment.scheduled_date.toLocaleDateString()}
                    </p>
                    <p>
                      <strong>Time:</strong> {appointment.scheduled_time}
                    </p>
                    <p>
                      <strong>Patient ID:</strong> {appointment.patient_id}
                    </p>
                    <p>
                      <strong>Therapist ID:</strong> {appointment.therapist_id}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p>
                      <strong>Therapy Type ID:</strong> {appointment.therapy_type_id}
                    </p>
                    <p>
                      <strong>Created:</strong> {appointment.created_at.toLocaleDateString()}
                    </p>
                    <p>
                      <strong>Last Updated:</strong> {appointment.updated_at.toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {appointment.notes && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p><strong>Notes:</strong></p>
                    <p className="text-gray-700 mt-1">{appointment.notes}</p>
                  </div>
                )}

                <div className="flex justify-between items-center mt-4">
                  <div className="text-sm text-gray-500">
                    Status: {appointment.status}
                  </div>
                  
                  {canUpdateAppointment(appointment) && (
                    <div className="flex space-x-2">
                      {appointment.status === 'SCHEDULED' && currentUser.role === 'THERAPIST' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setUpdateData({
                              id: appointment.id,
                              status: 'CONFIRMED'
                            });
                            trpc.updateAppointment.mutate({
                              id: appointment.id,
                              status: 'CONFIRMED'
                            }).then(() => loadAppointments());
                          }}
                        >
                          ✅ Confirm
                        </Button>
                      )}
                      
                      {appointment.status === 'CONFIRMED' && currentUser.role === 'THERAPIST' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setUpdateData({
                              id: appointment.id,
                              status: 'IN_PROGRESS'
                            });
                            trpc.updateAppointment.mutate({
                              id: appointment.id,
                              status: 'IN_PROGRESS'
                            }).then(() => loadAppointments());
                          }}
                        >
                          🔄 Start Session
                        </Button>
                      )}
                      
                      {appointment.status === 'IN_PROGRESS' && currentUser.role === 'THERAPIST' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setUpdateData({
                              id: appointment.id,
                              status: 'COMPLETED'
                            });
                            trpc.updateAppointment.mutate({
                              id: appointment.id,
                              status: 'COMPLETED'
                            }).then(() => loadAppointments());
                          }}
                        >
                          ✨ Complete
                        </Button>
                      )}
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openUpdateDialog(appointment)}
                      >
                        ✏️ Update
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Update Appointment Dialog */}
      <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Appointment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateAppointment} className="space-y-4">
            {selectedAppointment && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p><strong>Appointment:</strong> #{selectedAppointment.id}</p>
                <p><strong>Date:</strong> {selectedAppointment.scheduled_date.toLocaleDateString()}</p>
                <p><strong>Time:</strong> {selectedAppointment.scheduled_time}</p>
              </div>
            )}

            <div>
              <Label htmlFor="status">Status</Label>
              <Select
                value={updateData.status || ''}
                onValueChange={(value: AppointmentStatus) =>
                  setUpdateData((prev: UpdateAppointmentInput) => ({ ...prev, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHEDULED">📅 Scheduled</SelectItem>
                  <SelectItem value="CONFIRMED">✅ Confirmed</SelectItem>
                  <SelectItem value="IN_PROGRESS">🔄 In Progress</SelectItem>
                  <SelectItem value="COMPLETED">✨ Completed</SelectItem>
                  <SelectItem value="CANCELLED">❌ Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={updateData.notes || ''}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setUpdateData((prev: UpdateAppointmentInput) => ({ 
                    ...prev, 
                    notes: e.target.value || null 
                  }))
                }
                placeholder="Add or update notes..."
                rows={4}
              />
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUpdateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Updating...' : 'Update Appointment'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}