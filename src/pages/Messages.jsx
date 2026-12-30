import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  MessageCircle, 
  Send,
  User,
  Search,
  Users,
  Plus,
  ArrowLeft,
  Paperclip,
  Image as ImageIcon
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";

export default function Messages() {
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: conversations, isLoading: loadingConversations } = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const allConvs = await base44.entities.Conversation.list('-last_message_time');
      return allConvs.filter(c => c.participants?.includes(user.id));
    },
    enabled: !!user?.id,
    initialData: [],
    refetchInterval: 5000, // Refresh every 5 seconds for new messages
  });

  const { data: messages, isLoading: loadingMessages } = useQuery({
    queryKey: ['messages', selectedConversation?.id],
    queryFn: () => base44.entities.Message.filter(
      { conversation_id: selectedConversation.id },
      'created_date'
    ),
    enabled: !!selectedConversation,
    initialData: [],
    refetchInterval: 3000, // Refresh every 3 seconds
  });

  const { data: members } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list(),
    initialData: [],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData) => {
      const message = await base44.entities.Message.create(messageData);
      
      // Update conversation
      await base44.entities.Conversation.update(selectedConversation.id, {
        last_message: messageData.content,
        last_message_time: new Date().toISOString(),
        last_message_sender: user.full_name,
      });
      
      return message;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setMessageInput("");
    },
  });

  const createConversationMutation = useMutation({
    mutationFn: async ({ participantId, participantName }) => {
      // Check if conversation already exists
      const existing = conversations.find(c => 
        c.conversation_type === 'direct' && 
        c.participants.includes(participantId) &&
        c.participants.includes(user.id)
      );
      
      if (existing) return existing;
      
      // Create new conversation
      return await base44.entities.Conversation.create({
        conversation_type: 'direct',
        participants: [user.id, participantId],
        participant_names: {
          [user.id]: user.full_name,
          [participantId]: participantName
        },
        unread_count: {
          [user.id]: 0,
          [participantId]: 0
        }
      });
    },
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setSelectedConversation(conversation);
      setShowNewChat(false);
    },
  });

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversation) return;

    sendMessageMutation.mutate({
      conversation_id: selectedConversation.id,
      sender_id: user.id,
      sender_name: user.full_name,
      content: messageInput,
      message_type: 'text',
    });
  };

  const handleStartChat = (member) => {
    createConversationMutation.mutate({
      participantId: member.user_id,
      participantName: member.preferred_name || member.full_name,
    });
  };

  const getOtherParticipantName = (conversation) => {
    if (conversation.conversation_type === 'group') {
      return conversation.title || 'Group Chat';
    }
    const otherUserId = conversation.participants.find(id => id !== user?.id);
    return conversation.participant_names?.[otherUserId] || 'Unknown';
  };

  const filteredMembers = members.filter(m => 
    m.user_id && 
    m.user_id !== user?.id &&
    (m.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     m.preferred_name?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <MessageCircle className="w-10 h-10 text-amber-600" />
            Family Messages
          </h1>
          <p className="text-gray-600">Stay connected with your family</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-250px)]">
          {/* Conversations List */}
          <Card className="overflow-hidden shadow-lg">
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white p-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Conversations</h2>
              <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-white/20 hover:bg-white/30">
                    <Plus className="w-4 h-4 mr-1" />
                    New
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Start New Conversation</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search family members..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <div className="max-h-96 overflow-y-auto space-y-2">
                      {filteredMembers.map(member => (
                        <button
                          key={member.id}
                          onClick={() => handleStartChat(member)}
                          className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-amber-50 transition-colors"
                        >
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                          </div>
                          <div className="text-left flex-1">
                            <p className="font-medium text-gray-900">
                              {member.preferred_name || member.full_name}
                            </p>
                            <p className="text-xs text-gray-500">{member.occupation}</p>
                          </div>
                        </button>
                      ))}
                      {filteredMembers.length === 0 && (
                        <p className="text-center text-gray-500 py-8">No members found</p>
                      )}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <CardContent className="p-0 overflow-y-auto h-full">
              {loadingConversations ? (
                <div className="p-4 space-y-3">
                  {Array(5).fill(0).map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="w-12 h-12 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="p-8 text-center">
                  <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No conversations yet</p>
                  <Button onClick={() => setShowNewChat(true)} className="bg-amber-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Start a conversation
                  </Button>
                </div>
              ) : (
                <div className="divide-y">
                  {conversations.map(conv => (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv)}
                      className={`w-full flex items-start gap-3 p-4 hover:bg-amber-50 transition-colors ${
                        selectedConversation?.id === conv.id ? 'bg-amber-100' : ''
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                        {conv.conversation_type === 'group' ? (
                          <Users className="w-6 h-6 text-white" />
                        ) : (
                          <User className="w-6 h-6 text-white" />
                        )}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-semibold text-gray-900 truncate">
                            {getOtherParticipantName(conv)}
                          </p>
                          {conv.last_message_time && (
                            <span className="text-xs text-gray-500">
                              {format(new Date(conv.last_message_time), 'h:mm a')}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 truncate">
                          {conv.last_message_sender && conv.last_message_sender !== user?.full_name
                            ? `${conv.last_message_sender}: `
                            : ''}
                          {conv.last_message || 'No messages yet'}
                        </p>
                      </div>
                      {conv.unread_count?.[user?.id] > 0 && (
                        <Badge className="bg-amber-600">
                          {conv.unread_count[user.id]}
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chat Area */}
          <Card className="lg:col-span-2 overflow-hidden shadow-lg flex flex-col">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white p-4 flex items-center gap-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="lg:hidden text-white hover:bg-white/20"
                    onClick={() => setSelectedConversation(null)}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                    {selectedConversation.conversation_type === 'group' ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      <User className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">
                      {getOtherParticipantName(selectedConversation)}
                    </h3>
                    <p className="text-xs text-amber-100">
                      {selectedConversation.conversation_type === 'group' 
                        ? `${selectedConversation.participants.length} members`
                        : 'Family Member'}
                    </p>
                  </div>
                </div>

                {/* Messages */}
                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-br from-gray-50 to-amber-50">
                  {loadingMessages ? (
                    <div className="space-y-4">
                      {Array(5).fill(0).map((_, i) => (
                        <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                          <Skeleton className="h-16 w-3/4 rounded-2xl" />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">No messages yet</p>
                        <p className="text-sm text-gray-400 mt-2">Start the conversation!</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {messages.map((msg) => {
                        const isOwnMessage = msg.sender_id === user?.id;
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`max-w-[70%] ${isOwnMessage ? 'order-2' : 'order-1'}`}>
                              {!isOwnMessage && (
                                <p className="text-xs text-gray-500 mb-1 ml-3">
                                  {msg.sender_name}
                                </p>
                              )}
                              <div
                                className={`rounded-2xl px-4 py-2 ${
                                  isOwnMessage
                                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-br-sm'
                                    : 'bg-white text-gray-900 rounded-bl-sm shadow-md'
                                }`}
                              >
                                <p className="text-sm leading-relaxed">{msg.content}</p>
                                <p
                                  className={`text-xs mt-1 ${
                                    isOwnMessage ? 'text-amber-100' : 'text-gray-500'
                                  }`}
                                >
                                  {format(new Date(msg.created_date), 'h:mm a')}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </CardContent>

                {/* Message Input */}
                <div className="p-4 bg-white border-t">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Type your message..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      rows={1}
                      className="resize-none"
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={!messageInput.trim() || sendMessageMutation.isPending}
                      className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                    >
                      <Send className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <CardContent className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageCircle className="w-24 h-24 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg mb-2">Select a conversation</p>
                  <p className="text-gray-400 text-sm">Choose a conversation to start messaging</p>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}