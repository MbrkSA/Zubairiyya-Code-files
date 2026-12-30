import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  GitBranch, 
  Users, 
  ShoppingBag, 
  BookOpen, 
  Calendar,
  ArrowRight,
  Sparkles,
  TrendingUp
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: members, isLoading: loadingMembers } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list(),
    initialData: [],
  });

  const { data: stories, isLoading: loadingStories } = useQuery({
    queryKey: ['stories'],
    queryFn: () => base44.entities.Story.list('-created_date', 3),
    initialData: [],
  });

  const { data: events, isLoading: loadingEvents } = useQuery({
    queryKey: ['upcomingEvents'],
    queryFn: () => base44.entities.Event.filter({ status: 'upcoming' }, '-event_date', 3),
    initialData: [],
  });

  const { data: listings, isLoading: loadingListings } = useQuery({
    queryKey: ['activeListings'],
    queryFn: () => base44.entities.MarketplaceListing.filter({ status: 'active' }, '-created_date', 4),
    initialData: [],
  });

  const livingMembers = members.filter(m => m.is_living);
  const generations = [...new Set(members.map(m => m.generation))].sort((a, b) => a - b);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl transform -translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl transform translate-x-1/2 translate-y-1/2"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-32">
          <div className="text-center space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              Preserving Our Legacy
            </div>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              Welcome to the<br />
              <span className="text-amber-200">Zubairiyya Family</span>
            </h1>
            <p className="text-xl md:text-2xl text-amber-100 max-w-2xl mx-auto">
              A living digital ecosystem connecting {livingMembers.length}+ family members across {generations.length} generations
            </p>
            <div className="flex flex-wrap gap-4 justify-center pt-6">
              <Link to={createPageUrl("FamilyTree")}>
                <Button size="lg" className="bg-white text-amber-700 hover:bg-amber-50 shadow-lg">
                  <GitBranch className="w-5 h-5 mr-2" />
                  Explore Family Tree
                </Button>
              </Link>
              <Link to={createPageUrl("Members")}>
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/20">
                  <Users className="w-5 h-5 mr-2" />
                  View Members
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-6 -mt-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-white shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">{members.length}</p>
                  <p className="text-sm text-gray-600">Family Members</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <GitBranch className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">{generations.length}</p>
                  <p className="text-sm text-gray-600">Generations</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">{stories.length}</p>
                  <p className="text-sm text-gray-600">Stories Shared</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">{listings.length}</p>
                  <p className="text-sm text-gray-600">Active Listings</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
        
        {/* Upcoming Events */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Upcoming Events</h2>
              <p className="text-gray-600 mt-1">Stay connected with family gatherings</p>
            </div>
            <Link to={createPageUrl("Events")}>
              <Button variant="outline" className="gap-2">
                View All <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {loadingEvents ? (
              Array(3).fill(0).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="h-48 w-full" />
                  <CardContent className="p-6 space-y-3">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardContent>
                </Card>
              ))
            ) : events.length > 0 ? (
              events.map((event) => (
                <Card key={event.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
                  {event.image_url && (
                    <div className="h-48 overflow-hidden">
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Calendar className="w-4 h-4 text-amber-600" />
                      <span className="text-sm font-medium text-amber-700">
                        {new Date(event.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.title}</h3>
                    <p className="text-gray-600 text-sm line-clamp-2">{event.description}</p>
                    {event.location && (
                      <p className="text-xs text-gray-500 mt-3">📍 {event.location}</p>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="col-span-3">
                <CardContent className="p-12 text-center">
                  <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No upcoming events at the moment</p>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* Recent Stories & Market Square Bento Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Recent Stories - 2 columns */}
          <section className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Family Stories</h2>
                <p className="text-gray-600 mt-1">Voices from across generations</p>
              </div>
              <Link to={createPageUrl("Stories")}>
                <Button variant="outline" className="gap-2">
                  View All <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>

            <div className="space-y-4">
              {loadingStories ? (
                Array(3).fill(0).map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-6 space-y-3">
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                    </CardContent>
                  </Card>
                ))
              ) : stories.length > 0 ? (
                stories.map((story) => (
                  <Card key={story.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{story.title}</h3>
                          <p className="text-gray-600 text-sm line-clamp-2 mb-3">{story.content}</p>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full">
                              {story.story_type.replace('_', ' ')}
                            </span>
                            <span>{new Date(story.created_date).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="p-12 text-center">
                    <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No stories shared yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </section>

          {/* Market Square Highlight - 1 column */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Market Square</h2>
                <p className="text-gray-600 text-sm mt-1">Family businesses</p>
              </div>
            </div>

            <div className="space-y-4">
              {loadingListings ? (
                Array(3).fill(0).map((_, i) => (
                  <Card key={i}>
                    <Skeleton className="h-32 w-full" />
                    <CardContent className="p-4 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </CardContent>
                  </Card>
                ))
              ) : listings.length > 0 ? (
                <>
                  {listings.slice(0, 3).map((listing) => (
                    <Card key={listing.id} className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden">
                      {listing.images?.[0] && (
                        <div className="h-32 overflow-hidden">
                          <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-gray-900 mb-1">{listing.title}</h3>
                        <p className="text-sm text-gray-600 line-clamp-1 mb-2">{listing.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                            {listing.category.replace('_', ' ')}
                          </span>
                          {listing.has_family_discount && (
                            <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" />
                              Family Discount
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  <Link to={createPageUrl("MarketSquare")}>
                    <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                      <ShoppingBag className="w-4 h-4 mr-2" />
                      Browse All Listings
                    </Button>
                  </Link>
                </>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">No listings yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}