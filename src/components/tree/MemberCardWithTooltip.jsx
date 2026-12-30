import React from "react";
import { User, Heart, MapPin, Briefcase, Phone, Mail, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { motion } from "framer-motion";

export default function MemberCardWithTooltip({ member, onClick }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            className="group cursor-pointer"
            onClick={onClick}
          >
            <div className="relative">
              {member.profile_photo ? (
                <img 
                  src={member.profile_photo}
                  alt={member.full_name}
                  className={`w-full aspect-square object-cover rounded-xl ring-4 transition-all ${
                    member.married_into_family 
                      ? 'ring-pink-300 group-hover:ring-pink-500' 
                      : 'ring-amber-300 group-hover:ring-amber-500'
                  }`}
                />
              ) : (
                <div className={`w-full aspect-square rounded-xl flex items-center justify-center ring-4 transition-all ${
                  member.married_into_family 
                    ? 'bg-gradient-to-br from-pink-400 to-pink-600 ring-pink-300 group-hover:ring-pink-500' 
                    : 'bg-gradient-to-br from-amber-400 to-orange-500 ring-amber-300 group-hover:ring-amber-500'
                }`}>
                  <User className="w-12 h-12 text-white" />
                </div>
              )}
              <div className={`absolute top-2 right-2 w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center ${
                member.is_living ? 'bg-green-500' : 'bg-gray-400'
              }`}>
                {member.is_living && <Heart className="w-3 h-3 text-white" />}
              </div>
              {member.married_into_family && (
                <div className="absolute top-2 left-2">
                  <Badge className="bg-pink-600 text-white text-xs shadow-lg">
                    <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                    Spouse
                  </Badge>
                </div>
              )}
            </div>
            <div className="mt-3 text-center">
              <p className={`font-semibold text-sm transition-colors line-clamp-2 ${
                member.married_into_family 
                  ? 'text-pink-900 group-hover:text-pink-700' 
                  : 'text-gray-900 group-hover:text-amber-700'
              }`}>
                {member.full_name}
              </p>
              {member.preferred_name && member.preferred_name !== member.full_name && (
                <p className="text-xs text-gray-500 mt-1 truncate">"{member.preferred_name}"</p>
              )}
              {member.maiden_name && (
                <p className="text-xs text-pink-600 mt-1 truncate">née {member.maiden_name}</p>
              )}
            </div>
          </motion.div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs p-4 bg-white shadow-xl border-2 border-amber-200">
          <div className="space-y-3">
            <div>
              <p className="font-bold text-gray-900 text-base">{member.full_name}</p>
              {member.preferred_name && (
                <p className="text-sm text-gray-600">"{member.preferred_name}"</p>
              )}
            </div>
            {member.birth_date && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>Born: {new Date(member.birth_date).toLocaleDateString()}</span>
              </div>
            )}
            {member.occupation && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Briefcase className="w-4 h-4 text-amber-600" />
                <span>{member.occupation}</span>
              </div>
            )}
            {member.location && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <MapPin className="w-4 h-4 text-amber-600" />
                <span>{member.location}</span>
              </div>
            )}
            {member.phone && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Phone className="w-4 h-4 text-amber-600" />
                <span>{member.phone}</span>
              </div>
            )}
            {member.email && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Mail className="w-4 h-4 text-amber-600" />
                <span className="truncate">{member.email}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-1 pt-2">
              {member.married_into_family ? (
                <Badge className="bg-pink-100 text-pink-700 text-xs">
                  <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                  Married In
                </Badge>
              ) : (
                <Badge className="bg-amber-100 text-amber-700 text-xs">Blood Relative</Badge>
              )}
              <Badge variant={member.is_living ? "default" : "secondary"} className="text-xs">
                {member.is_living ? 'Living' : 'Deceased'}
              </Badge>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}