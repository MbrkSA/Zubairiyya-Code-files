import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const PAGE_SIZE = 200;
const MAX_DEPTH = 40;

function cardOf(m) {
  return {
    id: m.id,
    full_name: m.full_name,
    preferred_name: m.preferred_name,
    maiden_name: m.maiden_name,
    gender: m.gender,
    profile_photo: m.profile_photo,
    birth_date: m.birth_date,
    death_date: m.death_date,
    is_living: m.is_living,
    occupation: m.occupation,
    location: m.location,
    email: m.email,
    phone: m.phone,
    branch_name: m.branch_name,
    married_into_family: m.married_into_family,
    is_blood_relative: m.is_blood_relative,
    father_id: m.father_id,
    mother_id: m.mother_id,
    spouse_ids: m.spouse_ids || [],
    generation: typeof m.generation === 'number' ? m.generation : null
  };
}

async function loadAllMembers(base44) {
  const all = [];
  let cursor = null;
  for (let i = 0; i < 60; i++) {
    const page = await base44.entities.FamilyMember.filter(
      {},
      cursor ? { limit: PAGE_SIZE, cursor } : { limit: PAGE_SIZE }
    );
    const items = Array.isArray(page) ? page : (page && page.items) || [];
    all.push(...items);
    if (Array.isArray(page) || !page || !page.has_more || !page.next_cursor) break;
    cursor = page.next_cursor;
  }
  return all;
}

function buildIndex(members) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const childrenOf = new Map();
  for (const m of members) {
    for (const parentId of [m.father_id, m.mother_id]) {
      if (!parentId || !byId.has(parentId)) continue;
      if (!childrenOf.has(parentId)) childrenOf.set(parentId, []);
      const list = childrenOf.get(parentId);
      if (!list.includes(m.id)) list.push(m.id);
    }
  }
  return { byId, childrenOf };
}

function descendantsOf(rootId, childrenOf) {
  const found = [];
  const seen = new Set([rootId]);
  let frontier = [rootId];
  while (frontier.length) {
    const next = [];
    for (const id of frontier) {
      for (const childId of childrenOf.get(id) || []) {
        if (seen.has(childId)) continue;
        seen.add(childId);
        found.push(childId);
        next.push(childId);
      }
    }
    frontier = next;
  }
  return found;
}

function pickFounder(members, childrenOf) {
  const hasNoParents = (m) => !m.father_id && !m.mother_id;
  const roots = members.filter(hasNoParents);
  if (!roots.length) return null;
  const scored = roots.map((m) => ({
    member: m,
    score: descendantsOf(m.id, childrenOf).length,
    isGenOne: m.generation === 1 ? 1 : 0
  }));
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.isGenOne !== a.isGenOne) return b.isGenOne - a.isGenOne;
    if (a.member.gender !== b.member.gender) return a.member.gender === 'male' ? -1 : 1;
    return String(a.member.created_date || '').localeCompare(String(b.member.created_date || ''));
  });
  return scored[0].member;
}

function buildGenerations(rootId, childrenOf, byId) {
  const generations = [];
  const visited = new Set([rootId]);
  let frontier = [rootId];
  let depth = 1;

  while (frontier.length && depth <= MAX_DEPTH) {
    const members = frontier.map((id) => byId.get(id)).filter(Boolean);
    if (!members.length) break;
    generations.push({ depth, members });
    const next = [];
    for (const id of frontier) {
      for (const childId of childrenOf.get(id) || []) {
        if (visited.has(childId)) continue;
        visited.add(childId);
        next.push(childId);
      }
    }
    frontier = next;
    depth += 1;
  }

  return { generations, visited };
}

function ancestorsOf(memberId, byId) {
  const chain = [];
  const seen = new Set([memberId]);
  let current = byId.get(memberId);
  while (current) {
    const parentId = current.father_id || current.mother_id;
    if (!parentId || seen.has(parentId)) break;
    const parent = byId.get(parentId);
    if (!parent) break;
    seen.add(parentId);
    chain.unshift(cardOf(parent));
    current = parent;
  }
  return chain;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const rootId = typeof body?.rootId === 'string' && body.rootId.trim() ? body.rootId.trim() : null;

    const raw = await loadAllMembers(base44);
    if (!raw.length) {
      return Response.json({
        founder: null,
        root: null,
        generations: [],
        members: [],
        unlinked: [],
        ancestors: [],
        stats: { total: 0, living: 0, deceased: 0, male: 0, female: 0, withPhoto: 0, withoutPhoto: 0, bloodRelatives: 0, marriedIn: 0, generationCount: 0, linkedCount: 0, unlinkedCount: 0 }
      });
    }

    const { byId, childrenOf } = buildIndex(raw);

    let root = rootId ? byId.get(rootId) : null;
    if (rootId && !root) return Response.json({ error: 'Member not found' }, { status: 404 });
    if (!root) root = pickFounder(raw, childrenOf);

    const { generations, visited } = root
      ? buildGenerations(root.id, childrenOf, byId)
      : { generations: [], visited: new Set() };

    const spouseIds = new Set();
    for (const m of raw) {
      if (!visited.has(m.id)) continue;
      for (const sid of m.spouse_ids || []) spouseIds.add(sid);
    }

    const unlinked = raw.filter(
      (m) => !visited.has(m.id) && !m.father_id && !m.mother_id && !spouseIds.has(m.id)
    );

    const linkedCount = raw.filter((m) => m.father_id || m.mother_id).length;

    const stats = {
      total: raw.length,
      living: raw.filter((m) => m.is_living).length,
      deceased: raw.filter((m) => !m.is_living).length,
      male: raw.filter((m) => m.gender === 'male').length,
      female: raw.filter((m) => m.gender === 'female').length,
      withPhoto: raw.filter((m) => !!m.profile_photo).length,
      withoutPhoto: raw.filter((m) => !m.profile_photo).length,
      bloodRelatives: raw.filter((m) => !m.married_into_family).length,
      marriedIn: raw.filter((m) => m.married_into_family).length,
      generationCount: generations.length,
      linkedCount,
      unlinkedCount: raw.length - linkedCount
    };

    return Response.json({
      founder: root ? cardOf(root) : null,
      root: root ? cardOf(root) : null,
      generations: generations.map((g) => ({
        depth: g.depth,
        label: `Generation ${g.depth}`,
        members: g.members.map(cardOf)
      })),
      members: raw.map(cardOf),
      unlinked: unlinked.map(cardOf),
      ancestors: root ? ancestorsOf(root.id, byId) : [],
      stats
    });
  } catch (error) {
    if (error.status === 429) {
      const { headers } = error.originalError?.response ?? error.response ?? error;
      return Response.json(
        { error: error.message },
        { status: 429, headers: { 'Retry-After': headers?.get?.('retry-after') ?? '60' } }
      );
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}