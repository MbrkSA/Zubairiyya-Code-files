import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Save,
  Download,
  Home,
  User,
  Users,
  GitBranch,
  Edit3,
  Eye,
  Plus
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import BookPage from "../components/book/BookPage";
import PageThumbnails from "../components/book/PageThumbnails";

export default function FamilyBookEditor() {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [showNewBookDialog, setShowNewBookDialog] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [newBookTitle, setNewBookTitle] = useState("");
  const [generatedPages, setGeneratedPages] = useState([]);

  const queryClient = useQueryClient();

  const { data: members } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list(),
    initialData: [],
  });

  const { data: books } = useQuery({
    queryKey: ['familyBooks'],
    queryFn: () => base44.entities.FamilyBook.list('-created_date'),
    initialData: [],
  });

  const createBookMutation = useMutation({
    mutationFn: (data) => base44.entities.FamilyBook.create(data),
    onSuccess: (newBook) => {
      queryClient.invalidateQueries({ queryKey: ['familyBooks'] });
      setSelectedBook(newBook);
      setShowNewBookDialog(false);
      generateBookStructure(newBook);
    },
  });

  const updateBookMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.FamilyBook.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyBooks'] });
    },
  });

  const generateBookStructure = (book) => {
    // Resolve the founder the same way the tree does: the root with the most descendants,
    // preferring generation 1 and a male ancestor.
    const countDescendants = (id, seen = new Set()) => {
      const children = members.filter(m => m.father_id === id || m.mother_id === id);
      let total = 0;
      children.forEach(child => {
        if (seen.has(child.id)) return;
        seen.add(child.id);
        total += 1 + countDescendants(child.id, seen);
      });
      return total;
    };
    const roots = members.filter(m => !m.father_id && !m.mother_id);
    const patriarch = roots
      .map(m => ({
        member: m,
        score: countDescendants(m.id),
        isGenOne: m.generation === 1 ? 1 : 0
      }))
      .sort((a, b) => b.score - a.score || b.isGenOne - a.isGenOne ||
        (a.member.gender === 'male' ? -1 : 1))[0]?.member;
    if (!patriarch) return;

    const pages = [];

    // Introduction page
    pages.push({
      type: 'intro',
      content: {
        title: book.title || 'Our Family Heritage',
        introduction: book.introduction || 'Welcome to our family history...'
      }
    });

    // Founder page
    pages.push({
      type: 'founder',
      member_id: patriarch.id,
      content: {
        member: patriarch
      }
    });

    // Get all direct children of the patriarch
    const children = members
      .filter(m => m.father_id === patriarch.id)
      .sort((a, b) => (a.birth_date || '').localeCompare(b.birth_date || ''));

    // For each child, add their profile and complete lineage
    children.forEach(child => {
      // Child's profile page
      pages.push({
        type: 'member_profile',
        member_id: child.id,
        content: {
          member: child,
          relationships: getRelationships(child)
        }
      });

      // Child's complete lineage
      const descendants = getAllDescendants(child.id);
      if (descendants.length > 0) {
        pages.push({
          type: 'lineage',
          member_id: child.id,
          content: {
            rootMember: child,
            descendants: descendants
          }
        });
      }
    });

    setGeneratedPages(pages);
  };

  const getAllDescendants = (memberId) => {
    const descendants = [];
    const directChildren = members.filter(m => m.father_id === memberId || m.mother_id === memberId);
    
    directChildren.forEach(child => {
      descendants.push(child);
      const grandChildren = getAllDescendants(child.id);
      descendants.push(...grandChildren);
    });
    
    return descendants;
  };

  const getRelationships = (member) => {
    const father = members.find(m => m.id === member.father_id);
    const mother = members.find(m => m.id === member.mother_id);
    const spouses = member.spouse_ids?.map(id => members.find(m => m.id === id)).filter(Boolean) || [];
    const children = members.filter(m => m.father_id === member.id || m.mother_id === member.id);
    
    return { father, mother, spouses, children };
  };

  const handleCreateBook = () => {
    if (!newBookTitle.trim()) return;
    createBookMutation.mutate({
      title: newBookTitle,
      introduction: '',
      status: 'draft',
      pages: []
    });
    setNewBookTitle("");
  };

  const handleSave = () => {
    if (!selectedBook) return;
    updateBookMutation.mutate({
      id: selectedBook.id,
      data: {
        ...selectedBook,
        pages: generatedPages
      }
    });
  };

  const handleUpdatePageContent = (pageIndex, newContent) => {
    const updatedPages = [...generatedPages];
    updatedPages[pageIndex] = {
      ...updatedPages[pageIndex],
      content: newContent
    };
    setGeneratedPages(updatedPages);
  };

  useEffect(() => {
    if (selectedBook && members.length > 0) {
      if (selectedBook.pages && selectedBook.pages.length > 0) {
        setGeneratedPages(selectedBook.pages);
      } else {
        generateBookStructure(selectedBook);
      }
    }
  }, [selectedBook, members]);

  const currentPage = generatedPages[currentPageIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <BookOpen className="w-10 h-10 text-green-600" />
              Family Book Editor
            </h1>
            <p className="text-gray-600">Create beautiful family heritage books</p>
          </div>
          <Button 
            onClick={() => setShowNewBookDialog(true)}
            className="bg-green-600 hover:bg-green-700"
          >
            <Plus className="w-5 h-5 mr-2" />
            New Book
          </Button>
        </div>

        {!selectedBook ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.map(book => (
              <Card 
                key={book.id}
                className="cursor-pointer hover:shadow-xl transition-all"
                onClick={() => setSelectedBook(book)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-20 bg-gradient-to-br from-green-600 to-emerald-700 rounded flex items-center justify-center shadow-lg">
                      <BookOpen className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-900 mb-1">{book.title}</h3>
                      <p className="text-sm text-gray-600 mb-2">
                        {book.pages?.length || 0} pages
                      </p>
                      <span className={`text-xs px-2 py-1 rounded ${
                        book.status === 'published' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {book.status}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {books.length === 0 && (
              <div className="col-span-full text-center py-16">
                <BookOpen className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-4">No books created yet</p>
                <Button onClick={() => setShowNewBookDialog(true)} className="bg-green-600 hover:bg-green-700">
                  Create Your First Book
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Toolbar */}
            <Card className="shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button variant="outline" onClick={() => setSelectedBook(null)}>
                      <Home className="w-4 h-4 mr-2" />
                      All Books
                    </Button>
                    <div className="border-l h-8"></div>
                    <h2 className="font-bold text-xl text-gray-900">{selectedBook.title}</h2>
                    <span className="text-sm text-gray-500">
                      Page {currentPageIndex + 1} of {generatedPages.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={isEditing ? "default" : "outline"}
                      onClick={() => setIsEditing(!isEditing)}
                      className={isEditing ? "bg-green-600 hover:bg-green-700" : ""}
                    >
                      {isEditing ? <Edit3 className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                      {isEditing ? 'Edit Mode' : 'Preview Mode'}
                    </Button>
                    <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </Button>
                    <Button variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Export PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid lg:grid-cols-4 gap-6">
              {/* Page Thumbnails Sidebar */}
              <div className="lg:col-span-1">
                <PageThumbnails 
                  pages={generatedPages}
                  currentPageIndex={currentPageIndex}
                  onPageSelect={setCurrentPageIndex}
                  members={members}
                />
              </div>

              {/* Main Editor Area */}
              <div className="lg:col-span-3">
                <Card className="shadow-2xl overflow-hidden bg-white">
                  <CardContent className="p-0">
                    {/* Page Navigation */}
                    <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                      <Button
                        variant="outline"
                        onClick={() => setCurrentPageIndex(Math.max(0, currentPageIndex - 1))}
                        disabled={currentPageIndex === 0}
                      >
                        <ChevronLeft className="w-5 h-5 mr-1" />
                        Previous
                      </Button>
                      <div className="text-sm font-medium text-gray-600">
                        {currentPage?.type === 'intro' && 'Introduction'}
                        {currentPage?.type === 'founder' && 'Founder Profile'}
                        {currentPage?.type === 'member_profile' && 'Member Profile'}
                        {currentPage?.type === 'lineage' && 'Family Lineage'}
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setCurrentPageIndex(Math.min(generatedPages.length - 1, currentPageIndex + 1))}
                        disabled={currentPageIndex === generatedPages.length - 1}
                      >
                        Next
                        <ChevronRight className="w-5 h-5 ml-1" />
                      </Button>
                    </div>

                    {/* Page Content */}
                    <div className="min-h-[800px] bg-white">
                      {currentPage && (
                        <BookPage
                          page={currentPage}
                          isEditing={isEditing}
                          members={members}
                          onUpdateContent={(newContent) => handleUpdatePageContent(currentPageIndex, newContent)}
                        />
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New Book Dialog */}
      <Dialog open={showNewBookDialog} onOpenChange={setShowNewBookDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Family Book</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Book Title</label>
              <Input
                placeholder="e.g., The Zubairiyya Family Legacy"
                value={newBookTitle}
                onChange={(e) => setNewBookTitle(e.target.value)}
              />
            </div>
            <Button 
              onClick={handleCreateBook} 
              className="w-full bg-green-600 hover:bg-green-700"
              disabled={!newBookTitle.trim()}
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Book
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}