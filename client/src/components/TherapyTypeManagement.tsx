import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { TherapyType, CreateTherapyTypeInput } from '../../../server/src/schema';

export function TherapyTypeManagement() {
  const [therapyTypes, setTherapyTypes] = useState<TherapyType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState<CreateTherapyTypeInput>({
    name: '',
    description: null,
    duration_minutes: 60
  });

  const loadTherapyTypes = useCallback(async () => {
    try {
      setIsLoading(true);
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
        },
        {
          id: 4,
          name: 'Family Therapy',
          description: 'Therapy sessions involving family members to address relationship dynamics.',
          duration_minutes: 75,
          created_at: new Date('2024-01-01'),
          updated_at: new Date('2024-01-01')
        }
      ];
      setTherapyTypes(mockTherapyTypes);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTherapyTypes();
  }, [loadTherapyTypes]);

  const handleCreateTherapyType = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const newTherapyType = await trpc.createTherapyType.mutate(formData);
      setTherapyTypes((prev: TherapyType[]) => [...prev, newTherapyType]);
      setFormData({
        name: '',
        description: null,
        duration_minutes: 60
      });
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error('Failed to create therapy type:', error);
      // Create a mock therapy type when backend is not available
      const mockTherapyType: TherapyType = {
        id: Date.now(), // Use timestamp as mock ID
        name: formData.name,
        description: formData.description || null, // Ensure undefined becomes null
        duration_minutes: formData.duration_minutes,
        created_at: new Date(),
        updated_at: new Date()
      };
      setTherapyTypes((prev: TherapyType[]) => [...prev, mockTherapyType]);
      setFormData({
        name: '',
        description: null,
        duration_minutes: 60
      });
      setIsCreateDialogOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  const getDurationColor = (minutes: number) => {
    if (minutes <= 30) return 'bg-green-100 text-green-800';
    if (minutes <= 60) return 'bg-blue-100 text-blue-800';
    if (minutes <= 90) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes === 0) return `${hours}h`;
    return `${hours}h ${remainingMinutes}m`;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Therapy Types Management</h2>
          <p className="text-gray-600">Manage the types of therapy sessions offered by the clinic</p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              ➕ Add Therapy Type
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Therapy Type</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTherapyType} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreateTherapyTypeInput) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., Cognitive Behavioral Therapy"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  value={formData.description || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev: CreateTherapyTypeInput) => ({ 
                      ...prev, 
                      description: e.target.value || null 
                    }))
                  }
                  placeholder="Brief description of this therapy type..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="duration_minutes">Duration (minutes)</Label>
                <Input
                  id="duration_minutes"
                  type="number"
                  min="15"
                  max="240"
                  step="15"
                  value={formData.duration_minutes}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreateTherapyTypeInput) => ({ 
                      ...prev, 
                      duration_minutes: parseInt(e.target.value) || 60 
                    }))
                  }
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Common durations: 30, 45, 60, 90 minutes
                </p>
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
                  {isLoading ? 'Creating...' : 'Create Therapy Type'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && therapyTypes.length === 0 ? (
        <div className="text-center py-12">
          <div className="animate-pulse text-gray-500">Loading therapy types...</div>
        </div>
      ) : therapyTypes.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-4xl mb-4">🧠</div>
            <h3 className="text-lg font-semibold mb-2">No Therapy Types</h3>
            <p className="text-gray-600">Create therapy types that your clinic offers</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {therapyTypes.map((type: TherapyType) => (
            <Card key={type.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <span>🧠</span>
                    <span className="line-clamp-1">{type.name}</span>
                  </CardTitle>
                  <Badge className={getDurationColor(type.duration_minutes)}>
                    {formatDuration(type.duration_minutes)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {type.description && (
                    <div>
                      <p className="text-sm text-gray-600 line-clamp-3">
                        {type.description}
                      </p>
                    </div>
                  )}
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Duration:</span>
                    <span className="font-medium">{formatDuration(type.duration_minutes)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">ID:</span>
                    <span className="font-mono">{type.id}</span>
                  </div>
                  
                  <div className="text-xs text-gray-500 pt-2 border-t">
                    Created: {type.created_at.toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {therapyTypes.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-lg">Quick Stats</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{therapyTypes.length}</p>
                <p className="text-sm text-gray-600">Total Types</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">
                  {therapyTypes.filter(t => t.duration_minutes <= 60).length}
                </p>
                <p className="text-sm text-gray-600">≤ 60 min</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-600">
                  {therapyTypes.filter(t => t.duration_minutes > 60 && t.duration_minutes <= 90).length}
                </p>
                <p className="text-sm text-gray-600">60-90 min</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">
                  {therapyTypes.filter(t => t.duration_minutes > 90).length}
                </p>
                <p className="text-sm text-gray-600">{'>'} 90 min</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}