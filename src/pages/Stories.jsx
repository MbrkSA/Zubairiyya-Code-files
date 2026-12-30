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
  Search, 
  BookOpen,
  Plus,
  Heart,
  Star,
  Calendar,
  User,
  Sparkles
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

const STORY_TYPES = [
  { value: "biography", label: "Biography", icon: User, color: "bg-blue-100 text-blue-700" },
  { value: "memory", label: "Memory", icon: Heart, color: "bg-pink-100 text-pink-700" },
  { value: "oral_history", label: "Oral History", icon: BookOpen, color: "bg-purple-100 text-purple-700" },
  { value: "achievement", label: "Achievement", icon: Star, color: "bg-yellow-100 text-yellow-700" },
  { value: "wisdom", label: "Wisdom", icon: Sparkles, color: "bg-green-100 text-green-700" },
  { value: "other", label: "Other", icon: BookOpen, color: "bg-gray-100 text-gray-700" },
];

export default function Stories() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [newStory, setNewStory] = useState({
    title: "",
    content: "",
    story_type: "memory",
    tags: "",
  });

  const queryClient = useQueryClient();

  const { data: stories, isLoading } = useQuery({
    queryKey: ['stories'],
    queryFn: () => base44.entities.Story.list('-created_date'),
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

  const createStoryMutation = useMutation({
    mutationFn: (data) => base44.entities.Story.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      setShowAddDialog(false);
      setNewStory({
        title: "",
        content: "",
        story_type: "memory",
        tags: "",
      });
    },
  });

  const filteredStories = stories.filter(story => {
    const matchesSearch = story.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         story.content?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || story.story_type === typeFilter;
    return matchesSearch && matchesType;
  });

  const featuredStories = filteredStories.filter(s => s.is_featured);
  const regularStories = filteredStories.filter(s => !s.is_featured);

  const handleCreateStory = () => {
    const familyMember = members.find(m => m.user_id === user?.id);
    if (familyMember) {
      const tagsArray = newStory.tags ? newStory.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
      createStoryMutation.mutate({
        ...newStory,
        tags: tagsArray,
        author_member_id: familyMember.id,
      });
    }
  };

  const getStoryTypeInfo = (type) => {
    return STORY_TYPES.find(t => t.value === type) || STORY_TYPES[STORY_TYPES.length - 1];
  };

  const getAuthorName = (authorId) => {
    const author = members.find(m => m.id === authorId);
    return author?.full_name || "Unknown";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <BookOpen className="w-10 h-10 text-amber-600" />
            Family Stories & Legacy
          </h1>
          <p className="text-gray-600">Preserve our heritage through stories across generations</p>
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between mb-4">
            <div className="flex-1 relative w-full lg:max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search stories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Share a Story
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Share Your Family Story</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Story Title</Label>
                    <Input
                      value={newStory.title}
                      onChange={(e) => setNewStory({...newStory, title: e.target.value})}
                      placeholder="Give your story a memorable title"
                    />
                  </div>
                  <div>
                    <Label>Story Type</Label>
                    <Select
                      value={newStory.story_type}
                      onValueChange={(value) => setNewStory({...newStory, story_type: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STORY_TYPES.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Your Story</Label>
                    <Textarea
                      value={newStory.content}
                      onChange={(e) => setNewStory({...newStory, content: e.target.value})}
                      placeholder="Share your story, memory, or wisdom..."
                      rows={12}
                      className="font-serif"
                    />
                  </div>
                  <div>
                    <Label>Tags (comma separated)</Label>
                    <Input
                      value={newStory.tags}
                      onChange={(e) => setNewStory({...newStory, tags: e.target.value})}
                      placeholder="e.g. childhood, wedding, wisdom, migration"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                  <Button 
                    onClick={handleCreateStory}
                    disabled={!newStory.title || !newStory.content}
                    className="bg-amber-600 hover:bg-amber-700"
                  >
                    Share Story
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Tabs value={typeFilter} onValueChange={setTypeFilter}>
            <TabsList className="bg-gray-100 flex-wrap h-auto">
              <TabsTrigger value="all">All Stories</TabsTrigger>
              {STORY_TYPES.map(type => (
                <TabsTrigger key={type.value} value={type.value}>
                  {type.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Featured Stories */}
        {featuredStories.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Star className="w-6 h-6 text-amber-500" />
              Featured Stories
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {featuredStories.map((story) => {
                const typeInfo = getStoryTypeInfo(story.story_type);
                const TypeIcon = typeInfo.icon;
                return (
                  <Card 
                    key={story.id}
                    className="overflow-hidden hover:shadow-2xl transition-all cursor-pointer border-2 border-amber-300"
                    onClick={() => setSelectedStory(story)}
                  >
                    <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-6 text-white">
                      <div className="flex items-center gap-2 mb-3">
                        <TypeIcon className="w-5 h-5" />
                        <Badge className="bg-white/20 text-white border-0">
                          {typeInfo.label}
                        </Badge>
                      </div>
                      <h3 className="text-2xl font-bold">{story.title}</h3>
                    </div>
                    <CardContent className="p-6">
                      <p className="text-gray-600 line-clamp-4 mb-4 leading-relaxed font-serif">
                        {story.content}
                      </p>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          {getAuthorName(story.author_member_id)}
                        </span>
                        <span className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {new Date(story.created_date).toLocaleDateString()}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Regular Stories */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : regularStories.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {regularStories.map((story) => {
              const typeInfo = getStoryTypeInfo(story.story_type);
              const TypeIcon = typeInfo.icon;
              return (
                <Card 
                  key={story.id}
                  className="hover:shadow-xl transition-all cursor-pointer group"
                  onClick={() => setSelectedStory(story)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
                        <TypeIcon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <Badge className={typeInfo.color + " mb-2"}>
                          {typeInfo.label}
                        </Badge>
                        <h3 className="text-lg font-semibold text-gray-900 group-hover:text-amber-700 transition-colors line-clamp-2">
                          {story.title}
                        </h3>
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm line-clamp-3 mb-4 leading-relaxed font-serif">
                      {story.content}
                    </p>
                    {story.tags && story.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {story.tags.slice(0, 3).map((tag, idx) => (
                          <span key={idx} className="text-xs px-2 py-1 bg-amber-50 text-amber-700 rounded-full">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {getAuthorName(story.author_member_id)}
                      </span>
                      <span>{new Date(story.created_date).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-16 text-center">
              <BookOpen className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No stories found</p>
              <p className="text-gray-400 text-sm mt-2">Be the first to share a family story!</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Story Detail Dialog */}
      <Dialog open={!!selectedStory} onOpenChange={() => setSelectedStory(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedStory && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
                    {React.createElement(getStoryTypeInfo(selectedStory.story_type).icon, {
                      className: "w-7 h-7 text-white"
                    })}
                  </div>
                  <div className="flex-1">
                    <DialogTitle className="text-3xl mb-2">{selectedStory.title}</DialogTitle>
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <Badge className={getStoryTypeInfo(selectedStory.story_type).color}>
                        {getStoryTypeInfo(selectedStory.story_type).label}
                      </Badge>
                      <span className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        {getAuthorName(selectedStory.author_member_id)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(selectedStory.created_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </DialogHeader>
              <div className="mt-6">
                <div className="prose prose-lg max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap font-serif text-lg">
                    {selectedStory.content}
                  </p>
                </div>
                {selectedStory.tags && selectedStory.tags.length > 0 && (
                  <div className="mt-8 pt-6 border-t">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedStory.tags.map((tag, idx) => (
                        <span key={idx} className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm">
                          #{tag}
                        </span>
                      ))}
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
