import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import { UserManagement } from '@/components/UserManagement';
import { TherapistProfiles } from '@/components/TherapistProfiles';
import { AppointmentManagement } from '@/components/AppointmentManagement';
import { TherapyTypeManagement } from '@/components/TherapyTypeManagement';
import { MessagingSystem } from '@/components/MessagingSystem';
import type { User, UserRole } from '../../server/src/schema';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUsingMockData, setIsUsingMockData] = useState(false);

  // Load all users for demonstration
  const loadUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const allUsers = await trpc.getAllUsers.query();
      setUsers(allUsers);
    } catch (error) {
      console.error('Failed to load users:', error);
      setIsUsingMockData(true);
      // Provide mock data when backend is not available
      const mockUsers: User[] = [
        {
          id: 1,
          email: 'admin@clinic.com',
          password_hash: 'hashed',
          first_name: 'Dr. Sarah',
          last_name: 'Johnson',
          phone: '+1-555-0101',
          role: 'ADMINISTRATOR',
          created_at: new Date('2024-01-01'),
          updated_at: new Date('2024-01-01')
        },
        {
          id: 2,
          email: 'therapist@clinic.com',
          password_hash: 'hashed',
          first_name: 'Dr. Michael',
          last_name: 'Smith',
          phone: '+1-555-0102',
          role: 'THERAPIST',
          created_at: new Date('2024-01-02'),
          updated_at: new Date('2024-01-02')
        },
        {
          id: 3,
          email: 'patient@example.com',
          password_hash: 'hashed',
          first_name: 'Emma',
          last_name: 'Wilson',
          phone: '+1-555-0103',
          role: 'PATIENT',
          created_at: new Date('2024-01-03'),
          updated_at: new Date('2024-01-03')
        },
        {
          id: 4,
          email: 'therapist2@clinic.com',
          password_hash: 'hashed',
          first_name: 'Dr. Lisa',
          last_name: 'Brown',
          phone: '+1-555-0104',
          role: 'THERAPIST',
          created_at: new Date('2024-01-04'),
          updated_at: new Date('2024-01-04')
        },
        {
          id: 5,
          email: 'patient2@example.com',
          password_hash: 'hashed',
          first_name: 'James',
          last_name: 'Davis',
          phone: '+1-555-0105',
          role: 'PATIENT',
          created_at: new Date('2024-01-05'),
          updated_at: new Date('2024-01-05')
        }
      ];
      setUsers(mockUsers);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUserSelect = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // User selection screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">
              🧠 Psychology Clinic Portal
            </h1>
            <p className="text-xl text-gray-600">
              Professional mental health services platform
            </p>
          </div>

          <Card className="max-w-4xl mx-auto">
            <CardHeader>
              <CardTitle className="text-center text-2xl">
                Select User to Continue
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-pulse text-gray-500">Loading users...</div>
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No users found. Create some users first!</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {users.map((user: User) => (
                    <Card 
                      key={user.id}
                      className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-blue-300"
                      onClick={() => handleUserSelect(user)}
                    >
                      <CardContent className="p-6">
                        <div className="text-center">
                          <div className="text-2xl mb-2">
                            {user.role === 'PATIENT' && '👤'}
                            {user.role === 'THERAPIST' && '🧑‍⚕️'}
                            {user.role === 'ADMINISTRATOR' && '👨‍💼'}
                          </div>
                          <h3 className="font-semibold text-lg">
                            {user.first_name} {user.last_name}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2">{user.email}</p>
                          <div className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {user.role}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Main application interface based on user role
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-800">
                🧠 Psychology Clinic
              </h1>
              <div className="text-sm text-gray-600">
                Welcome, {currentUser.first_name} {currentUser.last_name}
                <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                  {currentUser.role}
                </span>
              </div>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              Switch User
            </Button>
          </div>
        </div>
      </header>

      {/* Demo Mode Banner */}
      {isUsingMockData && (
        <Alert className="max-w-7xl mx-auto mx-4 sm:mx-6 lg:mx-8 mt-4 bg-yellow-50 border-yellow-200">
          <AlertDescription className="text-yellow-800">
            🔧 <strong>Demo Mode:</strong> Backend server not available. Using mock data to demonstrate functionality.
          </AlertDescription>
        </Alert>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-6">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            {currentUser.role === 'ADMINISTRATOR' && (
              <>
                <TabsTrigger value="users">Users</TabsTrigger>
                <TabsTrigger value="therapy-types">Therapy Types</TabsTrigger>
              </>
            )}
            <TabsTrigger value="therapists">
              {currentUser.role === 'PATIENT' ? 'Find Therapists' : 'Therapists'}
            </TabsTrigger>
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="messages">Messages</TabsTrigger>
          </TabsList>

          {/* Dashboard */}
          <TabsContent value="dashboard">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Total Users: {users.length}
                    </p>
                    <p className="text-sm text-gray-600">
                      Patients: {users.filter(u => u.role === 'PATIENT').length}
                    </p>
                    <p className="text-sm text-gray-600">
                      Therapists: {users.filter(u => u.role === 'THERAPIST').length}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Your Role</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-4xl mb-2">
                      {currentUser.role === 'PATIENT' && '👤'}
                      {currentUser.role === 'THERAPIST' && '🧑‍⚕️'}
                      {currentUser.role === 'ADMINISTRATOR' && '👨‍💼'}
                    </div>
                    <p className="font-medium">{currentUser.role}</p>
                    <p className="text-sm text-gray-600 mt-2">
                      {currentUser.role === 'PATIENT' && 'Book appointments, message therapists'}
                      {currentUser.role === 'THERAPIST' && 'Manage schedule, see patients'}
                      {currentUser.role === 'ADMINISTRATOR' && 'Full system management'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {currentUser.role === 'PATIENT' && (
                    <>
                      <Button size="sm" className="w-full">Book Appointment</Button>
                      <Button size="sm" variant="outline" className="w-full">View My Appointments</Button>
                    </>
                  )}
                  {currentUser.role === 'THERAPIST' && (
                    <>
                      <Button size="sm" className="w-full">View Schedule</Button>
                      <Button size="sm" variant="outline" className="w-full">Update Availability</Button>
                    </>
                  )}
                  {currentUser.role === 'ADMINISTRATOR' && (
                    <>
                      <Button size="sm" className="w-full">Manage Users</Button>
                      <Button size="sm" variant="outline" className="w-full">System Overview</Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* User Management (Admin only) */}
          {currentUser.role === 'ADMINISTRATOR' && (
            <TabsContent value="users">
              <UserManagement onUserChange={loadUsers} />
            </TabsContent>
          )}

          {/* Therapy Types (Admin only) */}
          {currentUser.role === 'ADMINISTRATOR' && (
            <TabsContent value="therapy-types">
              <TherapyTypeManagement />
            </TabsContent>
          )}

          {/* Therapist Profiles */}
          <TabsContent value="therapists">
            <TherapistProfiles currentUser={currentUser} />
          </TabsContent>

          {/* Appointments */}
          <TabsContent value="appointments">
            <AppointmentManagement currentUser={currentUser} />
          </TabsContent>

          {/* Messages */}
          <TabsContent value="messages">
            <MessagingSystem currentUser={currentUser} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;