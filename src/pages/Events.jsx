import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Calendar,
  Plus,
  MapPin,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  PartyPopper
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const EVENT_TYPES = [
  { value: "wedding", label: "Wedding", color: "bg-pink-100 text-pink-700", icon: "💒" },
  { value: "reunion", label: "Family Reunion", color: "bg-blue-100 text-blue-700", icon: "👨‍👩‍👧‍👦" },
  { value: "memorial", label: "Memorial", color: "bg-gray-100 text-gray-700", icon: "🕊️" },
  { value: "celebration", label: "Celebration", color: "bg-yellow-100 text-yellow-700", icon: "🎉" },
  { value: "meeting", label: "Meeting", color: "bg-purple-100 text-purple-700", icon: "📋" },
  { value: "announcement", label: "Announcement", color: "bg-green-100 text-green-700", icon: "📢" },
  { value: "other", label: "Other", color: "bg-orange-100 text-orange-700", icon: "📅" },
];

export default function Events() {
  const [statusFilter, setStatusFilter] = useState("upcoming");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    event_type: "celebration",
    event_date: "",
    event_time: "",
    location: "",
  });

  const queryClient = useQueryClient();

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-event_date'),
    initialData: [],
  });

  const { data: members } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list(),
    initialData: [],
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const createEventMutation = useMutation({
    mutationFn: (data) => base44.entities.Event.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowAddDialog(false);
      setNewEvent({
        title: "",
        description: "",
        event_type: "celebration",
        event_date: "",
        event_time: "",
        location: "",
      });
    },
  });

  const rsvpMutation = useMutation({
    mutationFn: ({ eventId, response }) => {
      const event = events.find(e => e.id === eventId);
      const attending = event.rsvp_attending || [];
      const notAttending = event.rsvp_not_attending || [];
      
      const newAttending = response === 'yes' 
        ? [...attending.filter(id => id !== user.id), user.id]
        : attending.filter(id => id !== user.id);
      
      const newNotAttending = response === 'no'
        ? [...notAttending.filter(id => id !== user.id), user.id]
        : notAttending.filter(id => id !== user.id);

      return base44.entities.Event.update(eventId, {
        rsvp_attending: newAttending,
        rsvp_not_attending: newNotAttending,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const filteredEvents = events.filter(event => {
    if (statusFilter === "all") return true;
    return event.status === statusFilter;
  });

  const handleCreateEvent = () => {
    const familyMember = members.find(m => m.user_id === user?.id);
    if (familyMember) {
      createEventMutation.mutate({
        ...newEvent,
        organizer_member_id: familyMember.id,
        status: 'upcoming',
        rsvp_enabled: true,
        rsvp_attending: [],
        rsvp_not_attending: [],
      });
    }
  };

  const getEventTypeInfo = (type) => {
    return EVENT_TYPES.find(t => t.value === type) || EVENT_TYPES[EVENT_TYPES.length - 1];
  };

  const getOrganizerName = (organizerId) => {
    const organizer = members.find(m => m.id === organizerId);
    return organizer?.full_name || "Unknown";
  };

  const hasUserRSVPd = (event) => {
    if (!user) return null;
    if (event.rsvp_attending?.includes(user.id)) return 'yes';
    if (event.rsvp_not_attending?.includes(user.id)) return 'no';
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Calendar className="w-10 h-10 text-amber-600" />
            Family Events
          </h1>
          <p className="text-gray-600">Stay connected with family gatherings and celebrations</p>
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between mb-4">
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList className="bg-gray-100">
                <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
                <TabsTrigger value="completed">Past Events</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </Tabs>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Event
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Event</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Event Title</Label>
                    <Input
                      value={newEvent.title}
                      onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                      placeholder="Event name"
                    />
                  </div>
                  <div>
                    <Label>Event Type</Label>
                    <Select
                      value={newEvent.event_type}
                      onValueChange={(value) => setNewEvent({...newEvent, event_type: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_TYPES.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.icon} {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={newEvent.description}
                      onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                      placeholder="Event details"
                      rows={4}
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Date</Label>
                      <Input
                        type="date"
                        value={newEvent.event_date}
                        onChange={(e) => setNewEvent({...newEvent, event_date: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Time</Label>
                      <Input
                        type="time"
                        value={newEvent.event_time}
                        onChange={(e) => setNewEvent({...newEvent, event_time: e.target.value})}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
                      placeholder="Event venue"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                  <Button 
                    onClick={handleCreateEvent}
                    disabled={!newEvent.title || !newEvent.event_date}
                    className="bg-amber-600 hover:bg-amber-700"
                  >
                    Create Event
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Events Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <Card key={i}>
                <Skeleton className="h-48 w-full" />
                <CardContent className="p-6 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              const typeInfo = getEventTypeInfo(event.event_type);
              const userRsvp = hasUserRSVPd(event);
              return (
                <Card 
                  key={event.id}
                  className="overflow-hidden hover:shadow-xl transition-all cursor-pointer group"
                  onClick={() => setSelectedEvent(event)}
                >
                  {event.image_url && (
                    <div className="h-48 overflow-hidden">
                      <img 
                        src={event.image_url} 
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                  )}
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <Badge className={typeInfo.color}>
                        {typeInfo.icon} {typeInfo.label}
                      </Badge>
                      {event.status === 'upcoming' && (
                        <Badge variant="outline" className="border-green-500 text-green-700">
                          Upcoming
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-amber-700 transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-gray-600 text-sm line-clamp-2 mb-4">{event.description}</p>
                    
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-amber-600" />
                        <span className="font-medium">
                          {new Date(event.event_date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      {event.event_time && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-600" />
                          <span>{event.event_time}</span>
                        </div>
                      )}
                      {event.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-amber-600" />
                          <span className="truncate">{event.location}</span>
                        </div>
                      )}
                      {event.rsvp_enabled && (
                        <div className="flex items-center gap-2 pt-2">
                          <Users className="w-4 h-4 text-green-600" />
                          <span className="font-medium text-green-700">
                            {event.rsvp_attending?.length || 0} attending
                          </span>
                        </div>
                      )}
                    </div>

                    {userRsvp && (
                      <div className={`mt-4 px-3 py-2 rounded-lg text-sm font-medium ${
                        userRsvp === 'yes' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {userRsvp === 'yes' ? '✓ You\'re attending' : '✗ You declined'}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-16 text-center">
              <Calendar className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No events found</p>
              <p className="text-gray-400 text-sm mt-2">Create the first family event!</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedEvent && (
            <>
              {selectedEvent.image_url && (
                <div className="h-64 -mt-6 -mx-6 mb-6 overflow-hidden">
                  <img 
                    src={selectedEvent.image_url} 
                    alt={selectedEvent.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <DialogHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <DialogTitle className="text-3xl mb-3">{selectedEvent.title}</DialogTitle>
                    <Badge className={getEventTypeInfo(selectedEvent.event_type).color + " text-base py-1 px-3"}>
                      {getEventTypeInfo(selectedEvent.event_type).icon} {getEventTypeInfo(selectedEvent.event_type).label}
                    </Badge>
                  </div>
                  <PartyPopper className="w-10 h-10 text-amber-500" />
                </div>
              </DialogHeader>

              <div className="space-y-6 mt-6">
                <p className="text-gray-700 leading-relaxed text-lg">{selectedEvent.description}</p>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-lg">
                    <Calendar className="w-6 h-6 text-amber-600" />
                    <div>
                      <p className="text-xs text-gray-500">Date</p>
                      <p className="font-semibold text-gray-900">
                        {new Date(selectedEvent.event_date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>

                  {selectedEvent.event_time && (
                    <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                      <Clock className="w-6 h-6 text-blue-600" />
                      <div>
                        <p className="text-xs text-gray-500">Time</p>
                        <p className="font-semibold text-gray-900">{selectedEvent.event_time}</p>
                      </div>
                    </div>
                  )}

                  {selectedEvent.location && (
                    <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg md:col-span-2">
                      <MapPin className="w-6 h-6 text-green-600" />
                      <div>
                        <p className="text-xs text-gray-500">Location</p>
                        <p className="font-semibold text-gray-900">{selectedEvent.location}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t pt-6">
                  <p className="text-sm text-gray-500 mb-2">Organized by</p>
                  <p className="font-semibold text-gray-900">{getOrganizerName(selectedEvent.organizer_member_id)}</p>
                </div>

                {selectedEvent.rsvp_enabled && user && (
                  <div className="border-t pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">RSVP</h3>
                        <p className="text-sm text-gray-600">
                          {selectedEvent.rsvp_attending?.length || 0} attending • {selectedEvent.rsvp_not_attending?.length || 0} not attending
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          rsvpMutation.mutate({ eventId: selectedEvent.id, response: 'yes' });
                        }}
                        className={`flex-1 ${hasUserRSVPd(selectedEvent) === 'yes' ? 'bg-green-600' : 'bg-gray-200 text-gray-700'}`}
                        disabled={rsvpMutation.isPending}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        I'm Attending
                      </Button>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          rsvpMutation.mutate({ eventId: selectedEvent.id, response: 'no' });
                        }}
                        variant="outline"
                        className={`flex-1 ${hasUserRSVPd(selectedEvent) === 'no' ? 'border-red-500 text-red-700' : ''}`}
                        disabled={rsvpMutation.isPending}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Can't Attend
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}