// js/game/pathing.js
// Waypoint pathing behind a small `getRoute(world, enemy)` interface so maze flow-fields can plug in later.

export function sampleSegmentTiles(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 4));
  const tiles = [];
  const seen = new Set();

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const tile = [Math.round(a[0] + dx * t), Math.round(a[1] + dy * t)];
    const key = `${tile[0]},${tile[1]}`;
    if (!seen.has(key)) {
      seen.add(key);
      tiles.push(tile);
    }
  }

  return tiles;
}

export function buildRoutes(sector) {
  const routes = new Map();
  const pathTiles = new Set();

  for (const p of sector.paths) {
    const segments = [];
    let totalLength = 0;

    for (let i = 0; i < p.waypoints.length - 1; i++) {
      const a = p.waypoints[i];
      const b = p.waypoints[i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      segments.push({
        ax: a[0] + 0.5,
        ay: a[1] + 0.5,
        bx: b[0] + 0.5,
        by: b[1] + 0.5,
        len,
        angle: Math.atan2(dy, dx),
        startDist: totalLength,
      });
      totalLength += len;

      // Mark ground path tiles unbuildable via canonical stepped sampling.
      if (!p.airOnly) {
        for (const [tx, ty] of sampleSegmentTiles(a, b)) pathTiles.add(`${tx},${ty}`);
      }
    }

    routes.set(p.id, {
      id: p.id,
      from: p.from,
      to: p.to,
      airOnly: Boolean(p.airOnly),
      waypoints: p.waypoints,
      segments,
      totalLength: Math.max(0.001, totalLength),
    });
  }

  // Also mark spawn & outpost tiles as unbuildable
  for (const sp of sector.spawns) {
    pathTiles.add(`${sp.pos[0]},${sp.pos[1]}`);
  }
  for (const op of sector.outposts) {
    pathTiles.add(`${op.pos[0]},${op.pos[1]}`);
  }

  return { routes, pathTiles };
}

/**
 * Primary interface for enemy navigation (Section 4.3 & 16.1).
 * In v1 returns the authored polyline route; in future maze mode returns a flow-field route adapter.
 */
export function getRoute(world, enemy) {
  const route = world.routes.get(enemy.routeId) || world.routes.values().next().value;
  if (!enemy.state?.retreating) return route;
  if (!enemy.state.reverseRoute) {
    const reversedWaypoints = [...route.waypoints].reverse();
    let totalLength = 0;
    const segments = [];
    for (let i = 0; i < reversedWaypoints.length - 1; i++) {
      const a = reversedWaypoints[i];
      const b = reversedWaypoints[i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      segments.push({ ax: a[0] + 0.5, ay: a[1] + 0.5, bx: b[0] + 0.5, by: b[1] + 0.5, len, angle: Math.atan2(dy, dx), startDist: totalLength });
      totalLength += len;
    }
    enemy.state.reverseRoute = { id: route.id, from: route.to, to: route.from, waypoints: reversedWaypoints, segments, totalLength: Math.max(0.001, totalLength), airOnly: route.airOnly };
  }
  return enemy.state.reverseRoute;
}

export function sampleRoute(route, distance) {
  if (distance >= route.totalLength) {
    const last = route.segments[route.segments.length - 1];
    return {
      x: last.bx,
      y: last.by,
      angle: last.angle,
      progress: 1,
      finished: true,
    };
  }
  const d = Math.max(0, distance);
  for (let i = 0; i < route.segments.length; i++) {
    const seg = route.segments[i];
    if (d <= seg.startDist + seg.len || i === route.segments.length - 1) {
      const local = seg.len > 0 ? Math.min(1, (d - seg.startDist) / seg.len) : 1;
      return {
        x: seg.ax + (seg.bx - seg.ax) * local,
        y: seg.ay + (seg.by - seg.ay) * local,
        angle: seg.angle,
        progress: d / route.totalLength,
        finished: false,
      };
    }
  }
  return { x: 0, y: 0, angle: 0, progress: 0, finished: false };
}
