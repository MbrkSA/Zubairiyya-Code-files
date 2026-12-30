import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { User, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function RadialTreeView({ members, patriarch, onMemberClick }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  
  const getChildrenOf = (parentId) => {
    return members.filter(m => m.father_id === parentId || m.mother_id === parentId);
  };

  const getGenerationLevel = (member) => {
    if (!member.father_id && !member.mother_id) return 0;
    
    const calculateDepth = (memberId, visited = new Set()) => {
      if (visited.has(memberId)) return 0;
      visited.add(memberId);
      
      const m = members.find(mem => mem.id === memberId);
      if (!m) return 0;
      if (!m.father_id && !m.mother_id) return 0;
      
      const fatherDepth = m.father_id ? calculateDepth(m.father_id, visited) : 0;
      const motherDepth = m.mother_id ? calculateDepth(m.mother_id, visited) : 0;
      
      return Math.max(fatherDepth, motherDepth) + 1;
    };
    
    return calculateDepth(member.id);
  };

  useEffect(() => {
    if (!patriarch || !canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const container = containerRef.current;
    
    const width = container.offsetWidth;
    const height = Math.max(800, container.offsetHeight);
    
    canvas.width = width;
    canvas.height = height;

    const centerX = width / 2;
    const centerY = height / 2;
    
    ctx.clearRect(0, 0, width, height);

    // Group members by generation
    const generations = {};
    members.forEach(member => {
      const gen = getGenerationLevel(member);
      if (!generations[gen]) generations[gen] = [];
      generations[gen].push(member);
    });

    const maxGen = Math.max(...Object.keys(generations).map(Number));
    const radiusStep = Math.min(150, (Math.min(width, height) / 2 - 100) / (maxGen + 1));

    const positions = {};

    // Calculate positions
    Object.keys(generations).forEach(gen => {
      const genNum = parseInt(gen);
      const genMembers = generations[gen];
      const radius = genNum === 0 ? 0 : radiusStep * (genNum + 1);
      const angleStep = (2 * Math.PI) / genMembers.length;

      genMembers.forEach((member, index) => {
        const angle = index * angleStep - Math.PI / 2;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        positions[member.id] = { x, y, member };
      });
    });

    // Draw connections
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
    ctx.lineWidth = 2;
    
    members.forEach(member => {
      if (member.father_id && positions[member.father_id]) {
        const from = positions[member.father_id];
        const to = positions[member.id];
        
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
    });

    // Draw generation circles
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= maxGen + 1; i++) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radiusStep * i, 0, 2 * Math.PI);
      ctx.stroke();
    }

  }, [members, patriarch]);

  const getMemberPosition = (member) => {
    const gen = getGenerationLevel(member);
    const genMembers = members.filter(m => getGenerationLevel(m) === gen);
    const index = genMembers.findIndex(m => m.id === member.id);
    
    const width = containerRef.current?.offsetWidth || 1000;
    const height = Math.max(800, containerRef.current?.offsetHeight || 800);
    const centerX = width / 2;
    const centerY = height / 2;
    const maxGen = Math.max(...members.map(m => getGenerationLevel(m)));
    const radiusStep = Math.min(150, (Math.min(width, height) / 2 - 100) / (maxGen + 1));
    
    const radius = gen === 0 ? 0 : radiusStep * (gen + 1);
    const angleStep = (2 * Math.PI) / genMembers.length;
    const angle = index * angleStep - Math.PI / 2;
    
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    
    return { 
      left: x - 48,
      top: y - 48
    };
  };

  return (
    <div ref={containerRef} className="bg-white rounded-2xl shadow-lg p-8 relative" style={{ minHeight: '800px' }}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      
      <div className="relative" style={{ minHeight: '800px' }}>
        {members.map(member => {
          const pos = getMemberPosition(member);
          return (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: getGenerationLevel(member) * 0.1 }}
              className="absolute cursor-pointer group"
              style={{
                left: `${pos.left}px`,
                top: `${pos.top}px`,
                width: '96px'
              }}
              onClick={() => onMemberClick && onMemberClick(member)}
            >
              <div className="relative">
                {member.profile_photo ? (
                  <img 
                    src={member.profile_photo}
                    alt={member.full_name}
                    className={`w-24 h-24 rounded-full object-cover ring-4 transition-all group-hover:ring-6 ${
                      member.married_into_family 
                        ? 'ring-pink-300 group-hover:ring-pink-500' 
                        : 'ring-amber-300 group-hover:ring-amber-500'
                    }`}
                  />
                ) : (
                  <div className={`w-24 h-24 rounded-full flex items-center justify-center ring-4 transition-all group-hover:ring-6 ${
                    member.married_into_family 
                      ? 'bg-gradient-to-br from-pink-400 to-pink-600 ring-pink-300 group-hover:ring-pink-500' 
                      : 'bg-gradient-to-br from-amber-400 to-orange-500 ring-amber-300 group-hover:ring-amber-500'
                  }`}>
                    <User className="w-12 h-12 text-white" />
                  </div>
                )}
                
                {member.married_into_family && (
                  <div className="absolute -top-2 -right-2">
                    <div className="bg-pink-600 rounded-full p-1">
                      <Heart className="w-4 h-4 text-white" fill="currentColor" />
                    </div>
                  </div>
                )}
                
                <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${
                  member.is_living ? 'bg-green-500' : 'bg-gray-400'
                }`} />
              </div>
              
              <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 w-32 text-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="bg-black/80 text-white text-xs py-1 px-2 rounded whitespace-nowrap">
                  {member.preferred_name || member.full_name}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}