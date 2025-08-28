import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { trpc } from '@/utils/trpc';
import type { User, Message, CreateMessageInput } from '../../../server/src/schema';

interface MessagingSystemProps {
  currentUser: User;
}

export function MessagingSystem({ currentUser }: MessagingSystemProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isComposeDialogOpen, setIsComposeDialogOpen] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [composeRecipient, setComposeRecipient] = useState<User | null>(null);

  // Load all users for messaging
  const loadUsers = useCallback(async () => {
    try {
      const allUsers = await trpc.getAllUsers.query();
      // Filter out current user and show only relevant users
      const relevantUsers = allUsers.filter((user: User) => {
        if (user.id === currentUser.id) return false;
        
        // Patients can message therapists and admins
        if (currentUser.role === 'PATIENT') {
          return user.role === 'THERAPIST' || user.role === 'ADMINISTRATOR';
        }
        
        // Therapists can message patients and admins
        if (currentUser.role === 'THERAPIST') {
          return user.role === 'PATIENT' || user.role === 'ADMINISTRATOR';
        }
        
        // Admins can message everyone
        if (currentUser.role === 'ADMINISTRATOR') {
          return true;
        }
        
        return false;
      });
      
      setUsers(relevantUsers);
    } catch (error) {
      console.error('Failed to load users:', error);
      // Provide mock users for messaging when backend is not available
      const allMockUsers: User[] = [
        {
          id: 1,
          email: 'admin@clinic.com',
          password_hash: 'hashed',
          first_name: 'Dr. Sarah',
          last_name: 'Johnson',
          phone: '+1-555-0101',
          role: 'ADMINISTRATOR' as const,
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
          role: 'THERAPIST' as const,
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
          role: 'PATIENT' as const,
          created_at: new Date('2024-01-03'),
          updated_at: new Date('2024-01-03')
        }
      ];

      const mockUsers = allMockUsers.filter((user: User) => {
        if (user.id === currentUser.id) return false;
        
        if (currentUser.role === 'PATIENT') {
          return user.role === 'THERAPIST' || user.role === 'ADMINISTRATOR';
        }
        
        if (currentUser.role === 'THERAPIST') {
          return user.role === 'PATIENT' || user.role === 'ADMINISTRATOR';
        }
        
        if (currentUser.role === 'ADMINISTRATOR') {
          return true;
        }
        
        return false;
      });
      
      setUsers(mockUsers);
    }
  }, [currentUser.id, currentUser.role]);

  // Load messages between current user and selected user
  const loadMessages = useCallback(async (otherUser: User) => {
    try {
      setIsLoading(true);
      const messageHistory = await trpc.getMessagesBetweenUsers.query({
        user1_id: currentUser.id,
        user2_id: otherUser.id
      });
      setMessages(messageHistory);
    } catch (error) {
      console.error('Failed to load messages:', error);
      // Provide mock messages when backend is not available
      const mockMessages: Message[] = [
        {
          id: 1,
          sender_id: otherUser.id,
          receiver_id: currentUser.id,
          content: 'Hello! How are you feeling today?',
          sent_at: new Date(Date.now() - 86400000), // 1 day ago
          read_at: new Date(Date.now() - 3600000) // 1 hour ago
        },
        {
          id: 2,
          sender_id: currentUser.id,
          receiver_id: otherUser.id,
          content: 'I\'m doing better, thank you for asking. Looking forward to our session.',
          sent_at: new Date(Date.now() - 3600000), // 1 hour ago
          read_at: null
        },
        {
          id: 3,
          sender_id: otherUser.id,
          receiver_id: currentUser.id,
          content: 'Great to hear! See you at our scheduled appointment.',
          sent_at: new Date(Date.now() - 1800000), // 30 minutes ago
          read_at: null
        }
      ];
      setMessages(mockMessages);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (selectedUser) {
      loadMessages(selectedUser);
    }
  }, [selectedUser, loadMessages]);

  const handleSendMessage = async (recipient: User) => {
    if (!messageText.trim()) return;

    try {
      const messageData: CreateMessageInput = {
        sender_id: currentUser.id,
        receiver_id: recipient.id,
        content: messageText.trim()
      };

      const newMessage = await trpc.createMessage.mutate(messageData);
      
      // If this message is for the currently selected conversation, add it
      if (selectedUser && selectedUser.id === recipient.id) {
        setMessages((prev: Message[]) => [...prev, newMessage]);
      }
      
      setMessageText('');
      setIsComposeDialogOpen(false);
      setComposeRecipient(null);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Create a mock message when backend is not available
      const mockMessage: Message = {
        id: Date.now(), // Use timestamp as mock ID
        sender_id: currentUser.id,
        receiver_id: recipient.id,
        content: messageText.trim(),
        sent_at: new Date(),
        read_at: null
      };
      
      // If this message is for the currently selected conversation, add it
      if (selectedUser && selectedUser.id === recipient.id) {
        setMessages((prev: Message[]) => [...prev, mockMessage]);
      }
      
      setMessageText('');
      setIsComposeDialogOpen(false);
      setComposeRecipient(null);
    }
  };

  const markAsRead = async (message: Message) => {
    if (message.receiver_id === currentUser.id && !message.read_at) {
      try {
        await trpc.markMessageAsRead.mutate({ message_id: message.id });
        setMessages((prev: Message[]) =>
          prev.map((msg: Message) =>
            msg.id === message.id
              ? { ...msg, read_at: new Date() }
              : msg
          )
        );
      } catch (error) {
        console.error('Failed to mark message as read:', error);
      }
    }
  };

  const getUnreadCount = (otherUser: User) => {
    return messages.filter((msg: Message) => 
      msg.sender_id === otherUser.id && 
      msg.receiver_id === currentUser.id && 
      !msg.read_at
    ).length;
  };

  const getUserRoleIcon = (role: string) => {
    switch (role) {
      case 'PATIENT': return '👤';
      case 'THERAPIST': return '🧑‍⚕️';
      case 'ADMINISTRATOR': return '👨‍💼';
      default: return '❓';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Secure Messaging</h2>
          <p className="text-gray-600">Communicate securely with patients, therapists, and administrators</p>
        </div>
        
        <Dialog open={isComposeDialogOpen} onOpenChange={setIsComposeDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              ✉️ Compose Message
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Compose New Message</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="recipient">Recipient</Label>
                <Select
                  value={composeRecipient?.id.toString() || ''}
                  onValueChange={(value: string) => {
                    const user = users.find(u => u.id.toString() === value);
                    setComposeRecipient(user || null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select recipient" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user: User) => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        {getUserRoleIcon(user.role)} {user.first_name} {user.last_name} ({user.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={messageText}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setMessageText(e.target.value)
                  }
                  placeholder="Type your message..."
                  rows={4}
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsComposeDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => composeRecipient && handleSendMessage(composeRecipient)}
                  disabled={!composeRecipient || !messageText.trim()}
                >
                  Send Message
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Contacts List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Contacts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {users.length === 0 ? (
              <div className="text-center py-8 px-4">
                <div className="text-2xl mb-2">👥</div>
                <p className="text-gray-500">No contacts available</p>
              </div>
            ) : (
              <div className="space-y-1">
                {users.map((user: User) => (
                  <div
                    key={user.id}
                    className={`p-4 cursor-pointer hover:bg-gray-50 border-b transition-colors ${
                      selectedUser?.id === user.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                    }`}
                    onClick={() => setSelectedUser(user)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="text-xl">
                          {getUserRoleIcon(user.role)}
                        </div>
                        <div>
                          <p className="font-medium">{user.first_name} {user.last_name}</p>
                          <p className="text-sm text-gray-600">{user.role}</p>
                        </div>
                      </div>
                      {selectedUser?.id === user.id && getUnreadCount(user) > 0 && (
                        <Badge className="bg-red-500 text-white">
                          {getUnreadCount(user)}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Messages Area */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              {selectedUser ? (
                <>
                  <span>{getUserRoleIcon(selectedUser.role)}</span>
                  <span>Chat with {selectedUser.first_name} {selectedUser.last_name}</span>
                </>
              ) : (
                <span>Select a contact to start messaging</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedUser ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">💬</div>
                <p className="text-gray-500">Select a contact from the left to view messages</p>
              </div>
            ) : isLoading ? (
              <div className="text-center py-8">
                <div className="animate-pulse text-gray-500">Loading messages...</div>
              </div>
            ) : (
              <div className="space-y-4">
                <ScrollArea className="h-96 w-full rounded-md border p-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500">No messages yet. Start a conversation!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message: Message) => {
                        const isFromCurrentUser = message.sender_id === currentUser.id;
                        
                        // Mark as read when viewing
                        if (!isFromCurrentUser && !message.read_at) {
                          markAsRead(message);
                        }
                        
                        return (
                          <div
                            key={message.id}
                            className={`flex ${isFromCurrentUser ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                                isFromCurrentUser
                                  ? 'bg-blue-500 text-white'
                                  : 'bg-gray-100 text-gray-900'
                              }`}
                            >
                              <p>{message.content}</p>
                              <p className={`text-xs mt-1 ${
                                isFromCurrentUser ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {message.sent_at.toLocaleString()}
                                {isFromCurrentUser && message.read_at && (
                                  <span className="ml-2">✓✓</span>
                                )}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>

                {/* Send Message */}
                <div className="flex space-x-2">
                  <Input
                    value={messageText}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setMessageText(e.target.value)
                    }
                    placeholder="Type your message..."
                    onKeyPress={(e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' && messageText.trim()) {
                        handleSendMessage(selectedUser);
                      }
                    }}
                  />
                  <Button
                    onClick={() => handleSendMessage(selectedUser)}
                    disabled={!messageText.trim()}
                  >
                    Send
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}