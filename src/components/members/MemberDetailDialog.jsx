import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  User,
  Heart,
  Calendar,
  MapPin,
  Briefcase,
  Phone,
  Mail,
  GitBranch,
  GraduationCap,
  Award,
  Users,
  Clock,
  Image as ImageIcon,
} from "lucide-react";

function PersonChip({ member, relation, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect && onSelect(member)}
      className="w-full text-left p-3 rounded-lg bg-green-50 hover:bg-green-100 transition-colors"
    >
      <p className="text-xs text-green-800 mb-1">{relation}</p>
      <p className="font-medium text-sm text-gray-900 truncate">
        {member.preferred_name || member.full_name}
      </p>
    </button>
  );
}

export default function MemberDetailDialog({ member, members = [], onClose, onSelectMember, onFocusBranch }) {
  if (!member) return null;

  const byId = Object.fromEntries(members.map((m) => [m.id, m]));
  const father = member.father_id ? byId[member.father_id] : null;
  const mother = member.mother_id ? byId[member.mother_id] : null;
  const spouses = (member.spouse_ids || []).map((id) => byId[id]).filter(Boolean);
  const children = members.filter((m) => m.father_id === member.id || m.mother_id === member.id);
  const siblings = members.filter(
    (m) =>
      m.id !== member.id &&
      (m.father_id || m.mother_id) &&
      ((member.father_id && m.father_id === member.father_id) ||
        (member.mother_id && m.mother_id === member.mother_id))
  );

  return (
    <Dialog open={!!member} onOpenChange={() => onClose && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-6">
            {member.profile_photo ? (
              <img
                src={member.profile_photo}
                alt={member.full_name}
                className="w-24 h-24 rounded-full object-cover ring-4 ring-green-200"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-600 to-emerald-700 flex items-center justify-center ring-4 ring-green-200">
                <User className="w-12 h-12 text-white" />
              </div>
            )}
            <div className="flex-1">
              <DialogTitle className="text-2xl mb-2">{member.full_name}</DialogTitle>
              {member.preferred_name && member.preferred_name !== member.full_name && (
                <p className="text-gray-600 italic mb-2">Known as "{member.preferred_name}"</p>
              )}
              {member.maiden_name && (
                <p className="text-pink-600 text-sm mb-2">née {member.maiden_name}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {member.married_into_family ? (
                  <Badge className="bg-pink-600">
                    <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                    Married In
                  </Badge>
                ) : (
                  <Badge className="bg-green-700">Blood Relative</Badge>
                )}
                <Badge variant={member.is_living ? "default" : "secondary"}>
                  {member.is_living ? "Living" : "Deceased"}
                </Badge>
                {member.branch_name && <Badge variant="outline">{member.branch_name}</Badge>}
                {member.generation && (
                  <Badge variant="outline">Generation {member.generation}</Badge>
                )}
              </div>
              {onFocusBranch && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => {
                    onFocusBranch(member);
                    onClose && onClose();
                  }}
                >
                  <GitBranch className="w-4 h-4 mr-2" />
                  Show this branch
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          <div className="grid md:grid-cols-2 gap-4">
            {member.birth_date && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Born</p>
                  <p className="font-medium">{new Date(member.birth_date).toLocaleDateString()}</p>
                </div>
              </div>
            )}
            {member.death_date && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Died</p>
                  <p className="font-medium">{new Date(member.death_date).toLocaleDateString()}</p>
                </div>
              </div>
            )}
            {member.occupation && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Occupation</p>
                  <p className="font-medium">{member.occupation}</p>
                </div>
              </div>
            )}
            {member.location && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Location</p>
                  <p className="font-medium">{member.location}</p>
                </div>
              </div>
            )}
          </div>

          {member.bio && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Biography</h3>
              <p className="text-gray-600 leading-relaxed">{member.bio}</p>
            </div>
          )}

          {member.education && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-green-600" />
                Education
              </h3>
              <p className="text-gray-600 leading-relaxed">{member.education}</p>
            </div>
          )}

          {member.achievements && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Award className="w-5 h-5 text-green-600" />
                Achievements
              </h3>
              <p className="text-gray-600 leading-relaxed">{member.achievements}</p>
            </div>
          )}

          {(father || mother || spouses.length > 0 || children.length > 0 || siblings.length > 0) && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Users className="w-5 h-5 text-green-600" />
                Family
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {father && <PersonChip member={father} relation="Father" onSelect={onSelectMember} />}
                {mother && <PersonChip member={mother} relation="Mother" onSelect={onSelectMember} />}
                {spouses.map((s) => (
                  <PersonChip key={s.id} member={s} relation="Spouse" onSelect={onSelectMember} />
                ))}
                {children.map((c) => (
                  <PersonChip
                    key={c.id}
                    member={c}
                    relation={c.gender === "male" ? "Son" : "Daughter"}
                    onSelect={onSelectMember}
                  />
                ))}
                {siblings.slice(0, 4).map((s) => (
                  <PersonChip
                    key={s.id}
                    member={s}
                    relation={s.gender === "male" ? "Brother" : "Sister"}
                    onSelect={onSelectMember}
                  />
                ))}
              </div>
            </div>
          )}

          {member.life_events && member.life_events.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Clock className="w-5 h-5 text-green-600" />
                Life Events
              </h3>
              <div className="space-y-3">
                {[...member.life_events]
                  .sort((a, b) => (a.year || "").localeCompare(b.year || ""))
                  .map((event, index) => (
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

          {member.media_gallery && member.media_gallery.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-green-600" />
                Photos & Videos
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {member.media_gallery.map((media, index) => (
                  <div key={index} className="relative group">
                    {media.type === "photo" ? (
                      <img
                        src={media.url}
                        alt={media.caption || ""}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                    ) : (
                      <video src={media.url} className="w-full h-24 object-cover rounded-lg" controls />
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

          {(member.phone || member.email) && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Contact Information</h3>
              <div className="space-y-2">
                {member.phone && (
                  <div className="flex items-center gap-3 text-gray-600">
                    <Phone className="w-4 h-4" />
                    <a href={`tel:${member.phone}`} className="hover:text-green-700">
                      {member.phone}
                    </a>
                  </div>
                )}
                {member.email && (
                  <div className="flex items-center gap-3 text-gray-600">
                    <Mail className="w-4 h-4" />
                    <a href={`mailto:${member.email}`} className="hover:text-green-700">
                      {member.email}
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}