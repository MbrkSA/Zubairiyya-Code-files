import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { 
  User, 
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  Edit,
  Save,
  X,
  Shield,
  Bell,
  GitBranch,
  Users,
  Heart,
  Link as LinkIcon,
  GraduationCap,
  Image,
  Video,
  Upload,
  Plus,
  Trash2,
  Clock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import RelationshipPath from "../components/RelationshipPath";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [editedMember, setEditedMember] = useState(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const queryClient = useQueryClient();

  const { data: user, isLoading: loadingUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: allMembers } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list(),
    initialData: [],
  });

  const { data: familyMember, isLoading: loadingMember } = useQuery({
    queryKey: ['myFamilyMember', user?.family_member_id],
    queryFn: async () => {
      if (!user?.family_member_id) return null;
      const members = await base44.entities.FamilyMember.filter({ id: user.family_member_id });
      return members[0] || null;
    },
    enabled: !!user?.family_member_id,
  });

  const updateMemberMutation = useMutation({
    mutationFn: (data) => base44.entities.FamilyMember.update(familyMember.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myFamilyMember'] });
      queryClient.invalidateQueries({ queryKey: ['familyMembers'] });
      setIsEditing(false);
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });

  const handleEdit = () => {
    setEditedMember({ ...familyMember });
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editedMember) {
      updateMemberMutation.mutate(editedMember);
    }
  };

  const handleCancel = () => {
    setEditedMember(null);
    setIsEditing(false);
  };

  const handleNotificationToggle = (key, value) => {
    const newPrefs = {
      ...(user.notification_preferences || {}),
      [key]: value
    };
    updateUserMutation.mutate({ notification_preferences: newPrefs });
  };

  const handleMediaUpload = async (e, type) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedMedia = [];
      for (const file of files) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        uploadedMedia.push({
          url: file_url,
          type: type,
          caption: '',
          date: new Date().toISOString()
        });
      }

      const currentGallery = editedMember?.media_gallery || [];
      setEditedMember({
        ...editedMember,
        media_gallery: [...currentGallery, ...uploadedMedia]
      });
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploadingMedia(false);
    }
  };

  const removeMedia = (index) => {
    const newGallery = [...(editedMember?.media_gallery || [])];
    newGallery.splice(index, 1);
    setEditedMember({...editedMember, media_gallery: newGallery});
  };

  const addLifeEvent = () => {
    const currentEvents = editedMember?.life_events || [];
    setEditedMember({
      ...editedMember,
      life_events: [...currentEvents, { year: '', title: '', description: '' }]
    });
  };

  const updateLifeEvent = (index, field, value) => {
    const newEvents = [...(editedMember?.life_events || [])];
    newEvents[index] = { ...newEvents[index], [field]: value };
    setEditedMember({...editedMember, life_events: newEvents});
  };

  const removeLifeEvent = (index) => {
    const newEvents = [...(editedMember?.life_events || [])];
    newEvents.splice(index, 1);
    setEditedMember({...editedMember, life_events: newEvents});
  };

  // Get family relationships
  const getFather = () => familyMember?.father_id ? allMembers.find(m => m.id === familyMember.father_id) : null;
  const getMother = () => familyMember?.mother_id ? allMembers.find(m => m.id === familyMember.mother_id) : null;
  const getSpouses = () => familyMember?.spouse_ids?.map(id => allMembers.find(m => m.id === id)).filter(Boolean) || [];
  const getChildren = () => allMembers.filter(m => m.father_id === familyMember?.id || m.mother_id === familyMember?.id);
  const getSiblings = () => {
    if (!familyMember) return [];
    return allMembers.filter(m => 
      m.id !== familyMember.id && 
      (m.father_id === familyMember.father_id || m.mother_id === familyMember.mother_id) &&
      (m.father_id || m.mother_id)
    );
  };

  const patriarch = allMembers.find(m => m.generation === 1 && m.gender === 'male');

  if (loadingUser || loadingMember) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  const displayMember = isEditing ? editedMember : familyMember;
  const father = getFather();
  const mother = getMother();
  const spouses = getSpouses();
  const children = getChildren();
  const siblings = getSiblings();

  const FamilyMemberCard = ({ member, relation }) => (
    <Link to={createPageUrl("Members")} className="group">
      <Card className="hover:shadow-lg transition-all cursor-pointer h-full">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            {member.profile_photo ? (
              <img 
                src={member.profile_photo} 
                alt={member.full_name}
                className="w-12 h-12 rounded-full object-cover ring-2 ring-amber-200"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center ring-2 ring-amber-200">
                <User className="w-6 h-6 text-white" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-amber-700 font-medium">{relation}</p>
              <p className="font-semibold text-gray-900 truncate group-hover:text-amber-700 transition-colors">
                {member.preferred_name || member.full_name}
              </p>
              {member.occupation && (
                <p className="text-xs text-gray-500 truncate">{member.occupation}</p>
              )}
            </div>
            {member.is_living && (
              <Heart className="w-4 h-4 text-green-500" fill="currentColor" />
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">My Profile</h1>
          <p className="text-gray-600">Manage your family profile and account settings</p>
        </div>

        {/* Profile Card */}
        <Card className="mb-6 overflow-hidden shadow-lg">
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 h-32"></div>
          <CardContent className="relative pt-16 pb-8">
            <div className="absolute -top-16 left-1/2 transform -translate-x-1/2">
              {displayMember?.profile_photo ? (
                <img 
                  src={displayMember.profile_photo}
                  alt={displayMember.full_name}
                  className="w-32 h-32 rounded-full object-cover ring-8 ring-white shadow-xl"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center ring-8 ring-white shadow-xl">
                  <User className="w-16 h-16 text-white" />
                </div>
              )}
            </div>

            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {displayMember?.full_name || user?.full_name}
              </h2>
              {displayMember?.preferred_name && displayMember.preferred_name !== displayMember.full_name && (
                <p className="text-gray-600 italic mb-3">Known as "{displayMember.preferred_name}"</p>
              )}
              {displayMember?.maiden_name && (
                <p className="text-pink-600 font-medium mb-3">née {displayMember.maiden_name}</p>
              )}
              <div className="flex flex-wrap gap-2 justify-center">
                {displayMember?.married_into_family ? (
                  <Badge className="bg-pink-600">
                    <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                    Married Into Family
                  </Badge>
                ) : (
                  <Badge className="bg-amber-600">Blood Relative</Badge>
                )}
                {displayMember?.branch_name && (
                  <Badge variant="outline">{displayMember.branch_name}</Badge>
                )}
                {user?.role === 'admin' && (
                  <Badge className="bg-purple-600">
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </Badge>
                )}
                {displayMember?.is_living && (
                  <Badge className="bg-green-600">
                    <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                    Living
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex justify-center gap-3">
              {!isEditing ? (
                <Button onClick={handleEdit} className="bg-amber-600 hover:bg-amber-700">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              ) : (
                <>
                  <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </Button>
                  <Button onClick={handleCancel} variant="outline">
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-amber-600" />
                  Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div>
                      <Label>Full Name</Label>
                      <Input
                        value={editedMember?.full_name || ''}
                        onChange={(e) => setEditedMember({...editedMember, full_name: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Preferred Name</Label>
                      <Input
                        value={editedMember?.preferred_name || ''}
                        onChange={(e) => setEditedMember({...editedMember, preferred_name: e.target.value})}
                        placeholder="Nickname or common name"
                      />
                    </div>
                    <div>
                      <Label>Birth Date</Label>
                      <Input
                        type="date"
                        value={editedMember?.birth_date || ''}
                        onChange={(e) => setEditedMember({...editedMember, birth_date: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Occupation</Label>
                      <Input
                        value={editedMember?.occupation || ''}
                        onChange={(e) => setEditedMember({...editedMember, occupation: e.target.value})}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {displayMember?.birth_date && (
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Birth Date</p>
                          <p className="font-medium text-gray-900">
                            {new Date(displayMember.birth_date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                    )}
                    {displayMember?.occupation && (
                      <div className="flex items-center gap-3">
                        <Briefcase className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Occupation</p>
                          <p className="font-medium text-gray-900">{displayMember.occupation}</p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-amber-600" />
                  Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={editedMember?.email || user?.email || ''}
                        onChange={(e) => setEditedMember({...editedMember, email: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input
                        value={editedMember?.phone || ''}
                        onChange={(e) => setEditedMember({...editedMember, phone: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Location</Label>
                      <Input
                        value={editedMember?.location || ''}
                        onChange={(e) => setEditedMember({...editedMember, location: e.target.value})}
                        placeholder="City, Country"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Email</p>
                        <p className="font-medium text-gray-900">{displayMember?.email || user?.email}</p>
                      </div>
                    </div>
                    {displayMember?.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Phone</p>
                          <p className="font-medium text-gray-900">{displayMember.phone}</p>
                        </div>
                      </div>
                    )}
                    {displayMember?.location && (
                      <div className="flex items-center gap-3">
                        <MapPin className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Location</p>
                          <p className="font-medium text-gray-900">{displayMember.location}</p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Biography & Achievements */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>About Me</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div>
                      <Label>Biography</Label>
                      <Textarea
                        value={editedMember?.bio || ''}
                        onChange={(e) => setEditedMember({...editedMember, bio: e.target.value})}
                        placeholder="Tell your story..."
                        rows={4}
                      />
                    </div>
                    <div>
                      <Label>Achievements</Label>
                      <Textarea
                        value={editedMember?.achievements || ''}
                        onChange={(e) => setEditedMember({...editedMember, achievements: e.target.value})}
                        placeholder="Notable achievements and contributions"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label>Education</Label>
                      <Textarea
                        value={editedMember?.education || ''}
                        onChange={(e) => setEditedMember({...editedMember, education: e.target.value})}
                        placeholder="Educational background and degrees"
                        rows={3}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {displayMember?.bio && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Biography</h4>
                        <p className="text-gray-600 leading-relaxed">{displayMember.bio}</p>
                      </div>
                    )}
                    {displayMember?.education && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <GraduationCap className="w-5 h-5 text-green-600" />
                          Education
                        </h4>
                        <p className="text-gray-600 leading-relaxed">{displayMember.education}</p>
                      </div>
                    )}
                    {displayMember?.achievements && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Achievements</h4>
                        <p className="text-gray-600 leading-relaxed">{displayMember.achievements}</p>
                      </div>
                    )}
                    {!displayMember?.bio && !displayMember?.achievements && !displayMember?.education && (
                      <p className="text-gray-400 text-center py-8">
                        No biography, education or achievements added yet. Click "Edit Profile" to add them.
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Life Events Timeline */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-green-600" />
                  Life Events Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    {(editedMember?.life_events || []).map((event, index) => (
                      <div key={index} className="p-4 border rounded-lg space-y-3 bg-gray-50">
                        <div className="flex items-center justify-between">
                          <Label>Event {index + 1}</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeLifeEvent(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <Input
                          placeholder="Year (e.g., 1990)"
                          value={event.year || ''}
                          onChange={(e) => updateLifeEvent(index, 'year', e.target.value)}
                        />
                        <Input
                          placeholder="Event title"
                          value={event.title || ''}
                          onChange={(e) => updateLifeEvent(index, 'title', e.target.value)}
                        />
                        <Textarea
                          placeholder="Event description"
                          value={event.description || ''}
                          onChange={(e) => updateLifeEvent(index, 'description', e.target.value)}
                          rows={2}
                        />
                      </div>
                    ))}
                    <Button onClick={addLifeEvent} variant="outline" className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Life Event
                    </Button>
                  </>
                ) : (
                  <>
                    {displayMember?.life_events && displayMember.life_events.length > 0 ? (
                      <div className="space-y-4">
                        {displayMember.life_events.sort((a, b) => (a.year || '').localeCompare(b.year || '')).map((event, index) => (
                          <div key={index} className="flex gap-4 pb-4 border-b last:border-b-0">
                            <div className="flex-shrink-0 w-20 text-right">
                              <span className="text-lg font-bold text-green-700">{event.year}</span>
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">{event.title}</h4>
                              {event.description && (
                                <p className="text-gray-600 mt-1">{event.description}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 text-center py-8">
                        No life events added yet. Click "Edit Profile" to add milestones.
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Media Gallery */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="w-5 h-5 text-green-600" />
                  Photos & Videos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {(editedMember?.media_gallery || []).map((media, index) => (
                        <div key={index} className="relative group">
                          {media.type === 'photo' ? (
                            <img
                              src={media.url}
                              alt={media.caption || ''}
                              className="w-full h-32 object-cover rounded-lg"
                            />
                          ) : (
                            <video
                              src={media.url}
                              className="w-full h-32 object-cover rounded-lg"
                              controls
                            />
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removeMedia(index)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" disabled={uploadingMedia}>
                        <Upload className="w-4 h-4 mr-2" />
                        <label className="cursor-pointer">
                          {uploadingMedia ? 'Uploading...' : 'Add Photos'}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => handleMediaUpload(e, 'photo')}
                            disabled={uploadingMedia}
                          />
                        </label>
                      </Button>
                      <Button variant="outline" className="flex-1" disabled={uploadingMedia}>
                        <Video className="w-4 h-4 mr-2" />
                        <label className="cursor-pointer">
                          {uploadingMedia ? 'Uploading...' : 'Add Videos'}
                          <input
                            type="file"
                            accept="video/*"
                            multiple
                            className="hidden"
                            onChange={(e) => handleMediaUpload(e, 'video')}
                            disabled={uploadingMedia}
                          />
                        </label>
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    {displayMember?.media_gallery && displayMember.media_gallery.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {displayMember.media_gallery.map((media, index) => (
                          <div key={index} className="relative group cursor-pointer">
                            {media.type === 'photo' ? (
                              <img
                                src={media.url}
                                alt={media.caption || ''}
                                className="w-full h-32 object-cover rounded-lg hover:opacity-90 transition-opacity"
                              />
                            ) : (
                              <video
                                src={media.url}
                                className="w-full h-32 object-cover rounded-lg"
                                controls
                              />
                            )}
                            {media.caption && (
                              <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                {media.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 text-center py-8">
                        No photos or videos added yet. Click "Edit Profile" to upload media.
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Notification Settings */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-600" />
                  Notification Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Event Notifications</p>
                    <p className="text-sm text-gray-500">Receive updates about family events</p>
                  </div>
                  <Switch
                    checked={user?.notification_preferences?.events ?? true}
                    onCheckedChange={(checked) => handleNotificationToggle('events', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Story Notifications</p>
                    <p className="text-sm text-gray-500">Get notified when new stories are shared</p>
                  </div>
                  <Switch
                    checked={user?.notification_preferences?.stories ?? true}
                    onCheckedChange={(checked) => handleNotificationToggle('stories', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Marketplace Notifications</p>
                    <p className="text-sm text-gray-500">Updates about new marketplace listings</p>
                  </div>
                  <Switch
                    checked={user?.notification_preferences?.marketplace ?? true}
                    onCheckedChange={(checked) => handleNotificationToggle('marketplace', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Family Tree Sidebar */}
          <div className="space-y-6">
            {/* Lineage to Patriarch */}
            {patriarch && familyMember && patriarch.id !== familyMember.id && (
              <Card className="shadow-lg border-2 border-amber-200">
                <CardHeader className="bg-gradient-to-r from-amber-100 to-orange-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <GitBranch className="w-5 h-5 text-amber-700" />
                    Your Lineage
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <RelationshipPath
                    members={allMembers}
                    fromMemberId={familyMember.id}
                    toMemberId={patriarch.id}
                    toMemberName={patriarch.preferred_name || patriarch.full_name}
                  />
                </CardContent>
              </Card>
            )}

            {/* Parents */}
            {(father || mother) && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="w-5 h-5 text-blue-600" />
                    Parents
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {father && <FamilyMemberCard member={father} relation="Father" />}
                  {mother && <FamilyMemberCard member={mother} relation="Mother" />}
                </CardContent>
              </Card>
            )}

            {/* Spouse(s) */}
            {spouses.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Heart className="w-5 h-5 text-pink-600" fill="currentColor" />
                    Spouse{spouses.length > 1 ? 's' : ''}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {spouses.map(spouse => (
                    <FamilyMemberCard 
                      key={spouse.id} 
                      member={spouse} 
                      relation={spouse.gender === 'male' ? 'Husband' : 'Wife'} 
                    />
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Siblings */}
            {siblings.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="w-5 h-5 text-purple-600" />
                    Siblings ({siblings.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {siblings.slice(0, 5).map(sibling => (
                    <FamilyMemberCard 
                      key={sibling.id} 
                      member={sibling} 
                      relation={sibling.gender === 'male' ? 'Brother' : 'Sister'} 
                    />
                  ))}
                  {siblings.length > 5 && (
                    <Link to={createPageUrl("FamilyTree")}>
                      <Button variant="outline" className="w-full" size="sm">
                        <LinkIcon className="w-4 h-4 mr-2" />
                        View all {siblings.length} siblings
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Children */}
            {children.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="w-5 h-5 text-green-600" />
                    Children ({children.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {children.slice(0, 5).map(child => (
                    <FamilyMemberCard 
                      key={child.id} 
                      member={child} 
                      relation={child.gender === 'male' ? 'Son' : 'Daughter'} 
                    />
                  ))}
                  {children.length > 5 && (
                    <Link to={createPageUrl("FamilyTree")}>
                      <Button variant="outline" className="w-full" size="sm">
                        <LinkIcon className="w-4 h-4 mr-2" />
                        View all {children.length} children
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )}

            {/* View Full Tree Link */}
            <Card className="shadow-lg bg-gradient-to-r from-amber-500 to-orange-600">
              <CardContent className="p-6">
                <Link to={createPageUrl("FamilyTree")}>
                  <Button className="w-full bg-white text-amber-700 hover:bg-amber-50">
                    <GitBranch className="w-5 h-5 mr-2" />
                    View Complete Family Tree
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}