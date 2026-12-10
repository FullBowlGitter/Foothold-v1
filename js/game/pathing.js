export function buildPathLookup(sector) {
  const map = new Map();
  for (const path of sector.paths) {
    const waypoints = path.waypoints;
    let totalLength = 0;
    const segments = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const [x1, y1] = waypoints[i];
      const [x2, y2] = waypoints[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      segments.push({ x1, y1, x2, y2, len, startDist: totalLength });
      totalLength += len;
    }
    map.set(path.id, { ...path, segments, totalLength });
  }
  return map;
}

export function samplePath(pathData, distance) {
  if (!pathData || pathData.segments.length === 0) {
    return { x: 0, y: 0, done: true, progress: 1 };
  }
  if (distance >= pathData.totalLength) {
    const last = pathData.waypoints[pathData.waypoints.length - 1];
    return { x: last[0], y: last[1], done: true, progress: 1 };
  }
  for (const seg of pathData.segments) {
    if (distance <= seg.startDist + seg.len) {
      const t = seg.len > 0 ? (distance - seg.startDist) / seg.len : 0;
      return {
        x: seg.x1 + (seg.x2 - seg.x1) * t,
        y: seg.y1 + (seg.y2 - seg.y1) * t,
        done: false,
        progress: distance / pathData.totalLength,
      };
    }
  }
  const last = pathData.waypoints[pathData.waypoints.length - 1];
  return { x: last[0], y: last[1], done: true, progress: 1 };
}

export function getBlockedPathTiles(sector) {
  const set = new Set();
  for (const path of sector.paths) {
    for (let i = 0; i < path.waypoints.length - 1; i++) {
      let [x1, y1] = path.waypoints[i];
      const [x2, y2] = path.waypoints[i + 1];
      const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
      for (let s = 0; s <= steps; s++) {
        const tx = Math.round(x1 + ((x2 - x1) * s) / Math.max(1, steps));
        const ty = Math.round(y1 + ((y2 - y1) * s) / Math.max(1, steps));
        set.add(`${tx},${ty}`);
      }
    }
  }
  for (const op of sector.outposts) set.add(`${op.pos[0]},${op.pos[1]}`);
  for (const sp of sector.spawns) set.add(`${sp.pos[0]},${sp.pos[1]}`);
  return set;
}