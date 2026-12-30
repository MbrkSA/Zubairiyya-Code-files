import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Search, 
  User, 
  MapPin, 
  Briefcase,
  Phone,
  Mail,
  Heart,
  Calendar,
  GitBranch,
  MessageCircle,
  GraduationCap,
  Image,
  Clock
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RelationshipPath from "../components/RelationshipPath";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Members() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedMember, setSelectedMember] = useState(null);
  const navigate = useNavigate();

  const { data: members, isLoading } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list('-created_date'),
    initialData: [],
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // const generations = [...new Set(members.map(m => m.generation))].sort((a, b) => a - b); // Removed
  const patriarch = members.find(m => !m.father_id && !m.mother_id && m.gender === 'male'); // Updated patriarch definition
  const currentUserMember = members.find(m => m.user_id === user?.id);

  const filteredMembers = members.filter(member => {
    const matchesSearch = member.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         member.preferred_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         member.location?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Updated filter logic
    const matchesType = filterType === "all" || 
                       (filterType === "blood" && !member.married_into_family) ||
                       (filterType === "married_in" && member.married_into_family);
    
    return matchesSearch && matchesType;
  });

  const livingMembers = filteredMembers.filter(m => m.is_living);
  const deceasedMembers = filteredMembers.filter(m => !m.is_living);
  const bloodRelatives = members.filter(m => !m.married_into_family); // New derived state
  const marriedIn = members.filter(m => m.married_into_family); // New derived state


  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Family Members</h1>
          {/* Updated header description */}
          <p className="text-gray-600">
            {bloodRelatives.length} blood relatives and {marriedIn.length} spouses
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search by name, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            {/* Updated Tabs for filterType */}
            <Tabs value={filterType} onValueChange={setFilterType}>
              <TabsList className="bg-gray-100">
                <TabsTrigger value="all">All Members</TabsTrigger>
                <TabsTrigger value="blood">Blood Relatives</TabsTrigger>
                <TabsTrigger value="married_in">Married In</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex gap-4 mt-4 text-sm text-gray-600">
            <span className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              {livingMembers.length} Living
            </span>
            <span className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
              {deceasedMembers.length} Deceased
            </span>
          </div>
        </div>

        {/* Members Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Skeleton className="w-16 h-16 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMembers.map((member) => (
              <Card 
                key={member.id} 
                className="hover:shadow-xl transition-all cursor-pointer group overflow-hidden"
                onClick={() => setSelectedMember(member)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="relative">
                      {member.profile_photo ? (
                        <img 
                          src={member.profile_photo} 
                          alt={member.full_name}
                          className="w-16 h-16 rounded-full object-cover ring-4 ring-amber-100"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center ring-4 ring-amber-100">
                          <User className="w-8 h-8 text-white" />
                        </div>
                      )}
                      <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${
                        member.is_living ? 'bg-green-500' : 'bg-gray-400'
                      }`}></div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate group-hover:text-amber-700 transition-colors">
                        {member.full_name}
                      </h3>
                      {member.preferred_name && member.preferred_name !== member.full_name && (
                        <p className="text-sm text-gray-500 truncate">"{member.preferred_name}"</p>
                      )}
                      {/* Added maiden_name */}
                      {member.maiden_name && (
                        <p className="text-xs text-pink-600 truncate">née {member.maiden_name}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {/* Conditional badge for married_into_family status */}
                        {member.married_into_family ? (
                          <Badge className="text-xs bg-pink-100 text-pink-700">
                            <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                            Married In
                          </Badge>
                        ) : (
                          <Badge className="text-xs bg-amber-100 text-amber-700">
                            Blood Relative
                          </Badge>
                        )}
                        {member.gender && (
                          <Badge variant="outline" className="text-xs">
                            {member.gender === 'male' ? '♂' : '♀'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-gray-600">
                    {member.occupation && (
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{member.occupation}</span>
                      </div>
                    )}
                    {member.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{member.location}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!isLoading && filteredMembers.length === 0 && (
          <Card>
            <CardContent className="p-16 text-center">
              <User className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No members found</p>
              <p className="text-gray-400 text-sm mt-2">Try adjusting your search or filters</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Member Detail Dialog */}
      <Dialog open={!!selectedMember} onOpenChange={() => setSelectedMember(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedMember && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-6">
                  {selectedMember.profile_photo ? (
                    <img 
                      src={selectedMember.profile_photo} 
                      alt={selectedMember.full_name}
                      className="w-24 h-24 rounded-full object-cover ring-4 ring-amber-200"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center ring-4 ring-amber-200">
                      <User className="w-12 h-12 text-white" />
                    </div>
                  )}
                  <div className="flex-1">
                    <DialogTitle className="text-2xl mb-2">{selectedMember.full_name}</DialogTitle>
                    {selectedMember.preferred_name && selectedMember.preferred_name !== selectedMember.full_name && (
                      <p className="text-gray-600 italic mb-3">Known as "{selectedMember.preferred_name}"</p>
                    )}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <Badge className="bg-green-600">Generation {selectedMember.generation}</Badge>
                      <Badge variant={selectedMember.is_living ? "default" : "secondary"}>
                        {selectedMember.is_living ? <><Heart className="w-3 h-3 mr-1" /> Living</> : 'Deceased'}
                      </Badge>
                      {selectedMember.branch_name && (
                        <Badge variant="outline">{selectedMember.branch_name}</Badge>
                      )}
                    </div>
                    {selectedMember.user_id && currentUserMember && selectedMember.id !== currentUserMember.id && (
                      <Button 
                        onClick={() => navigate(createPageUrl("Messages"))}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Send Message
                      </Button>
                    )}
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6 mt-6">
                {/* Relationship Paths */}
                <div className="space-y-4 p-4 bg-amber-50 rounded-lg border-2 border-amber-200">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <GitBranch className="w-5 h-5 text-amber-600" />
                    Family Connections
                  </h3>
                  
                  {patriarch && selectedMember.id !== patriarch.id && (
                    <RelationshipPath
                      members={members}
                      fromMemberId={selectedMember.id}
                      toMemberId={patriarch.id}
                      toMemberName={patriarch.preferred_name || patriarch.full_name}
                    />
                  )}
                  
                  {currentUserMember && currentUserMember.id !== selectedMember.id && (
                    <div className="pt-3 border-t border-amber-200">
                      <RelationshipPath
                        members={members}
                        fromMemberId={currentUserMember.id}
                        toMemberId={selectedMember.id}
                        toMemberName="You"
                      />
                      <p className="text-sm text-amber-800 mt-2 font-medium">
                        This is how {selectedMember.preferred_name || selectedMember.full_name.split(' ')[0]} is related to you
                      </p>
                    </div>
                  )}
                </div>

                {/* Rest of profile details */}
                <div className="grid md:grid-cols-2 gap-4">
                  {selectedMember.birth_date && (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Calendar className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Born</p>
                        <p className="font-medium">{new Date(selectedMember.birth_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  )}
                  {selectedMember.occupation && (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Briefcase className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Occupation</p>
                        <p className="font-medium">{selectedMember.occupation}</p>
                      </div>
                    </div>
                  )}
                  {selectedMember.location && (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Location</p>
                        <p className="font-medium">{selectedMember.location}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bio */}
                {selectedMember.bio && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Biography</h3>
                    <p className="text-gray-600 leading-relaxed">{selectedMember.bio}</p>
                  </div>
                )}

                {/* Education */}
                {selectedMember.education && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-green-600" />
                      Education
                    </h3>
                    <p className="text-gray-600 leading-relaxed">{selectedMember.education}</p>
                  </div>
                )}

                {/* Achievements */}
                {selectedMember.achievements && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Achievements</h3>
                    <p className="text-gray-600 leading-relaxed">{selectedMember.achievements}</p>
                  </div>
                )}

                {/* Life Events Timeline */}
                {selectedMember.life_events && selectedMember.life_events.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-green-600" />
                      Life Events
                    </h3>
                    <div className="space-y-3">
                      {selectedMember.life_events.sort((a, b) => (a.year || '').localeCompare(b.year || '')).map((event, index) => (
                        <div key={index} className="flex gap-3 pb-3 border-b last:border-b-0">
                          <div className="flex-shrink-0 w-16 text-right">
                            <span className="font-bold text-green-700">{event.year}</span>
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 text-sm">{event.title}</h4>
                            {event.description && (
                              <p className="text-gray-600 text-sm mt-1">{event.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Media Gallery */}
                {selectedMember.media_gallery && selectedMember.media_gallery.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Image className="w-5 h-5 text-green-600" />
                      Photos & Videos
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedMember.media_gallery.map((media, index) => (
                        <div key={index} className="relative group">
                          {media.type === 'photo' ? (
                            <img
                              src={media.url}
                              alt={media.caption || ''}
                              className="w-full h-24 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                            />
                          ) : (
                            <video
                              src={media.url}
                              className="w-full h-24 object-cover rounded-lg"
                              controls
                            />
                          )}
                          {media.caption && (
                            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-1 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                              {media.caption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Contact */}
                {(selectedMember.phone || selectedMember.email) && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">Contact Information</h3>
                    <div className="space-y-2">
                      {selectedMember.phone && (
                        <div className="flex items-center gap-3 text-gray-600">
                          <Phone className="w-4 h-4" />
                          <a href={`tel:${selectedMember.phone}`} className="hover:text-amber-600">
                            {selectedMember.phone}
                          </a>
                        </div>
                      )}
                      {selectedMember.email && (
                        <div className="flex items-center gap-3 text-gray-600">
                          <Mail className="w-4 h-4" />
                          <a href={`mailto:${selectedMember.email}`} className="hover:text-amber-600">
                            {selectedMember.email}
                          </a>
                        </div>
                      )}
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