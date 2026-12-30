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
  ShoppingBag,
  Plus,
  Phone,
  Mail,
  MapPin,
  TrendingUp,
  Tag,
  Eye,
  Star,
  ShoppingCart,
  Filter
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

const CATEGORIES = [
  { value: "all", label: "All Products", color: "bg-gray-100 text-gray-700" },
  { value: "food", label: "Food & Dining", color: "bg-red-100 text-red-700" },
  { value: "fashion", label: "Fashion", color: "bg-pink-100 text-pink-700" },
  { value: "education", label: "Education", color: "bg-blue-100 text-blue-700" },
  { value: "technology", label: "Technology", color: "bg-purple-100 text-purple-700" },
  { value: "health", label: "Health & Wellness", color: "bg-green-100 text-green-700" },
  { value: "services", label: "Services", color: "bg-yellow-100 text-yellow-700" },
  { value: "crafts", label: "Crafts & Art", color: "bg-indigo-100 text-indigo-700" },
  { value: "real_estate", label: "Real Estate", color: "bg-orange-100 text-orange-700" },
  { value: "other", label: "Other", color: "bg-gray-100 text-gray-700" },
];

export default function MarketSquare() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [newListing, setNewListing] = useState({
    title: "",
    description: "",
    category: "other",
    price: "",
    contact_phone: "",
    contact_email: "",
    location: "",
    has_family_discount: false,
    discount_details: "",
  });

  const queryClient = useQueryClient();

  const { data: listings, isLoading } = useQuery({
    queryKey: ['marketplaceListings'],
    queryFn: () => base44.entities.MarketplaceListing.filter({ status: 'active' }, '-created_date'),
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

  const createListingMutation = useMutation({
    mutationFn: (data) => base44.entities.MarketplaceListing.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplaceListings'] });
      setShowAddDialog(false);
      setNewListing({
        title: "",
        description: "",
        category: "other",
        price: "",
        contact_phone: "",
        contact_email: "",
        location: "",
        has_family_discount: false,
        discount_details: "",
      });
    },
  });

  const incrementViewsMutation = useMutation({
    mutationFn: ({ id, views }) => 
      base44.entities.MarketplaceListing.update(id, { views_count: views + 1 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplaceListings'] });
    },
  });

  const filteredListings = listings.filter(listing => {
    const matchesSearch = listing.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         listing.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || listing.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleCreateListing = () => {
    const familyMember = members.find(m => m.user_id === user?.id);
    if (familyMember) {
      createListingMutation.mutate({
        ...newListing,
        family_member_id: familyMember.id,
      });
    }
  };

  const handleViewListing = (listing) => {
    setSelectedListing(listing);
    incrementViewsMutation.mutate({ id: listing.id, views: listing.views_count || 0 });
  };

  const getCategoryColor = (category) => {
    return CATEGORIES.find(c => c.value === category)?.color || "bg-gray-100 text-gray-700";
  };

  const getSellerName = (memberId) => {
    const member = members.find(m => m.id === memberId);
    return member?.preferred_name || member?.full_name || "Family Member";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="mb-8 bg-gradient-to-r from-amber-600 to-orange-600 rounded-3xl p-8 md:p-12 text-white shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold mb-3 flex items-center gap-4">
                <ShoppingBag className="w-12 h-12" />
                Zubairiyya Market
              </h1>
              <p className="text-xl text-amber-100 mb-6">
                Your family marketplace - {filteredListings.length}+ products & services from trusted family businesses
              </p>
              <div className="flex gap-4">
                <Badge className="bg-white/20 text-white border-0 text-base px-4 py-2">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Family Discounts Available
                </Badge>
                <Badge className="bg-white/20 text-white border-0 text-base px-4 py-2">
                  <Star className="w-4 h-4 mr-2" />
                  Trusted Sellers
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search products, services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-12 text-lg"
              />
            </div>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button size="lg" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 h-12">
                  <Plus className="w-5 h-5 mr-2" />
                  List Product/Service
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>List Your Product or Service</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Title</Label>
                    <Input
                      value={newListing.title}
                      onChange={(e) => setNewListing({...newListing, title: e.target.value})}
                      placeholder="Product or service name"
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={newListing.description}
                      onChange={(e) => setNewListing({...newListing, description: e.target.value})}
                      placeholder="Detailed description"
                      rows={4}
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Category</Label>
                      <Select
                        value={newListing.category}
                        onValueChange={(value) => setNewListing({...newListing, category: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.filter(c => c.value !== "all").map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Price</Label>
                      <Input
                        value={newListing.price}
                        onChange={(e) => setNewListing({...newListing, price: e.target.value})}
                        placeholder="e.g. ₦50,000 or Contact for pricing"
                      />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Contact Phone</Label>
                      <Input
                        value={newListing.contact_phone}
                        onChange={(e) => setNewListing({...newListing, contact_phone: e.target.value})}
                        placeholder="Phone number"
                      />
                    </div>
                    <div>
                      <Label>Contact Email</Label>
                      <Input
                        type="email"
                        value={newListing.contact_email}
                        onChange={(e) => setNewListing({...newListing, contact_email: e.target.value})}
                        placeholder="Email address"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input
                      value={newListing.location}
                      onChange={(e) => setNewListing({...newListing, location: e.target.value})}
                      placeholder="City, Country"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="family_discount"
                      checked={newListing.has_family_discount}
                      onChange={(e) => setNewListing({...newListing, has_family_discount: e.target.checked})}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="family_discount">Offer family discount</Label>
                  </div>
                  {newListing.has_family_discount && (
                    <div>
                      <Label>Discount Details</Label>
                      <Input
                        value={newListing.discount_details}
                        onChange={(e) => setNewListing({...newListing, discount_details: e.target.value})}
                        placeholder="e.g. 10% off for family members"
                      />
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                  <Button 
                    onClick={handleCreateListing}
                    disabled={!newListing.title || !newListing.description}
                    className="bg-amber-600 hover:bg-amber-700"
                  >
                    Publish Listing
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            <Filter className="w-5 h-5 text-gray-500 flex-shrink-0" />
            {CATEGORIES.map(cat => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all ${
                  categoryFilter === cat.value
                    ? 'bg-amber-600 text-white shadow-md scale-105'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid - Alibaba Style */}
        {isLoading ? (
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array(8).fill(0).map((_, i) => (
              <Card key={i}>
                <Skeleton className="h-64 w-full" />
                <CardContent className="p-4 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredListings.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredListings.map((listing) => (
              <Card 
                key={listing.id}
                className="overflow-hidden hover:shadow-2xl transition-all cursor-pointer group border-0"
                onClick={() => handleViewListing(listing)}
              >
                {/* Product Image Placeholder */}
                <div className="h-56 bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center relative overflow-hidden">
                  {listing.images?.[0] ? (
                    <img 
                      src={listing.images[0]} 
                      alt={listing.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  ) : (
                    <ShoppingBag className="w-20 h-20 text-amber-300" />
                  )}
                  {listing.has_family_discount && (
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-green-600 text-white shadow-lg">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Family Deal
                      </Badge>
                    </div>
                  )}
                </div>

                <CardContent className="p-4">
                  <Badge className={`${getCategoryColor(listing.category)} text-xs mb-2`}>
                    {CATEGORIES.find(c => c.value === listing.category)?.label}
                  </Badge>
                  
                  <h3 className="text-lg font-bold text-gray-900 line-clamp-2 mb-2 group-hover:text-amber-700 transition-colors min-h-[3.5rem]">
                    {listing.title}
                  </h3>
                  
                  <p className="text-gray-600 text-sm line-clamp-2 mb-3 min-h-[2.5rem]">
                    {listing.description}
                  </p>

                  {listing.price && (
                    <p className="text-2xl font-bold text-amber-600 mb-3">{listing.price}</p>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Eye className="w-3 h-3" />
                      {listing.views_count || 0}
                    </div>
                    <Button 
                      size="sm" 
                      className="bg-amber-600 hover:bg-amber-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewListing(listing);
                      }}
                    >
                      <ShoppingCart className="w-4 h-4 mr-1" />
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-2 border-dashed">
            <CardContent className="p-16 text-center">
              <ShoppingBag className="w-24 h-24 text-gray-300 mx-auto mb-6" />
              <p className="text-gray-500 text-xl font-medium mb-2">No listings found</p>
              <p className="text-gray-400 mb-6">Be the first to list your product or service!</p>
              <Button 
                onClick={() => setShowAddDialog(true)}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create First Listing
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Listing Detail Dialog */}
      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedListing && (
            <>
              {selectedListing.images?.[0] && (
                <div className="h-96 -mt-6 -mx-6 mb-6 overflow-hidden bg-gradient-to-br from-amber-100 to-orange-100">
                  <img 
                    src={selectedListing.images[0]} 
                    alt={selectedListing.title}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <DialogHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <DialogTitle className="text-3xl mb-3">{selectedListing.title}</DialogTitle>
                    <Badge className={`${getCategoryColor(selectedListing.category)} text-sm px-3 py-1`}>
                      {CATEGORIES.find(c => c.value === selectedListing.category)?.label}
                    </Badge>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6">
                {selectedListing.price && (
                  <div>
                    <p className="text-4xl font-bold text-amber-600">{selectedListing.price}</p>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-lg">Description</h3>
                  <p className="text-gray-600 leading-relaxed text-base">{selectedListing.description}</p>
                </div>

                {selectedListing.has_family_discount && selectedListing.discount_details && (
                  <div className="bg-green-50 border-2 border-green-200 rounded-xl p-5">
                    <h3 className="font-bold text-green-900 mb-2 flex items-center gap-2 text-lg">
                      <TrendingUp className="w-6 h-6" />
                      Exclusive Family Discount
                    </h3>
                    <p className="text-green-700 text-base">{selectedListing.discount_details}</p>
                  </div>
                )}

                <div className="bg-gray-50 rounded-xl p-5">
                  <h3 className="font-semibold text-gray-900 mb-4 text-lg">Seller Information</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                        <ShoppingBag className="w-6 h-6 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {getSellerName(selectedListing.family_member_id)}
                        </p>
                        <p className="text-sm text-gray-500">Verified Family Member</p>
                      </div>
                    </div>

                    {selectedListing.contact_phone && (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Phone className="w-5 h-5 text-blue-600" />
                        </div>
                        <a href={`tel:${selectedListing.contact_phone}`} className="text-blue-600 hover:underline font-medium">
                          {selectedListing.contact_phone}
                        </a>
                      </div>
                    )}
                    {selectedListing.contact_email && (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                          <Mail className="w-5 h-5 text-purple-600" />
                        </div>
                        <a href={`mailto:${selectedListing.contact_email}`} className="text-purple-600 hover:underline font-medium">
                          {selectedListing.contact_email}
                        </a>
                      </div>
                    )}
                    {selectedListing.location && (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <MapPin className="w-5 h-5 text-green-600" />
                        </div>
                        <span className="text-gray-700 font-medium">{selectedListing.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}