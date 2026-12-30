import React from "react";
import { motion } from "framer-motion";
import { User, Heart, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import MemberCardWithTooltip from "./MemberCardWithTooltip";

export default function HorizontalTreeView({ members, patriarch, matriarch }) {
  const getChildrenOf = (parentId) => {
    return members.filter(m => m.father_id === parentId || m.mother_id === parentId);
  };

  const renderNode = (member, depth = 0) => {
    const children = getChildrenOf(member.id);
    const spouses = member.spouse_ids?.map(id => members.find(m => m.id === id)).filter(Boolean) || [];

    return (
      <motion.div
        key={member.id}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: depth * 0.05 }}
        className="flex items-start gap-4 mb-4"
      >
        <div className="flex-shrink-0 w-48">
          <MemberCardWithTooltip member={member} />
        </div>

        {(children.length > 0 || spouses.length > 0) && (
          <div className="flex-1 flex items-center gap-4">
            <div className="flex flex-col items-center">
              <div className={`h-full w-0.5 ${member.married_into_family ? 'bg-pink-300' : 'bg-amber-300'}`} style={{ minHeight: '100px' }} />
              <ChevronRight className="w-6 h-6 text-amber-600" />
            </div>

            <div className="flex-1 space-y-4">
              {spouses.map(spouse => (
                <div key={spouse.id} className="w-48">
                  <Badge className="mb-2 bg-pink-100 text-pink-700">
                    <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                    Spouse
                  </Badge>
                  <MemberCardWithTooltip member={spouse} />
                </div>
              ))}

              {children.length > 0 && (
                <div className="space-y-4 pl-8 border-l-2 border-amber-200">
                  {children.map(child => renderNode(child, depth + 1))}
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8 overflow-x-auto">
      <div className="min-w-max">
        {patriarch && (
          <div className="mb-8">
            <div className="flex items-center gap-8">
              <div className="w-48">
                <Badge className="mb-2 bg-amber-600 text-white">Patriarch</Badge>
                <MemberCardWithTooltip member={patriarch} />
              </div>
              {matriarch && (
                <>
                  <Heart className="w-8 h-8 text-pink-500" fill="currentColor" />
                  <div className="w-48">
                    <Badge className="mb-2 bg-amber-600 text-white">Matriarch</Badge>
                    <MemberCardWithTooltip member={matriarch} />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="space-y-6">
          {patriarch && getChildrenOf(patriarch.id).map(child => renderNode(child, 0))}
        </div>
      </div>
    </div>
  );
}