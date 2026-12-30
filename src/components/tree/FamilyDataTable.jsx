import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Heart, User, ArrowUpDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";

export default function FamilyDataTable({ members, onMemberClick, getGenerationLevel, getParentNames, getSpouseNames, getChildrenCount }) {
  const [sortField, setSortField] = useState('full_name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredAndSortedMembers = members
    .filter(m => 
      m.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.location?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      
      if (sortField === 'generation') {
        aVal = getGenerationLevel(a);
        bVal = getGenerationLevel(b);
      }
      
      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;
      
      const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return sortDirection === 'asc' ? comparison : -comparison;
    });

  const SortHeader = ({ field, label }) => (
    <TableHead 
      className="cursor-pointer hover:bg-amber-50 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        <ArrowUpDown className="w-4 h-4" />
      </div>
    </TableHead>
  );

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search members..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="max-w-md"
      />
      
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Photo</TableHead>
                  <SortHeader field="full_name" label="Full Name" />
                  <SortHeader field="preferred_name" label="Preferred Name" />
                  <TableHead>Type</TableHead>
                  <TableHead>Maiden Name</TableHead>
                  <SortHeader field="gender" label="Gender" />
                  <SortHeader field="birth_date" label="Birth Date" />
                  <SortHeader field="is_living" label="Status" />
                  <TableHead>Generation</TableHead>
                  <TableHead>Parents</TableHead>
                  <TableHead>Spouse(s)</TableHead>
                  <TableHead>Children</TableHead>
                  <SortHeader field="occupation" label="Occupation" />
                  <SortHeader field="location" label="Location" />
                  <SortHeader field="email" label="Email" />
                  <SortHeader field="phone" label="Phone" />
                  <TableHead>Branch</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedMembers.map((member) => (
                  <TableRow 
                    key={member.id} 
                    className="cursor-pointer hover:bg-amber-50 transition-colors"
                    onClick={() => onMemberClick(member)}
                  >
                    <TableCell>
                      {member.profile_photo ? (
                        <img 
                          src={member.profile_photo} 
                          alt={member.full_name}
                          className={`w-12 h-12 rounded-full object-cover ring-2 ${
                            member.married_into_family ? 'ring-pink-300' : 'ring-amber-300'
                          }`}
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          member.married_into_family 
                            ? 'bg-pink-100 text-pink-600' 
                            : 'bg-amber-100 text-amber-600'
                        }`}>
                          <User className="w-6 h-6" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{member.full_name}</TableCell>
                    <TableCell>{member.preferred_name || '-'}</TableCell>
                    <TableCell>
                      {member.married_into_family ? (
                        <Badge className="bg-pink-100 text-pink-700">
                          <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                          Married In
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700">Blood</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-pink-600">{member.maiden_name || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {member.gender === 'male' ? '♂ Male' : '♀ Female'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {member.birth_date ? new Date(member.birth_date).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={member.is_living ? 'bg-green-600' : 'bg-gray-400'}>
                        {member.is_living ? 'Living' : 'Deceased'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">Gen {getGenerationLevel(member)}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {getParentNames(member) || '-'}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {getSpouseNames(member) || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{getChildrenCount(member)}</Badge>
                    </TableCell>
                    <TableCell>{member.occupation || '-'}</TableCell>
                    <TableCell>{member.location || '-'}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{member.email || '-'}</TableCell>
                    <TableCell>{member.phone || '-'}</TableCell>
                    <TableCell>{member.branch_name || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      <div className="text-sm text-gray-600 text-center">
        Showing {filteredAndSortedMembers.length} of {members.length} members
      </div>
    </div>
  );
}