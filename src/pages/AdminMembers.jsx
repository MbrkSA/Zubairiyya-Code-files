import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Plus,
  Upload,
  Edit,
  Trash2,
  Mail,
  Download,
  Shield,
  UserPlus,
  Heart,
  AlertCircle
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function AdminMembers() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [csvFile, setCsvFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [newMember, setNewMember] = useState({
    full_name: "",
    preferred_name: "",
    email: "",
    gender: "male",
    birth_date: "",
    is_living: true,
    is_blood_relative: true,
    married_into_family: false,
    maiden_name: "",
    occupation: "",
    location: "",
    phone: "",
  });

  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: members, isLoading } = useQuery({
    queryKey: ['familyMembers'],
    queryFn: () => base44.entities.FamilyMember.list('-created_date'),
    initialData: [],
  });

  // Calculate generation dynamically
  const getGenerationLevel = (member, allMembers) => {
    if (!member.father_id && !member.mother_id) return 1; // Patriarch/Matriarch
    
    const calculateDepth = (memberId, visited = new Set()) => {
      if (visited.has(memberId)) return 0;
      visited.add(memberId);
      
      const m = allMembers.find(mem => mem.id === memberId);
      if (!m) return 0;
      if (!m.father_id && !m.mother_id) return 1;
      
      const fatherDepth = m.father_id ? calculateDepth(m.father_id, visited) : 0;
      const motherDepth = m.mother_id ? calculateDepth(m.mother_id, visited) : 0;
      
      return Math.max(fatherDepth, motherDepth) + 1;
    };
    
    return calculateDepth(member.id);
  };

  const createMemberMutation = useMutation({
    mutationFn: (data) => base44.entities.FamilyMember.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyMembers'] });
      setShowAddDialog(false);
      setNewMember({
        full_name: "",
        preferred_name: "",
        email: "",
        gender: "male",
        birth_date: "",
        is_living: true,
        is_blood_relative: true,
        married_into_family: false,
        maiden_name: "",
        occupation: "",
        location: "",
        phone: "",
      });
      toast.success("Family member added successfully!");
    },
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.FamilyMember.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyMembers'] });
      setShowEditDialog(false);
      setSelectedMember(null);
      toast.success("Member updated successfully!");
    },
  });

  const deleteMemberMutation = useMutation({
    mutationFn: (id) => base44.entities.FamilyMember.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyMembers'] });
      toast.success("Member deleted successfully!");
    },
  });

  const inviteMemberMutation = useMutation({
    mutationFn: async (member) => {
      await base44.integrations.Core.SendEmail({
        to: member.email,
        subject: "Join the Zubairiyya Family Platform",
        body: `Dear ${member.preferred_name || member.full_name},

You have been invited to join the Zubairiyya Family Heritage Platform!

Please click the link below to set your password and access the platform:
[Registration Link - This would be provided by Base44]

Email: ${member.email}

Welcome to the family digital ecosystem!

Best regards,
The Zubairiyya Family`
      });

      return base44.entities.FamilyMember.update(member.id, {
        invite_status: 'invited',
        invited_date: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyMembers'] });
      toast.success("Invitation sent successfully!");
    },
  });

  const handleBulkUpload = async () => {
    if (!csvFile) return;

    setUploadStatus({ status: 'processing', message: 'Reading CSV file...' });

    try {
      const text = await csvFile.text();
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

      setUploadStatus({ status: 'processing', message: `Processing ${lines.length - 1} members...` });

      const memberMap = new Map();
      const createdMembers = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const row = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx] || '';
        });

        const memberData = {
          full_name: row['full_name'] || row['name'],
          preferred_name: row['preferred_name'] || '',
          email: row['email'] || '',
          gender: (row['gender'] || 'male').toLowerCase(),
          birth_date: row['birth_date'] || '',
          is_living: row['is_living'] !== 'false',
          is_blood_relative: row['is_blood_relative'] !== 'false',
          married_into_family: row['married_into_family'] === 'true',
          maiden_name: row['maiden_name'] || '',
          occupation: row['occupation'] || '',
          location: row['location'] || '',
          phone: row['phone'] || '',
          bio: row['bio'] || '',
        };

        memberMap.set(row['full_name'] || row['name'], {
          data: memberData,
          father_name: row['father_name'] || '',
          mother_name: row['mother_name'] || '',
          spouse_name: row['spouse_name'] || '',
        });
      }

      // Create all members first
      for (const [name, info] of memberMap.entries()) {
        const created = await base44.entities.FamilyMember.create(info.data);
        createdMembers.push({ name, member: created, ...info });
      }

      setUploadStatus({ status: 'processing', message: 'Linking relationships...' });

      // Second pass: Link relationships
      for (const item of createdMembers) {
        const updates = {};
        
        if (item.father_name) {
          const father = createdMembers.find(m => m.name === item.father_name);
          if (father) updates.father_id = father.member.id;
        }
        
        if (item.mother_name) {
          const mother = createdMembers.find(m => m.name === item.mother_name);
          if (mother) updates.mother_id = mother.member.id;
        }

        if (item.spouse_name) {
          const spouse = createdMembers.find(m => m.name === item.spouse_name);
          if (spouse) {
            updates.spouse_ids = [spouse.member.id];
            await base44.entities.FamilyMember.update(spouse.member.id, {
              spouse_ids: [item.member.id]
            });
          }
        }

        if (Object.keys(updates).length > 0) {
          await base44.entities.FamilyMember.update(item.member.id, updates);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['familyMembers'] });
      setUploadStatus({ 
        status: 'success', 
        message: `Successfully uploaded ${createdMembers.length} family members!` 
      });
      
      setTimeout(() => {
        setShowBulkUpload(false);
        setCsvFile(null);
        setUploadStatus(null);
      }, 2000);

    } catch (error) {
      setUploadStatus({ 
        status: 'error', 
        message: `Error: ${error.message}` 
      });
    }
  };

  const downloadTemplate = () => {
    const template = `full_name,preferred_name,email,gender,birth_date,is_living,is_blood_relative,married_into_family,maiden_name,occupation,location,phone,bio,father_name,mother_name,spouse_name
Muhammad Ibrahim,Muhammad,muhammad@email.com,male,1980-01-15,true,true,false,,Doctor,Kano Nigeria,+234123456789,Bio text here,Alhaji Zubair Dan Fodio,Hajiya Aisha,
Fatima Hassan,Fatima,fatima@email.com,female,1982-03-20,true,false,true,Hassan,Teacher,Kano Nigeria,+234123456790,Married into family,,,Muhammad Ibrahim`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'family_members_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-6">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-16 text-center">
            <Shield className="w-20 h-20 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Admin Access Required</h2>
            <p className="text-gray-600">You need administrator privileges to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const bloodRelatives = members.filter(m => m.is_blood_relative !== false);
  const marriedIn = members.filter(m => m.married_into_family === true);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-10 h-10 text-purple-600" />
            <h1 className="text-4xl font-bold text-gray-900">Member Management</h1>
          </div>
          <p className="text-gray-600">Manage family members, invite users, and upload bulk data</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6 text-center">
              <Users className="w-12 h-12 mx-auto mb-3" />
              <h3 className="font-semibold text-xl">{members.length}</h3>
              <p className="text-sm text-purple-100 mt-1">Total Members</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-amber-500 to-orange-600 text-white">
            <CardContent className="p-6 text-center">
              <Users className="w-12 h-12 mx-auto mb-3" />
              <h3 className="font-semibold text-xl">{bloodRelatives.length}</h3>
              <p className="text-sm text-amber-100 mt-1">Blood Relatives</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-pink-500 to-pink-600 text-white">
            <CardContent className="p-6 text-center">
              <Heart className="w-12 h-12 mx-auto mb-3" fill="currentColor" />
              <h3 className="font-semibold text-xl">{marriedIn.length}</h3>
              <p className="text-sm text-pink-100 mt-1">Married Into Family</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6 text-center">
              <UserPlus className="w-12 h-12 mx-auto mb-3" />
              <h3 className="font-semibold text-xl">
                {members.filter(m => m.user_id).length}
              </h3>
              <p className="text-sm text-green-100 mt-1">Registered Users</p>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Card className="cursor-pointer hover:shadow-lg transition-all group border-2 border-dashed border-amber-300 hover:border-amber-500">
                <CardContent className="p-6 text-center">
                  <Plus className="w-12 h-12 text-amber-600 mx-auto mb-3 group-hover:scale-110 transition-transform" />
                  <h3 className="font-semibold text-gray-900">Add Member</h3>
                  <p className="text-sm text-gray-600 mt-1">Add single family member</p>
                </CardContent>
              </Card>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Family Member</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name *</Label>
                    <Input
                      value={newMember.full_name}
                      onChange={(e) => setNewMember({...newMember, full_name: e.target.value})}
                      placeholder="Full legal name"
                    />
                  </div>
                  <div>
                    <Label>Preferred Name</Label>
                    <Input
                      value={newMember.preferred_name}
                      onChange={(e) => setNewMember({...newMember, preferred_name: e.target.value})}
                      placeholder="Nickname or common name"
                    />
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Email (Login Username)</Label>
                    <Input
                      type="email"
                      value={newMember.email}
                      onChange={(e) => setNewMember({...newMember, email: e.target.value})}
                      placeholder="email@example.com"
                    />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={newMember.phone}
                      onChange={(e) => setNewMember({...newMember, phone: e.target.value})}
                      placeholder="+234..."
                    />
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Gender *</Label>
                    <Select
                      value={newMember.gender}
                      onValueChange={(value) => setNewMember({...newMember, gender: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Birth Date</Label>
                    <Input
                      type="date"
                      value={newMember.birth_date}
                      onChange={(e) => setNewMember({...newMember, birth_date: e.target.value})}
                    />
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Occupation</Label>
                    <Input
                      value={newMember.occupation}
                      onChange={(e) => setNewMember({...newMember, occupation: e.target.value})}
                      placeholder="Profession"
                    />
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input
                      value={newMember.location}
                      onChange={(e) => setNewMember({...newMember, location: e.target.value})}
                      placeholder="City, Country"
                    />
                  </div>
                </div>

                <div>
                  <Label>Maiden Name (if married into family)</Label>
                  <Input
                    value={newMember.maiden_name}
                    onChange={(e) => setNewMember({...newMember, maiden_name: e.target.value})}
                    placeholder="Family name before marriage"
                  />
                </div>
                
                <div className="space-y-3 p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="is_living"
                      checked={newMember.is_living}
                      onChange={(e) => setNewMember({...newMember, is_living: e.target.checked})}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="is_living">Currently Living</Label>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="is_blood_relative"
                      checked={newMember.is_blood_relative}
                      onChange={(e) => setNewMember({...newMember, is_blood_relative: e.target.checked})}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="is_blood_relative">Blood Relative (Descended from Zubair)</Label>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="married_into_family"
                      checked={newMember.married_into_family}
                      onChange={(e) => setNewMember({...newMember, married_into_family: e.target.checked})}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="married_into_family">Married Into Zubairiyya Family</Label>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                <Button 
                  onClick={() => createMemberMutation.mutate(newMember)}
                  disabled={!newMember.full_name || !newMember.gender}
                  className="bg-amber-600 hover:bg-amber-700"
                >
                  Add Member
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={showBulkUpload} onOpenChange={setShowBulkUpload}>
            <DialogTrigger asChild>
              <Card className="cursor-pointer hover:shadow-lg transition-all group border-2 border-dashed border-blue-300 hover:border-blue-500">
                <CardContent className="p-6 text-center">
                  <Upload className="w-12 h-12 text-blue-600 mx-auto mb-3 group-hover:scale-110 transition-transform" />
                  <h3 className="font-semibold text-gray-900">Bulk Upload</h3>
                  <p className="text-sm text-gray-600 mt-1">Upload CSV with multiple members</p>
                </CardContent>
              </Card>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Bulk Upload Family Members</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-900">
                      <p className="font-medium mb-2">CSV Format Instructions:</p>
                      <ul className="list-disc list-inside space-y-1 text-xs">
                        <li>Download the template to see the correct format</li>
                        <li>Link relationships using names: father_name, mother_name, spouse_name</li>
                        <li>Set is_blood_relative=true for Zubair descendants</li>
                        <li>Set married_into_family=true for spouses who married in</li>
                        <li>Add maiden_name for married-in spouses</li>
                        <li>Generation is calculated automatically from parent links</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={downloadTemplate}
                  variant="outline"
                  className="w-full"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download CSV Template
                </Button>

                <div>
                  <Label>Upload CSV File</Label>
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setCsvFile(e.target.files[0])}
                  />
                </div>

                {uploadStatus && (
                  <div className={`p-4 rounded-lg ${
                    uploadStatus.status === 'success' ? 'bg-green-50 border border-green-200' :
                    uploadStatus.status === 'error' ? 'bg-red-50 border border-red-200' :
                    'bg-blue-50 border border-blue-200'
                  }`}>
                    <p className={`text-sm font-medium ${
                      uploadStatus.status === 'success' ? 'text-green-900' :
                      uploadStatus.status === 'error' ? 'text-red-900' :
                      'text-blue-900'
                    }`}>
                      {uploadStatus.message}
                    </p>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowBulkUpload(false)}>Cancel</Button>
                <Button 
                  onClick={handleBulkUpload}
                  disabled={!csvFile || uploadStatus?.status === 'processing'}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload CSV
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Members Table */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>All Family Members</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Invite</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{member.full_name}</p>
                          {member.preferred_name && (
                            <p className="text-xs text-gray-500">"{member.preferred_name}"</p>
                          )}
                          {member.maiden_name && (
                            <p className="text-xs text-pink-600">née {member.maiden_name}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{member.email || '-'}</span>
                      </TableCell>
                      <TableCell>
                        {member.married_into_family ? (
                          <Badge className="bg-pink-100 text-pink-700">
                            <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                            Married In
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700">
                            Blood Relative
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={member.is_living ? 'bg-green-600' : 'bg-gray-400'}>
                          {member.is_living ? 'Living' : 'Deceased'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {member.is_living && member.email && !member.user_id && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => inviteMemberMutation.mutate(member)}
                            disabled={member.invite_status === 'invited'}
                          >
                            <Mail className="w-4 h-4 mr-1" />
                            {member.invite_status === 'invited' ? 'Invited' : 'Invite'}
                          </Button>
                        )}
                        {member.user_id && (
                          <Badge className="bg-green-600">Registered</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedMember(member);
                              setShowEditDialog(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => {
                              if (confirm(`Delete ${member.full_name}?`)) {
                                deleteMemberMutation.mutate(member.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}