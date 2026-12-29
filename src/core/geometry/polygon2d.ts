import type { Point2D } from '@/types/project';

const EPS = 1e-9;

export interface PolygonBounds {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  width: number;
  depth: number;
}

/** Euclidean distance between two 2D points in mm. */
export function distanceBetween(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** Project point `p` onto segment `a -> b`, clamping `t` to `[0, 1]`. */
export function projectPointOnSegment(
  p: Point2D,
  a: Point2D,
  b: Point2D,
): { t: number; point: Point2D } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= EPS) {
    return { t: 0, point: { x: a.x, z: a.z } };
  }
  const rawT = ((p.x - a.x) * dx + (p.z - a.z) * dz) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  return {
    t,
    point: {
      x: a.x + t * dx,
      z: a.z + t * dz,
    },
  };
}

/** Shortest distance from point `p` to segment `a -> b`, along with parameter `t` and closest point. */
export function pointToSegmentDistance(
  p: Point2D,
  a: Point2D,
  b: Point2D,
): { distance: number; t: number; closest: Point2D } {
  const { t, point: closest } = projectPointOnSegment(p, a, b);
  return {
    distance: distanceBetween(p, closest),
    t,
    closest,
  };
}

/**
 * Signed area of a polygon in mm² using the Shoelace formula.
 * Positive when vertices wind counter-clockwise in standard (x, z) coordinates
 * (which appears clockwise on screen where +z points down).
 */
export function signedPolygonAreaMm2(points: Point2D[]): number {
  const n = points.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const curr = points[i];
    const next = points[(i + 1) % n];
    sum += curr.x * next.z - next.x * curr.z;
  }
  return sum * 0.5;
}

/** Absolute area of a polygon in mm². */
export function polygonAreaMm2(points: Point2D[]): number {
  return Math.abs(signedPolygonAreaMm2(points));
}

/**
 * Area-weighted centroid of a polygon in mm.
 * Falls back to vertex average when the polygon has zero/near-zero area.
 */
export function polygonCentroid(points: Point2D[]): Point2D {
  const n = points.length;
  if (n === 0) return { x: 0, z: 0 };
  if (n === 1) return { x: points[0].x, z: points[0].z };
  if (n === 2) {
    return {
      x: Math.round((points[0].x + points[1].x) * 0.5),
      z: Math.round((points[0].z + points[1].z) * 0.5),
    };
  }

  let twiceArea = 0;
  let cx = 0;
  let cz = 0;

  for (let i = 0; i < n; i++) {
    const curr = points[i];
    const next = points[(i + 1) % n];
    const cross = curr.x * next.z - next.x * curr.z;
    twiceArea += cross;
    cx += (curr.x + next.x) * cross;
    cz += (curr.z + next.z) * cross;
  }

  if (Math.abs(twiceArea) <= EPS) {
    let sx = 0;
    let sz = 0;
    for (const p of points) {
      sx += p.x;
      sz += p.z;
    }
    return {
      x: Math.round(sx / n),
      z: Math.round(sz / n),
    };
  }

  const factor = 1 / (3 * twiceArea);
  return {
    x: Math.round(cx * factor),
    z: Math.round(cz * factor),
  };
}

/** Ray-casting point-in-polygon test. */
export function pointInPolygon(p: Point2D, polygon: Point2D[]): boolean {
  const n = polygon.length;
  if (n < 3) return false;

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i].x;
    const zi = polygon[i].z;
    const xj = polygon[j].x;
    const zj = polygon[j].z;

    const crossesZ = zi > p.z !== zj > p.z;
    if (crossesZ) {
      const intersectX = ((xj - xi) * (p.z - zi)) / (zj - zi) + xi;
      if (p.x < intersectX) {
        inside = !inside;
      }
    }
  }
  return inside;
}

/** Axis-aligned bounding box for a polygon. */
export function polygonBounds(points: Point2D[]): PolygonBounds {
  if (points.length === 0) {
    return { minX: 0, minZ: 0, maxX: 0, maxZ: 0, width: 0, depth: 0 };
  }
  let minX = points[0].x;
  let maxX = points[0].x;
  let minZ = points[0].z;
  let maxZ = points[0].z;

  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  return {
    minX,
    minZ,
    maxX,
    maxZ,
    width: maxX - minX,
    depth: maxZ - minZ,
  };
}

/** Return a copy of `points` wound with non-negative signed area. */
export function ensureCCW(points: Point2D[]): Point2D[] {
  if (points.length < 3) return points.map((p) => ({ x: p.x, z: p.z }));
  if (signedPolygonAreaMm2(points) < 0) {
    return [...points].reverse().map((p) => ({ x: p.x, z: p.z }));
  }
  return points.map((p) => ({ x: p.x, z: p.z }));
}

function cross2D(ax: number, az: number, bx: number, bz: number): number {
  return ax * bz - az * bx;
}

function segmentsProperlyIntersectOrTouch(
  a1: Point2D,
  a2: Point2D,
  b1: Point2D,
  b2: Point2D,
): boolean {
  const d1x = a2.x - a1.x;
  const d1z = a2.z - a1.z;
  const d2x = b2.x - b1.x;
  const d2z = b2.z - b1.z;

  const denom = cross2D(d1x, d1z, d2x, d2z);
  if (Math.abs(denom) <= EPS) {
    return false;
  }

  const rx = b1.x - a1.x;
  const rz = b1.z - a1.z;
  const t = cross2D(rx, rz, d2x, d2z) / denom;
  const u = cross2D(rx, rz, d1x, d1z) / denom;

  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/** Returns true if two polygons overlap (intersecting edges or containment). */
export function polygonsOverlap(a: Point2D[], b: Point2D[]): boolean {
  if (a.length < 3 || b.length < 3) return false;

  const ba = polygonBounds(a);
  const bb = polygonBounds(b);
  if (ba.maxX < bb.minX || bb.maxX < ba.minX || ba.maxZ < bb.minZ || bb.maxZ < ba.minZ) {
    return false;
  }

  for (const p of a) {
    if (pointInPolygon(p, b)) return true;
  }
  for (const p of b) {
    if (pointInPolygon(p, a)) return true;
  }

  for (let i = 0; i < a.length; i++) {
    const a1 = a[i];
    const a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      const b1 = b[j];
      const b2 = b[(j + 1) % b.length];
      if (segmentsProperlyIntersectOrTouch(a1, a2, b1, b2)) {
        return true;
      }
    }
  }

  return false;
}

function lineIntersection(
  s: Point2D,
  e: Point2D,
  clipA: Point2D,
  clipB: Point2D,
): Point2D {
  const dsx = e.x - s.x;
  const dsz = e.z - s.z;
  const dcx = clipB.x - clipA.x;
  const dcz = clipB.z - clipA.z;
  const denom = cross2D(dsx, dsz, dcx, dcz);
  if (Math.abs(denom) <= EPS) {
    return { x: e.x, z: e.z };
  }
  const t = cross2D(clipA.x - s.x, clipA.z - s.z, dcx, dcz) / denom;
  return {
    x: s.x + t * dsx,
    z: s.z + t * dsz,
  };
}

function isInsideHalfPlane(p: Point2D, clipA: Point2D, clipB: Point2D): boolean {
  // For positive-area CCW polygon in (x, z), interior is on the left side of edge clipA -> clipB
  return cross2D(clipB.x - clipA.x, clipB.z - clipA.z, p.x - clipA.x, p.z - clipA.z) >= -EPS;
}

/** Sutherland-Hodgman clip of `subject` against a convex `clip` polygon (both positive-area CCW). */
function clipSubjectByConvexPolygon(subject: Point2D[], clip: Point2D[]): Point2D[] {
  let output = subject.map((p) => ({ x: p.x, z: p.z }));

  for (let i = 0; i < clip.length; i++) {
    if (output.length === 0) break;
    const clipA = clip[i];
    const clipB = clip[(i + 1) % clip.length];
    const input = output;
    output = [];

    let s = input[input.length - 1];
    let sInside = isInsideHalfPlane(s, clipA, clipB);

    for (const e of input) {
      const eInside = isInsideHalfPlane(e, clipA, clipB);
      if (eInside) {
        if (!sInside) {
          output.push(lineIntersection(s, e, clipA, clipB));
        }
        output.push(e);
      } else if (sInside) {
        output.push(lineIntersection(s, e, clipA, clipB));
      }
      s = e;
      sInside = eInside;
    }
  }

  return output;
}

function isConvexCCW(points: Point2D[]): boolean {
  const n = points.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const c = points[(i + 2) % n];
    if (cross2D(b.x - a.x, b.z - a.z, c.x - b.x, c.z - b.z) < -EPS) {
      return false;
    }
  }
  return true;
}

/** Simple ear-clipping triangulation for CCW simple polygons (fallback for concave cutouts/rooms). */
function triangulateCCW(poly: Point2D[]): Point2D[][] {
  const verts = poly.map((p) => ({ x: p.x, z: p.z }));
  const triangles: Point2D[][] = [];
  let guard = verts.length * verts.length + 10;

  while (verts.length > 3 && guard-- > 0) {
    let earFound = false;
    const n = verts.length;

    for (let i = 0; i < n; i++) {
      const prev = verts[(i - 1 + n) % n];
      const curr = verts[i];
      const next = verts[(i + 1) % n];

      if (cross2D(curr.x - prev.x, curr.z - prev.z, next.x - curr.x, next.z - curr.z) <= EPS) {
        continue;
      }

      const tri = [prev, curr, next];
      let containsOther = false;
      for (let j = 0; j < n; j++) {
        if (j === i || j === (i - 1 + n) % n || j === (i + 1) % n) continue;
        if (pointInPolygon(verts[j], tri)) {
          containsOther = true;
          break;
        }
      }

      if (!containsOther) {
        triangles.push(tri);
        verts.splice(i, 1);
        earFound = true;
        break;
      }
    }

    if (!earFound) break;
  }

  if (verts.length === 3) {
    triangles.push([verts[0], verts[1], verts[2]]);
  }

  return triangles;
}

/**
 * Compute exact intersection area in mm² between a room polygon and a cutout polygon.
 * Uses Sutherland-Hodgman clipping directly for convex polygons and ear-clipping
 * triangle decomposition when a cutout polygon is concave.
 */
export function clipPolygonBoundsOverlapAreaMm2(
  roomPoly: Point2D[],
  cutoutPoly: Point2D[],
): number {
  if (roomPoly.length < 3 || cutoutPoly.length < 3) return 0;

  const ba = polygonBounds(roomPoly);
  const bb = polygonBounds(cutoutPoly);
  if (ba.maxX <= bb.minX || bb.maxX <= ba.minX || ba.maxZ <= bb.minZ || bb.maxZ <= ba.minZ) {
    return 0;
  }

  const ccwRoom = ensureCCW(roomPoly);
  const ccwCutout = ensureCCW(cutoutPoly);

  if (isConvexCCW(ccwCutout)) {
    const clipped = clipSubjectByConvexPolygon(ccwRoom, ccwCutout);
    return Math.round(polygonAreaMm2(clipped));
  }

  // Fallback for concave cutout polygons: decompose cutout into convex triangles
  // and clip each convex triangle against the room polygon (or room triangles if concave).
  const cutoutTris = triangulateCCW(ccwCutout);
  const roomParts = isConvexCCW(ccwRoom) ? [ccwRoom] : triangulateCCW(ccwRoom);

  let totalArea = 0;
  for (const cTri of cutoutTris) {
    for (const rPart of roomParts) {
      const clipped = clipSubjectByConvexPolygon(rPart, cTri);
      totalArea += polygonAreaMm2(clipped);
    }
  }

  return Math.round(totalArea);
}
