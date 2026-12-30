import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { User, Heart, Calendar, MapPin, Briefcase, GraduationCap, Award } from "lucide-react";

export default function BookPage({ page, isEditing, members, onUpdateContent }) {
  const [editableContent, setEditableContent] = useState(page.content);

  const handleChange = (field, value) => {
    const newContent = { ...editableContent, [field]: value };
    setEditableContent(newContent);
    onUpdateContent(newContent);
  };

  if (page.type === 'intro') {
    return (
      <div className="p-16 flex flex-col items-center justify-center min-h-[800px] bg-gradient-to-br from-green-100 via-emerald-50 to-lime-100">
        {isEditing ? (
          <div className="w-full max-w-2xl space-y-6">
            <Input
              value={editableContent.title || ''}
              onChange={(e) => handleChange('title', e.target.value)}
              className="text-5xl font-bold text-center border-2 border-green-300"
              placeholder="Book Title"
            />
            <Textarea
              value={editableContent.introduction || ''}
              onChange={(e) => handleChange('introduction', e.target.value)}
              rows={10}
              className="text-lg text-center border-2 border-green-300"
              placeholder="Introduction text..."
            />
          </div>
        ) : (
          <div className="text-center space-y-8">
            <h1 className="text-6xl font-bold text-green-900 mb-8">
              {editableContent.title || 'Our Family Heritage'}
            </h1>
            <div className="w-32 h-1 bg-gradient-to-r from-green-600 to-emerald-600 mx-auto rounded-full"></div>
            <p className="text-xl text-gray-700 leading-relaxed max-w-2xl mx-auto whitespace-pre-wrap">
              {editableContent.introduction || 'Welcome to our family history...'}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (page.type === 'founder') {
    const member = editableContent.member;
    return (
      <div className="p-12 min-h-[800px]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-5xl font-bold text-green-900 mb-4">The Founder</h2>
            <div className="w-24 h-1 bg-gradient-to-r from-green-600 to-emerald-600 mx-auto rounded-full"></div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 items-start">
            <div className="flex justify-center">
              {member?.profile_photo ? (
                <img 
                  src={member.profile_photo}
                  alt={member.full_name}
                  className="w-80 h-80 object-cover rounded-2xl shadow-2xl ring-8 ring-green-200"
                />
              ) : (
                <div className="w-80 h-80 bg-gradient-to-br from-green-600 to-emerald-700 rounded-2xl flex items-center justify-center shadow-2xl ring-8 ring-green-200">
                  <User className="w-32 h-32 text-white" />
                </div>
              )}
            </div>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-4xl font-bold text-gray-900 mb-2">{member?.full_name}</h3>
                {member?.preferred_name && (
                  <p className="text-xl text-gray-600 italic">"{member.preferred_name}"</p>
                )}
              </div>
              
              {member?.birth_date && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Calendar className="w-5 h-5 text-green-600" />
                  <span className="font-medium">Born: {new Date(member.birth_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
              )}
              
              {member?.occupation && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Briefcase className="w-5 h-5 text-green-600" />
                  <span>{member.occupation}</span>
                </div>
              )}
              
              {member?.location && (
                <div className="flex items-center gap-3 text-gray-700">
                  <MapPin className="w-5 h-5 text-green-600" />
                  <span>{member.location}</span>
                </div>
              )}
              
              {member?.bio && (
                <div className="mt-6">
                  <h4 className="font-bold text-lg text-gray-900 mb-2">Biography</h4>
                  <p className="text-gray-700 leading-relaxed">{member.bio}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (page.type === 'member_profile') {
    const member = editableContent.member;
    const rel = editableContent.relationships;
    
    return (
      <div className="p-12 min-h-[800px]">
        <div className="max-w-5xl mx-auto">
          <div className="mb-8">
            <h2 className="text-4xl font-bold text-green-900 mb-2">{member?.full_name}</h2>
            {member?.preferred_name && (
              <p className="text-xl text-gray-600 italic">Known as "{member.preferred_name}"</p>
            )}
            <div className="w-20 h-1 bg-gradient-to-r from-green-600 to-emerald-600 mt-4 rounded-full"></div>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-1">
              {member?.profile_photo ? (
                <img 
                  src={member.profile_photo}
                  alt={member.full_name}
                  className="w-full aspect-square object-cover rounded-xl shadow-xl ring-4 ring-green-200"
                />
              ) : (
                <div className="w-full aspect-square bg-gradient-to-br from-green-600 to-emerald-700 rounded-xl flex items-center justify-center shadow-xl ring-4 ring-green-200">
                  <User className="w-24 h-24 text-white" />
                </div>
              )}
              
              <div className="mt-6 space-y-3">
                {member?.birth_date && (
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-green-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Born</p>
                      <p className="text-sm font-medium">{new Date(member.birth_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                )}
                {member?.occupation && (
                  <div className="flex items-start gap-2">
                    <Briefcase className="w-4 h-4 text-green-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Occupation</p>
                      <p className="text-sm font-medium">{member.occupation}</p>
                    </div>
                  </div>
                )}
                {member?.location && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-green-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Location</p>
                      <p className="text-sm font-medium">{member.location}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="md:col-span-2 space-y-6">
              {member?.bio && (
                <div>
                  <h4 className="font-bold text-lg text-gray-900 mb-2">Biography</h4>
                  <p className="text-gray-700 leading-relaxed">{member.bio}</p>
                </div>
              )}
              
              {member?.education && (
                <div>
                  <h4 className="font-bold text-lg text-gray-900 mb-2 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-green-600" />
                    Education
                  </h4>
                  <p className="text-gray-700 leading-relaxed">{member.education}</p>
                </div>
              )}
              
              {member?.achievements && (
                <div>
                  <h4 className="font-bold text-lg text-gray-900 mb-2 flex items-center gap-2">
                    <Award className="w-5 h-5 text-green-600" />
                    Achievements
                  </h4>
                  <p className="text-gray-700 leading-relaxed">{member.achievements}</p>
                </div>
              )}
              
              <div>
                <h4 className="font-bold text-lg text-gray-900 mb-3">Family</h4>
                <div className="grid grid-cols-2 gap-3">
                  {rel?.father && (
                    <Card className="p-3 bg-blue-50">
                      <p className="text-xs text-gray-600 mb-1">Father</p>
                      <p className="font-medium text-sm">{rel.father.preferred_name || rel.father.full_name}</p>
                    </Card>
                  )}
                  {rel?.mother && (
                    <Card className="p-3 bg-pink-50">
                      <p className="text-xs text-gray-600 mb-1">Mother</p>
                      <p className="font-medium text-sm">{rel.mother.preferred_name || rel.mother.full_name}</p>
                    </Card>
                  )}
                  {rel?.spouses?.map(spouse => (
                    <Card key={spouse.id} className="p-3 bg-red-50">
                      <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                        <Heart className="w-3 h-3" fill="currentColor" />
                        Spouse
                      </p>
                      <p className="font-medium text-sm">{spouse.preferred_name || spouse.full_name}</p>
                    </Card>
                  ))}
                  {rel?.children?.length > 0 && (
                    <Card className="p-3 bg-green-50 col-span-2">
                      <p className="text-xs text-gray-600 mb-1">Children ({rel.children.length})</p>
                      <p className="font-medium text-sm">
                        {rel.children.map(c => c.preferred_name || c.full_name.split(' ')[0]).join(', ')}
                      </p>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (page.type === 'lineage') {
    const rootMember = editableContent.rootMember;
    const descendants = editableContent.descendants || [];
    
    return (
      <div className="p-12 min-h-[800px] bg-gradient-to-br from-green-50 to-emerald-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-green-900 mb-2">
              The Lineage of {rootMember?.preferred_name || rootMember?.full_name}
            </h2>
            <p className="text-gray-600">Complete family tree showing all descendants</p>
            <div className="w-24 h-1 bg-gradient-to-r from-green-600 to-emerald-600 mx-auto mt-4 rounded-full"></div>
          </div>
          
          <div className="space-y-8">
            {/* Root member */}
            <Card className="p-6 bg-white shadow-lg border-2 border-green-300">
              <div className="flex items-center gap-4">
                {rootMember?.profile_photo ? (
                  <img src={rootMember.profile_photo} alt={rootMember.full_name} className="w-20 h-20 rounded-full object-cover ring-4 ring-green-200" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-600 to-emerald-700 flex items-center justify-center ring-4 ring-green-200">
                    <User className="w-10 h-10 text-white" />
                  </div>
                )}
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">{rootMember?.full_name}</h3>
                  <p className="text-gray-600">{rootMember?.occupation}</p>
                </div>
              </div>
            </Card>
            
            {/* Descendants */}
            <div className="ml-12 space-y-6">
              <h4 className="font-bold text-xl text-gray-800">Descendants ({descendants.length})</h4>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {descendants.map(descendant => (
                  <Card key={descendant.id} className="p-4 bg-white hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      {descendant.profile_photo ? (
                        <img src={descendant.profile_photo} alt={descendant.full_name} className="w-14 h-14 rounded-full object-cover ring-2 ring-green-100" />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center ring-2 ring-green-100">
                          <User className="w-7 h-7 text-white" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 truncate">{descendant.preferred_name || descendant.full_name}</p>
                        {descendant.occupation && (
                          <p className="text-xs text-gray-500 truncate">{descendant.occupation}</p>
                        )}
                        {descendant.is_living && (
                          <div className="flex items-center gap-1 mt-1">
                            <Heart className="w-3 h-3 text-green-500" fill="currentColor" />
                            <span className="text-xs text-green-600">Living</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}