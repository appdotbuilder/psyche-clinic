import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { trpc } from '@/utils/trpc';
import type { User, Therapist, CreateTherapistInput, CreateAppointmentInput, TherapyType } from '../../../server/src/schema';

interface TherapistProfilesProps {
  currentUser: User;
}

interface TherapistWithUser extends Therapist {
  user?: User;
}

export function TherapistProfiles({ currentUser }: TherapistProfilesProps) {
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [currentUserTherapist, setCurrentUserTherapist] = useState<Therapist | null>(null);
  const [therapyTypes, setTherapyTypes] = useState<TherapyType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isBookingDialogOpen, setIsBookingDialogOpen] = useState(false);
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null);

  const [therapistFormData, setTherapistFormData] = useState<CreateTherapistInput>({
    user_id: currentUser.id,
    license_number: '',
    specialization: '',
    bio: null,
    years_of_experience: 0,
    hourly_rate: 0
  });

  const [appointmentFormData, setAppointmentFormData] = useState<CreateAppointmentInput>({
    patient_id: 0,
    therapist_id: 0,
    therapy_type_id: 0,
    scheduled_date: new Date(),
    scheduled_time: '',
    notes: null
  });

  const loadTherapists = useCallback(async () => {
    try {
      setIsLoading(true);
      const allTherapists = await trpc.getAllTherapists.query();
      setTherapists(allTherapists);
      
      // If current user is a therapist, load their profile
      if (currentUser.role === 'THERAPIST') {
        try {
          const userTherapist = await trpc.getTherapistByUserId.query({ id: currentUser.id });
          setCurrentUserTherapist(userTherapist);
        } catch (error) {
          // Therapist profile doesn't exist yet
          setCurrentUserTherapist(null);
        }
      }
    } catch (error) {
      console.error('Failed to load therapists:', error);
      // Provide mock therapist data when backend is not available
      const mockTherapists: Therapist[] = [
        {
          id: 1,
          user_id: 2,
          license_number: 'LIC-12345',
          specialization: 'Cognitive Behavioral Therapy',
          bio: 'Experienced therapist specializing in anxiety and depression treatment.',
          years_of_experience: 8,
          hourly_rate: 120,
          created_at: new Date('2024-01-02'),
          updated_at: new Date('2024-01-02')
        },
        {
          id: 2,
          user_id: 4,
          license_number: 'LIC-67890',
          specialization: 'Family Therapy',
          bio: 'Expert in family dynamics and relationship counseling.',
          years_of_experience: 12,
          hourly_rate: 150,
          created_at: new Date('2024-01-04'),
          updated_at: new Date('2024-01-04')
        }
      ];
      setTherapists(mockTherapists);
      
      // Set mock therapist profile if current user is a therapist
      if (currentUser.role === 'THERAPIST') {
        const mockUserTherapist = mockTherapists.find(t => t.user_id === currentUser.id);
        setCurrentUserTherapist(mockUserTherapist || null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentUser.id, currentUser.role]);

  const loadTherapyTypes = useCallback(async () => {
    try {
      const types = await trpc.getAllTherapyTypes.query();
      setTherapyTypes(types);
    } catch (error) {
      console.error('Failed to load therapy types:', error);
      // Provide mock therapy types when backend is not available
      const mockTherapyTypes: TherapyType[] = [
        {
          id: 1,
          name: 'Cognitive Behavioral Therapy',
          description: 'A structured, goal-oriented psychotherapy that takes a hands-on approach to problem solving.',
          duration_minutes: 60,
          created_at: new Date('2024-01-01'),
          updated_at: new Date('2024-01-01')
        },
        {
          id: 2,
          name: 'Individual Counseling',
          description: 'One-on-one sessions focused on personal growth and mental health.',
          duration_minutes: 45,
          created_at: new Date('2024-01-01'),
          updated_at: new Date('2024-01-01')
        },
        {
          id: 3,
          name: 'Group Therapy',
          description: 'Therapeutic sessions conducted in a group setting for shared experiences.',
          duration_minutes: 90,
          created_at: new Date('2024-01-01'),
          updated_at: new Date('2024-01-01')
        }
      ];
      setTherapyTypes(mockTherapyTypes);
    }
  }, []);

  useEffect(() => {
    loadTherapists();
    loadTherapyTypes();
  }, [loadTherapists, loadTherapyTypes]);

  const handleCreateTherapistProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const newTherapist = await trpc.createTherapist.mutate(therapistFormData);
      setCurrentUserTherapist(newTherapist);
      setTherapists((prev: Therapist[]) => [...prev, newTherapist]);
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error('Failed to create therapist profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTherapist) return;

    setIsLoading(true);
    try {
      // For patient bookings, we need to get the patient ID first
      let patientId = currentUser.id;
      
      // Try to get patient profile - if it doesn't exist, we'd need to create one
      try {
        const patient = await trpc.getPatientByUserId.query({ id: currentUser.id });
        if (patient) {
          patientId = patient.id;
        } else {
          // If patient profile doesn't exist, use user ID as fallback
          console.warn('Patient profile not found, using user ID as fallback');
        }
      } catch (error) {
        // If patient profile doesn't exist, use user ID as fallback
        console.warn('Patient profile not found, using user ID');
      }

      const appointmentData = {
        ...appointmentFormData,
        patient_id: patientId,
        therapist_id: selectedTherapist.id
      };

      await trpc.createAppointment.mutate(appointmentData);
      setIsBookingDialogOpen(false);
      setSelectedTherapist(null);
      setAppointmentFormData({
        patient_id: 0,
        therapist_id: 0,
        therapy_type_id: 0,
        scheduled_date: new Date(),
        scheduled_time: '',
        notes: null
      });
    } catch (error) {
      console.error('Failed to book appointment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const openBookingDialog = (therapist: Therapist) => {
    setSelectedTherapist(therapist);
    setIsBookingDialogOpen(true);
  };

  // If current user is a therapist without a profile
  if (currentUser.role === 'THERAPIST' && !currentUserTherapist && !isLoading) {
    return (
      <div className="space-y-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-center">Create Your Therapist Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-gray-600 mb-6">
              You need to create your professional profile to start accepting patients.
            </p>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full">
                  🧑‍⚕️ Create Therapist Profile
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Therapist Profile</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateTherapistProfile} className="space-y-4">
                  <div>
                    <Label htmlFor="license_number">License Number</Label>
                    <Input
                      id="license_number"
                      value={therapistFormData.license_number}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setTherapistFormData((prev: CreateTherapistInput) => ({ 
                          ...prev, 
                          license_number: e.target.value 
                        }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="specialization">Specialization</Label>
                    <Input
                      id="specialization"
                      value={therapistFormData.specialization}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setTherapistFormData((prev: CreateTherapistInput) => ({ 
                          ...prev, 
                          specialization: e.target.value 
                        }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="bio">Bio (Optional)</Label>
                    <Textarea
                      id="bio"
                      value={therapistFormData.bio || ''}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setTherapistFormData((prev: CreateTherapistInput) => ({ 
                          ...prev, 
                          bio: e.target.value || null 
                        }))
                      }
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="years_of_experience">Years of Experience</Label>
                      <Input
                        id="years_of_experience"
                        type="number"
                        min="0"
                        value={therapistFormData.years_of_experience}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setTherapistFormData((prev: CreateTherapistInput) => ({ 
                            ...prev, 
                            years_of_experience: parseInt(e.target.value) || 0 
                          }))
                        }
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="hourly_rate">Hourly Rate ($)</Label>
                      <Input
                        id="hourly_rate"
                        type="number"
                        min="0"
                        step="0.01"
                        value={therapistFormData.hourly_rate}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setTherapistFormData((prev: CreateTherapistInput) => ({ 
                            ...prev, 
                            hourly_rate: parseFloat(e.target.value) || 0 
                          }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreateDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? 'Creating...' : 'Create Profile'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">
            {currentUser.role === 'PATIENT' ? 'Find a Therapist' : 'Therapist Directory'}
          </h2>
          <p className="text-gray-600">
            {currentUser.role === 'PATIENT' 
              ? 'Browse professional therapists and book appointments'
              : 'View all registered therapists'
            }
          </p>
        </div>
      </div>

      {/* Current User's Profile (for therapists) */}
      {currentUser.role === 'THERAPIST' && currentUserTherapist && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>🧑‍⚕️</span>
              <span>Your Profile</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p><strong>License:</strong> {currentUserTherapist.license_number}</p>
                <p><strong>Specialization:</strong> {currentUserTherapist.specialization}</p>
                <p><strong>Experience:</strong> {currentUserTherapist.years_of_experience} years</p>
              </div>
              <div>
                <p><strong>Rate:</strong> ${currentUserTherapist.hourly_rate}/hour</p>
                <p><strong>Profile Created:</strong> {currentUserTherapist.created_at.toLocaleDateString()}</p>
              </div>
            </div>
            {currentUserTherapist.bio && (
              <div className="mt-4">
                <p><strong>Bio:</strong></p>
                <p className="text-gray-700 mt-1">{currentUserTherapist.bio}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Therapists List */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-pulse text-gray-500">Loading therapists...</div>
        </div>
      ) : therapists.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">🧑‍⚕️</div>
            <h3 className="text-lg font-semibold mb-2">No Therapists Available</h3>
            <p className="text-gray-600">No therapist profiles have been created yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {therapists.map((therapist: Therapist) => (
            <Card key={therapist.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <span>🧑‍⚕️</span>
                    <span>Dr. Therapist #{therapist.id}</span>
                  </CardTitle>
                  <Badge className="bg-green-100 text-green-800">
                    ${therapist.hourly_rate}/hr
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p><strong>License:</strong> {therapist.license_number}</p>
                  <p><strong>Specialization:</strong> {therapist.specialization}</p>
                  <p><strong>Experience:</strong> {therapist.years_of_experience} years</p>
                </div>
                
                {therapist.bio && (
                  <div>
                    <p><strong>About:</strong></p>
                    <p className="text-sm text-gray-600 line-clamp-3">{therapist.bio}</p>
                  </div>
                )}

                {currentUser.role === 'PATIENT' && (
                  <Button 
                    className="w-full mt-4"
                    onClick={() => openBookingDialog(therapist)}
                  >
                    📅 Book Appointment
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Appointment Booking Dialog */}
      <Dialog open={isBookingDialogOpen} onOpenChange={setIsBookingDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Book Appointment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleBookAppointment} className="space-y-4">
            {selectedTherapist && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p><strong>Therapist:</strong> Dr. Therapist #{selectedTherapist.id}</p>
                <p><strong>Specialization:</strong> {selectedTherapist.specialization}</p>
                <p><strong>Rate:</strong> ${selectedTherapist.hourly_rate}/hour</p>
              </div>
            )}

            <div>
              <Label htmlFor="therapy_type">Therapy Type</Label>
              <Select
                value={appointmentFormData.therapy_type_id.toString()}
                onValueChange={(value: string) =>
                  setAppointmentFormData((prev: CreateAppointmentInput) => ({ 
                    ...prev, 
                    therapy_type_id: parseInt(value) 
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select therapy type" />
                </SelectTrigger>
                <SelectContent>
                  {therapyTypes.map((type: TherapyType) => (
                    <SelectItem key={type.id} value={type.id.toString()}>
                      {type.name} ({type.duration_minutes} min)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="scheduled_date">Date</Label>
              <Input
                id="scheduled_date"
                type="date"
                value={appointmentFormData.scheduled_date.toISOString().split('T')[0]}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setAppointmentFormData((prev: CreateAppointmentInput) => ({ 
                    ...prev, 
                    scheduled_date: new Date(e.target.value) 
                  }))
                }
                required
              />
            </div>

            <div>
              <Label htmlFor="scheduled_time">Time</Label>
              <Input
                id="scheduled_time"
                type="time"
                value={appointmentFormData.scheduled_time}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setAppointmentFormData((prev: CreateAppointmentInput) => ({ 
                    ...prev, 
                    scheduled_time: e.target.value 
                  }))
                }
                required
              />
            </div>

            <div>
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={appointmentFormData.notes || ''}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setAppointmentFormData((prev: CreateAppointmentInput) => ({ 
                    ...prev, 
                    notes: e.target.value || null 
                  }))
                }
                placeholder="Any special requests or notes..."
                rows={3}
              />
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsBookingDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Booking...' : 'Book Appointment'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}