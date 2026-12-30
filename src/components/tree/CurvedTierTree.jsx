import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { User, Heart } from "lucide-react";

const MAX_TIERS = 5;
const SETTLE_MS = 220;
const SWIPE_TO_NEXT_PX = 12;

const STYLES = `
.ctt-scroll { --ctt-card-w: 150px; position: relative; overflow-y: auto; overflow-x: hidden; overscroll-behavior-y: contain; padding: 8px 0 40px; }
.ctt-tier { position: relative; height: 200px; margin: 4px 0; }
.ctt-band { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.ctt-lane {
  position: relative; z-index: 2; display: flex; align-items: center; gap: 18px;
  width: 100%; height: 100%; overflow-x: auto; overflow-y: hidden;
  padding-left: calc(50% - var(--ctt-card-w) / 2);
  padding-right: calc(50% - var(--ctt-card-w) / 2);
  scrollbar-width: none; overscroll-behavior-x: contain;
  touch-action: pan-x pan-y; cursor: grab; user-select: none;
}
.ctt-lane::-webkit-scrollbar { display: none; }
.ctt-lane.dragging { cursor: grabbing; }
.ctt-card {
  flex: 0 0 var(--ctt-card-w); border-radius: 22px; padding: 12px 10px; text-align: center;
  background: rgba(255,255,255,0.78); border: 1px solid rgba(187, 220, 197, 0.9);
  opacity: .6; transform-origin: center center; will-change: transform, opacity;
  transition: box-shadow .2s, background .2s; cursor: pointer;
}
.ctt-card.focused { background: #ffffff; box-shadow: 0 14px 32px rgba(22,101,52,.18); border-color: #4d7c5f; }
@media (max-width: 600px) {
  .ctt-scroll { --ctt-card-w: calc((100vw - 24px) / 5); }
  .ctt-tier { height: 172px; }
  .ctt-lane { gap: 0; }
  .ctt-card { padding: 8px 2px; border-radius: 20px; }
}
`;

function sortByBirth(list) {
  return [...list].sort((a, b) =>
    String(a.birth_date || "").localeCompare(String(b.birth_date || ""))
  );
}

function curveAt(dx, halfWidth) {
  const mobile = typeof window !== "undefined" && window.matchMedia("(max-width:600px)").matches;
  if (mobile) {
    const slot = window.innerWidth / 5;
    const distance = Math.abs(dx) / Math.max(1, slot);
    const scale = distance <= 1 ? 1 - 0.25 * distance : 0.75 - 0.2 * Math.min(1, distance - 1);
    const opacity = distance <= 1 ? 1 - 0.25 * distance : 0.75 - 0.25 * Math.min(1, distance - 1);
    const u = Math.max(-2, Math.min(2, dx / Math.max(1, slot)));
    return { y: 14 - 8 * u * u, rotation: Math.max(-12, Math.min(12, -6 * u)), scale, opacity };
  }
  const u = Math.max(-1.5, Math.min(1.5, dx / Math.max(halfWidth, 1)));
  return {
    y: 20 - 34 * u * u,
    rotation: Math.max(-12, Math.min(12, -12 * u)),
    scale: 1.075 - 0.13 * Math.min(1, Math.abs(u)),
    opacity: 1 - 0.48 * Math.min(1, Math.abs(u))
  };
}

export default function CurvedTierTree({ members, root, onMemberClick }) {
  const childrenMap = useMemo(() => {
    const map = new Map();
    members.forEach((m) => {
      [m.father_id, m.mother_id].forEach((parentId) => {
        if (!parentId) return;
        if (!map.has(parentId)) map.set(parentId, []);
        const list = map.get(parentId);
        if (!list.some((x) => x.id === m.id)) list.push(m);
      });
    });
    map.forEach((value, key) => map.set(key, sortByBirth(value)));
    return map;
  }, [members]);

  const [model, setModel] = useState({ lists: [], path: [] });

  const scrollRef = useRef(null);
  const laneRefs = useRef([]);
  const svgRef = useRef(null);
  const settleTimers = useRef([]);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0, mode: null });

  useEffect(() => {
    if (!root) {
      setModel({ lists: [], path: [] });
      return;
    }
    const lists = [[root]];
    const path = [root];
    for (let depth = 1; depth < MAX_TIERS; depth += 1) {
      const kids = childrenMap.get(path[depth - 1].id) || [];
      if (!kids.length) break;
      lists.push(kids);
      path.push(kids[0]);
    }
    setModel({ lists, path });
  }, [root?.id, childrenMap]);

  const updateCurve = (lane) => {
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    lane.querySelectorAll("[data-card-id]").forEach((card) => {
      const cardCenter = rect.left + card.offsetLeft + card.offsetWidth / 2 - lane.scrollLeft;
      const value = curveAt(cardCenter - centerX, rect.width / 2);
      card.style.transform = `translateY(${value.y}px) rotate(${value.rotation}deg) scale(${value.scale})`;
      card.style.opacity = String(value.opacity);
    });
  };

  const drawConnectors = () => {
    const svg = svgRef.current;
    const container = scrollRef.current;
    if (!svg || !container) return;
    const containerRect = container.getBoundingClientRect();
    const height = container.scrollHeight;
    svg.setAttribute("width", container.clientWidth);
    svg.setAttribute("height", height);
    svg.style.height = `${height}px`;

    let markup = "";
    for (let tier = 0; tier < model.path.length - 1; tier += 1) {
      const laneA = laneRefs.current[tier];
      const laneB = laneRefs.current[tier + 1];
      if (!laneA || !laneB) continue;
      const cardA = laneA.querySelector(`[data-card-id="${model.path[tier].id}"]`);
      const cardB = laneB.querySelector(`[data-card-id="${model.path[tier + 1].id}"]`);
      if (!cardA || !cardB) continue;
      const a = cardA.getBoundingClientRect();
      const b = cardB.getBoundingClientRect();
      const x1 = a.left + a.width / 2 - containerRect.left;
      const y1 = a.bottom - containerRect.top + container.scrollTop;
      const x2 = b.left + b.width / 2 - containerRect.left;
      const y2 = b.top - containerRect.top + container.scrollTop;
      const dy = y2 - y1;
      markup += `<path d="M ${x1} ${y1} C ${x1} ${y1 + dy * 0.55}, ${x2} ${y2 - dy * 0.55}, ${x2} ${y2}" stroke="rgba(22,101,52,0.38)" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
    }
    svg.innerHTML = markup;
  };

  const selectAt = (tierIndex, member) => {
    setModel((prev) => {
      if (prev.path[tierIndex]?.id === member.id) return prev;
      const lists = prev.lists.slice(0, tierIndex + 1);
      const path = prev.path.slice(0, tierIndex + 1);
      path[tierIndex] = member;
      for (let depth = tierIndex + 1; depth < MAX_TIERS; depth += 1) {
        const kids = childrenMap.get(path[depth - 1].id) || [];
        if (!kids.length) break;
        lists[depth] = kids;
        path[depth] = kids[0];
      }
      return { lists, path };
    });
  };

  const centerCard = (lane, card, animate) => {
    if (!lane || !card) return;
    const target = card.offsetLeft + card.offsetWidth / 2 - lane.clientWidth / 2;
    if (animate) lane.scrollTo({ left: target, behavior: "smooth" });
    else lane.scrollLeft = target;
  };

  const nearestCard = (lane) => {
    const center = lane.scrollLeft + lane.clientWidth / 2;
    return [...lane.querySelectorAll("[data-card-id]")].reduce((best, card) => {
      if (!best) return card;
      const cardDistance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      const bestDistance = Math.abs(best.offsetLeft + best.offsetWidth / 2 - center);
      return cardDistance < bestDistance ? card : best;
    }, null);
  };

  const commitNearest = (tierIndex) => {
    const lane = laneRefs.current[tierIndex];
    if (!lane) return;
    const card = nearestCard(lane);
    if (!card) return;
    const member = model.lists[tierIndex]?.find((m) => m.id === card.dataset.cardId);
    if (member) selectAt(tierIndex, member);
  };

  const handleScroll = (tierIndex) => {
    const lane = laneRefs.current[tierIndex];
    updateCurve(lane);
    drawConnectors();
    clearTimeout(settleTimers.current[tierIndex]);
    if (!drag.current.active) {
      settleTimers.current[tierIndex] = setTimeout(() => commitNearest(tierIndex), SETTLE_MS);
    }
  };

  useLayoutEffect(() => {
    model.lists.forEach((_, tierIndex) => {
      const lane = laneRefs.current[tierIndex];
      const card = lane?.querySelector(`[data-card-id="${model.path[tierIndex]?.id}"]`);
      if (!lane || !card) return;
      const target = card.offsetLeft + card.offsetWidth / 2 - lane.clientWidth / 2;
      if (Math.abs(lane.scrollLeft - target) > 2) lane.scrollLeft = target;
      updateCurve(lane);
    });
    drawConnectors();
  }, [model]);

  useEffect(() => {
    const onResize = () => {
      laneRefs.current.forEach((lane) => updateCurve(lane));
      drawConnectors();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [model]);

  useEffect(() => () => settleTimers.current.forEach((t) => clearTimeout(t)), []);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const lane = event.currentTarget;
    drag.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startLeft: lane.scrollLeft,
      mode: null
    };
    lane.classList.add("dragging");
  };

  const handlePointerMove = (event) => {
    if (!drag.current.active) return;
    const lane = event.currentTarget;
    const dx = event.clientX - drag.current.startX;
    if (Math.abs(dx) > 6) drag.current.moved = true;
    if (event.pointerType === "mouse") lane.scrollLeft = drag.current.startLeft - dx;
  };

  const handlePointerUp = () => {
    drag.current.active = false;
    laneRefs.current.forEach((lane) => lane?.classList.remove("dragging"));
  };

  const handleCardClick = (tierIndex, member, isFocused) => {
    if (drag.current.moved) return;
    if (isFocused) {
      if (onMemberClick) onMemberClick(member);
      return;
    }
    selectAt(tierIndex, member);
    centerCard(laneRefs.current[tierIndex], laneRefs.current[tierIndex]?.querySelector(`[data-card-id="${member.id}"]`), true);
  };

  if (!root) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-16 text-center">
        <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">No linked generations yet</p>
        <p className="text-gray-400 text-sm mt-2">
          Link parents to the founder to build the tree automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <style>{STYLES}</style>

      <div className="px-4 pt-4 text-center">
        <span className="inline-block text-xs text-green-800 bg-green-50 border border-green-200 rounded-full px-3 py-1.5">
          Swipe or drag to change focus · Tap a person to follow their line · Tap again for their profile
        </span>
      </div>

      <div
        ref={scrollRef}
        className="ctt-scroll"
        style={{ maxHeight: "78vh" }}
      >
        <svg ref={svgRef} className="absolute left-0 top-0 pointer-events-none" style={{ zIndex: 1 }} aria-hidden="true" />

        <div className="relative" style={{ zIndex: 2 }}>
          {model.lists.map((list, tierIndex) => (
            <section key={`tier-${tierIndex}`} className="ctt-tier">
              <svg className="ctt-band" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
                <path d="M -50 40 Q 500 196 1050 40 L 1050 88 Q 500 244 -50 88 Z" fill="rgba(22,101,52,0.06)" />
                <path d="M -50 62 Q 500 218 1050 62" stroke="rgba(22,101,52,0.25)" strokeWidth="1.5" strokeDasharray="7 9" fill="none" />
              </svg>

              <div
                ref={(el) => { laneRefs.current[tierIndex] = el; }}
                className="ctt-lane"
                onScroll={() => handleScroll(tierIndex)}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
              >
                {list.map((member) => {
                  const isFocused = model.path[tierIndex]?.id === member.id;
                  const spouseNames = (member.spouse_ids || [])
                    .map((id) => members.find((m) => m.id === id))
                    .filter(Boolean)
                    .map((s) => s.preferred_name || s.full_name.split(" ")[0]);

                  return (
                    <div
                      key={member.id}
                      data-card-id={member.id}
                      className={`ctt-card${isFocused ? " focused" : ""}`}
                      onClick={() => handleCardClick(tierIndex, member, isFocused)}
                    >
                      {member.profile_photo ? (
                        <img
                          src={member.profile_photo}
                          alt={member.full_name}
                          className="w-12 h-12 rounded-full object-cover mx-auto mb-2 ring-2 ring-white shadow"
                          draggable={false}
                        />
                      ) : (
                        <div
                          className={`w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center ring-2 ring-white shadow ${
                            member.married_into_family
                              ? "bg-gradient-to-br from-pink-400 to-pink-600"
                              : "bg-gradient-to-br from-green-600 to-emerald-700"
                          }`}
                        >
                          <User className="w-6 h-6 text-white" />
                        </div>
                      )}

                      <p className="text-xs font-bold text-gray-900 leading-tight line-clamp-2">
                        {member.preferred_name || member.full_name}
                      </p>
                      {member.occupation && (
                        <p className="text-[10px] text-gray-500 mt-1 truncate">{member.occupation}</p>
                      )}
                      <div className="flex items-center justify-center gap-1 mt-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            member.is_living ? "bg-green-500" : "bg-gray-400"
                          }`}
                        />
                        <span className="text-[10px] text-gray-400">
                          {member.birth_date ? new Date(member.birth_date).getFullYear() : "—"}
                        </span>
                      </div>
                      {spouseNames.length > 0 && (
                        <p className="text-[10px] text-pink-600 mt-1 flex items-center justify-center gap-1 truncate">
                          <Heart className="w-2.5 h-2.5 flex-shrink-0" fill="currentColor" />
                          <span className="truncate">{spouseNames.join(", ")}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}