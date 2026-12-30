import React from "react";
import { Card } from "@/components/ui/card";
import { Home, User, Users, GitBranch } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PageThumbnails({ pages, currentPageIndex, onPageSelect, members }) {
  const getPageIcon = (type) => {
    switch (type) {
      case 'intro': return Home;
      case 'founder': return User;
      case 'member_profile': return User;
      case 'lineage': return GitBranch;
      default: return Home;
    }
  };

  const getPageTitle = (page) => {
    switch (page.type) {
      case 'intro':
        return 'Introduction';
      case 'founder':
        return 'Founder';
      case 'member_profile':
        const member = members.find(m => m.id === page.member_id);
        return member?.preferred_name || member?.full_name || 'Profile';
      case 'lineage':
        const rootMember = members.find(m => m.id === page.member_id);
        return `Lineage of ${rootMember?.preferred_name || rootMember?.full_name?.split(' ')[0] || 'Member'}`;
      default:
        return 'Page';
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="font-bold text-sm text-gray-700 mb-4 px-2">Pages ({pages.length})</h3>
      <div className="space-y-2 max-h-[800px] overflow-y-auto pr-2">
        {pages.map((page, index) => {
          const Icon = getPageIcon(page.type);
          const isActive = index === currentPageIndex;
          
          return (
            <Card
              key={index}
              onClick={() => onPageSelect(index)}
              className={cn(
                "p-3 cursor-pointer transition-all hover:shadow-md",
                isActive 
                  ? "bg-green-100 border-2 border-green-600 shadow-md" 
                  : "bg-white hover:bg-green-50"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-8 h-8 rounded flex items-center justify-center flex-shrink-0",
                  isActive 
                    ? "bg-green-600 text-white" 
                    : "bg-gray-100 text-gray-600"
                )}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-xs font-medium truncate",
                    isActive ? "text-green-900" : "text-gray-700"
                  )}>
                    {getPageTitle(page)}
                  </p>
                  <p className="text-xs text-gray-500">Page {index + 1}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}