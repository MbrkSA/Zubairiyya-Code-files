import React from "react";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, User } from "lucide-react";

export default function RelationshipPath({ members, fromMemberId, toMemberId, toMemberName }) {
  // BFS to find path between two members
  const findPath = (startId, endId) => {
    if (!startId || !endId || startId === endId) return null;
    
    const queue = [[startId]];
    const visited = new Set([startId]);
    
    while (queue.length > 0) {
      const path = queue.shift();
      const currentId = path[path.length - 1];
      const current = members.find(m => m.id === currentId);
      
      if (!current) continue;
      
      // Check all connections
      const connections = [
        current.father_id,
        current.mother_id,
        ...(current.spouse_ids || []),
        ...(current.children_ids || [])
      ].filter(Boolean);
      
      // Also check for children who list this person as parent
      const childrenOfCurrent = members.filter(
        m => m.father_id === currentId || m.mother_id === currentId
      );
      connections.push(...childrenOfCurrent.map(c => c.id));
      
      for (const nextId of connections) {
        if (nextId === endId) {
          return [...path, nextId];
        }
        
        if (!visited.has(nextId)) {
          visited.add(nextId);
          queue.push([...path, nextId]);
        }
      }
    }
    
    return null;
  };

  // Calculate relationship description
  const getRelationship = (pathIds) => {
    if (!pathIds || pathIds.length < 2) return null;
    
    const steps = [];
    for (let i = 0; i < pathIds.length - 1; i++) {
      const current = members.find(m => m.id === pathIds[i]);
      const next = members.find(m => m.id === pathIds[i + 1]);
      
      if (!current || !next) continue;
      
      if (next.father_id === current.id || next.mother_id === current.id) {
        steps.push({ type: 'child', member: next });
      } else if (current.father_id === next.id || current.mother_id === next.id) {
        steps.push({ type: 'parent', member: next });
      } else if ((current.spouse_ids || []).includes(next.id)) {
        steps.push({ type: 'spouse', member: next });
      } else if ((current.children_ids || []).includes(next.id)) {
        steps.push({ type: 'child', member: next });
      } else {
        steps.push({ type: 'relative', member: next });
      }
    }
    
    return steps;
  };

  const path = findPath(fromMemberId, toMemberId);
  const relationshipSteps = path ? getRelationship(path) : null;

  if (!path || !relationshipSteps) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-sm text-gray-500 text-center">Relationship path not available</p>
      </div>
    );
  }

  const getStepLabel = (step) => {
    if (step.type === 'parent') {
      return step.member.gender === 'male' ? 'Father' : 'Mother';
    } else if (step.type === 'child') {
      return step.member.gender === 'male' ? 'Son' : 'Daughter';
    } else if (step.type === 'spouse') {
      return step.member.gender === 'male' ? 'Husband' : 'Wife';
    }
    return 'Relative';
  };

  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-gray-900 text-sm">
        Path to {toMemberName}
      </h4>
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-4 border border-amber-200">
        <div className="flex flex-wrap items-center gap-2">
          {relationshipSteps.map((step, idx) => (
            <React.Fragment key={idx}>
              <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg shadow-sm border border-amber-200">
                <User className="w-4 h-4 text-amber-600" />
                <div className="text-left">
                  <p className="text-xs text-gray-500">{getStepLabel(step)}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {step.member.preferred_name || step.member.full_name.split(' ')[0]}
                  </p>
                </div>
              </div>
              {idx < relationshipSteps.length - 1 && (
                <ArrowRight className="w-4 h-4 text-amber-600 flex-shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-amber-200">
          <p className="text-xs text-gray-600">
            <span className="font-medium">{path.length - 1}</span> connection{path.length - 1 !== 1 ? 's' : ''} away
          </p>
        </div>
      </div>
    </div>
  );
}
