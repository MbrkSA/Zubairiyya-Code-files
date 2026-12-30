import React, { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Users,
  GitBranch,
  Table as TableIcon,
  Filter,
  RotateCcw,
  AlertTriangle,
  Heart,
  Image as ImageIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion } from "framer-motion";
import MemberCardWithTooltip from "../components/tree/MemberCardWithTooltip";
import FamilyDataTable from "../components/tree/FamilyDataTable";
import CurvedTierTree from "../components/tree/CurvedTierTree";
import MemberDetailDialog from "../components/members/MemberDetailDialog";

const EMPTY_TREE = {
  founder: null,
  root: null,
  generations: [],
  members: [],
  unlinked: [],
  stats: null,
};

export default function FamilyTree() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("generations");
  const [genderFilter, setGenderFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [rootId, setRootId] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);

  const { data: tree = EMPTY_TREE, isLoading, isError, error } = useQuery({
    queryKey: ["familyTree", rootId],
    queryFn: async () => {
      const res = await base44.functions.invoke("getFamilyTree", rootId ? { rootId } : {});
      return res.data;
    },
  });

  const members = tree.members || [];
  const stats = tree.stats;

  const byId = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members]
  );

  const branches = useMemo(
    () => [...new Set(members.map((m) => m.branch_name).filter(Boolean))].sort(),
    [members]
  );

  const maxGeneration = useMemo(
    () => (tree.generations || []).length,
    [tree.generations]
  );

  const matchesFilters = (member) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      [member.full_name, member.preferred_name, member.location, member.occupation, member.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));

    const matchesGender = genderFilter === "all" || member.gender === genderFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "living" && member.is_living) ||
      (statusFilter === "deceased" && !member.is_living);
    const matchesBranch = branchFilter === "all" || member.branch_name === branchFilter;

    return matchesSearch && matchesGender && matchesStatus && matchesBranch;
  };

  const filteredMembers = members.filter(matchesFilters);

  const getParentNames = (member) => {
    const father = member.father_id ? byId[member.father_id] : null;
    const mother = member.mother_id ? byId[member.mother_id] : null;
    const names = [father, mother].filter(Boolean).map((p) => p.preferred_name || p.full_name);
    return names.length ? names.join(", ") : null;
  };

  const getSpouseNames = (member) => {
    const spouses = (member.spouse_ids || [])
      .map((id) => byId[id])
      .filter(Boolean)
      .map((s) => s.preferred_name || s.full_name);
    return spouses.length ? spouses.join(", ") : null;
  };

  const getChildrenCount = (member) =>
    members.filter((m) => m.father_id === member.id || m.mother_id === member.id).length;

  const getGenerationLevel = (member) => {
    if (member.generation) return member.generation;
    const gen = (tree.generations || []).find((g) =>
      g.members.some((m) => m.id === member.id)
    );
    return gen ? gen.depth : null;
  };

  const clearFilters = () => {
    setSearchQuery("");
    setGenderFilter("all");
    setStatusFilter("all");
    setBranchFilter("all");
  };

  const activeFilters =
    searchQuery || genderFilter !== "all" || statusFilter !== "all" || branchFilter !== "all";

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <GitBranch className="w-10 h-10 text-green-700" />
            Zubairiyya Family Tree
          </h1>
          <p className="text-gray-600">
            {rootId && tree.root
              ? `Showing the descendants of ${tree.root.full_name}`
              : `The lineage of ${tree.founder?.full_name || "the founder"} across ${maxGeneration} generations`}
          </p>
        </div>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            {[
              { label: "Members", value: stats.total, icon: Users, tone: "text-green-700" },
              { label: "Generations", value: stats.generationCount, icon: GitBranch, tone: "text-emerald-700" },
              { label: "Living", value: stats.living, icon: Heart, tone: "text-green-600" },
              { label: "Blood Relatives", value: stats.bloodRelatives, icon: Users, tone: "text-amber-700" },
              { label: "Married In", value: stats.marriedIn, icon: Heart, tone: "text-pink-600" },
              { label: "With Photo", value: stats.withPhoto, icon: ImageIcon, tone: "text-blue-600" },
            ].map((stat) => (
              <Card key={stat.label} className="shadow-sm">
                <CardContent className="p-4">
                  <stat.icon className={`w-5 h-5 mb-2 ${stat.tone}`} />
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search by name, location, occupation or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Tabs value={viewMode} onValueChange={setViewMode}>
              <TabsList>
                <TabsTrigger value="generations" className="gap-2">
                  <GitBranch className="w-4 h-4" />
                  Generations
                </TabsTrigger>
                <TabsTrigger value="table" className="gap-2">
                  <TableIcon className="w-4 h-4" />
                  Table
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filters:</span>
            </div>

            <Select value={genderFilter} onValueChange={setGenderFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Genders</SelectItem>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="living">Living</SelectItem>
                <SelectItem value="deceased">Deceased</SelectItem>
              </SelectContent>
            </Select>

            <Select value={branchFilter} onValueChange={setBranchFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Branches</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch} value={branch}>
                    {branch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {activeFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}

            {rootId && (
              <Button variant="outline" size="sm" onClick={() => setRootId(null)}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Back to {tree.founder?.preferred_name || "founder"}
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            {Array(3).fill(0).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <div className="grid md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {Array(6).fill(0).map((_, j) => (
                    <Skeleton key={j} className="h-32" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <Card className="border-red-200">
            <CardContent className="p-12 text-center">
              <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-gray-900 font-semibold mb-2">Could not load the family tree</p>
              <p className="text-gray-500 text-sm">{error?.message || "Please try again."}</p>
            </CardContent>
          </Card>
        ) : members.length === 0 ? (
          <Card>
            <CardContent className="p-16 text-center">
              <Users className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No family members yet</p>
              <p className="text-gray-400 text-sm mt-2">
                Add members in the admin panel to start building the tree.
              </p>
            </CardContent>
          </Card>
        ) : viewMode === "table" ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <FamilyDataTable
              members={filteredMembers}
              onMemberClick={setSelectedMember}
              getGenerationLevel={getGenerationLevel}
              getParentNames={getParentNames}
              getSpouseNames={getSpouseNames}
              getChildrenCount={getChildrenCount}
            />
          </motion.div>
        ) : (
          <div className="space-y-8">
            <CurvedTierTree
              members={activeFilters ? filteredMembers : members}
              root={tree.root}
              onMemberClick={setSelectedMember}
            />

            {tree.unlinked && tree.unlinked.length > 0 && (
              <Card className="border-amber-300 bg-amber-50/60">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {tree.unlinked.length} members not yet placed in the tree
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        These records have no parents linked. Add a father or mother in the admin
                        panel and they will appear in the generations above automatically.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {tree.unlinked
                      .filter(matchesFilters)
                      .map((member) => (
                        <MemberCardWithTooltip
                          key={member.id}
                          member={member}
                          onClick={() => setSelectedMember(member)}
                        />
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      <MemberDetailDialog
        member={selectedMember}
        members={members}
        onClose={() => setSelectedMember(null)}
        onSelectMember={(next) => setSelectedMember(next)}
        onFocusBranch={(member) => setRootId(member.id)}
      />
    </div>
  );
}