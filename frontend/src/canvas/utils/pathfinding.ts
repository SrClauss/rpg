/**
 * Pathfinding Utilities for Tactical Halos & Movement (Milestone 3 / R3)
 * Location: src/canvas/utils/pathfinding.ts
 *
 * Implements:
 * 1. A* Detour Pathfinding (findShortestDetourPath) around solid obstacles with fractional coordinates.
 * 2. Corner cutting prevention avoiding grazing or cutting solid obstacle vertices.
 * 3. Continuous waypoint smoothing (string-pulling / raycast shortcutting).
 * 4. Line-of-sight verification (isLineOfSightClear).
 * 5. Dijkstra Halos calculation (findDijkstraHalos) with path reconstruction (reconstructPath).
 * 6. Euclidean movement cost calculation and difficult terrain doubling.
 * 7. Full backward compatibility for calculateTacticalHalos, computeMovementHalos,
 *    calculateSegmentMovementCost, and segmentIntersectsSolidObstacle.
 */

import {
  type SceneObstacle,
  GRID_COLS,
  GRID_ROWS,
} from '../../types';
import { isCellInsideObstacle } from '../../components/scenery/propsCatalog';

export type TacticalObstacle = SceneObstacle;

export interface HalosData {
  normalCells: Set<string>; // "gx,gy"
  dashCells: Set<string>;   // "gx,gy"
  distances: Map<string, number>;
}

export interface ExtendedHalosData extends HalosData {
  cameFrom: Map<string, string>; // "gx,gy" -> parent "gx,gy"
}

export interface DetourPathResult {
  pathFound: boolean;
  waypoints: [number, number][]; // in continuous feet coordinates (control points)
  curveWaypoints?: [number, number][]; // dense sampled points along the tension curve
  totalCostFt: number;
}

/**
 * Generates smooth Catmull-Rom spline points through the given waypoints.
 * Matches Konva's default tension curve interpolation (tension ~ 0.4 - 0.5).
 */
export function generateCatmullRomSpline(
  points: [number, number][],
  samplesPerSegment: number = 8,
  tension: number = 0.4
): [number, number][] {
  if (points.length < 3) {
    return points;
  }

  const result: [number, number][] = [];
  const n = points.length;

  for (let i = 0; i < n - 1; i++) {
    const p0 = i === 0 ? points[0] : points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i + 2 < n ? points[i + 2] : points[n - 1];

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;

      // Standard Cardinal/Catmull-Rom spline blending functions parameterized by tension
      const s_tension = (1 - tension) / 2;

      const h1 = 2 * t3 - 3 * t2 + 1;
      const h2 = -2 * t3 + 3 * t2;
      const h3 = t3 - 2 * t2 + t;
      const h4 = t3 - t2;

      const m1x = (p2[0] - p0[0]) * s_tension;
      const m1y = (p2[1] - p0[1]) * s_tension;
      const m2x = (p3[0] - p1[0]) * s_tension;
      const m2y = (p3[1] - p1[1]) * s_tension;

      const x = h1 * p1[0] + h2 * p2[0] + h3 * m1x + h4 * m2x;
      const y = h1 * p1[1] + h2 * p2[1] + h3 * m1y + h4 * m2y;

      result.push([x, y]);
    }
  }

  // Push the final destination point
  result.push(points[n - 1]);
  return result;
}

/**
 * Calculates total arc length of a dense point sequence, taking difficult terrain into account.
 */
export function calculateSplineArcLength(
  points: [number, number][],
  obstacles: SceneObstacle[] = []
): number {
  if (points.length < 2) return 0;
  let totalCost = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const seg = calculateSegmentMovementCost(x1, y1, x2, y2, obstacles);
    totalCost += seg.costFt;
  }
  return Math.round(totalCost * 10) / 10;
}

/**
 * Calculates Dijkstra/BFS reachable tactical cells (normal and dash speed).
 * Backward-compatible implementation preserving existing grid halo metrics.
 */
export function calculateTacticalHalos(
  originX: number,
  originY: number,
  normalSpeedFt: number,
  dashSpeedFt: number,
  obstacles: SceneObstacle[] = [],
  cols: number = GRID_COLS,
  rows: number = GRID_ROWS
): HalosData {
  const normalCells = new Set<string>();
  const dashCells = new Set<string>();
  const distances = new Map<string, number>();

  const startGx = Math.floor(originX / 5);
  const startGy = Math.floor(originY / 5);

  const startKey = `${startGx},${startGy}`;
  distances.set(startKey, 0);
  normalCells.add(startKey);
  dashCells.add(startKey);

  interface FrontierNode {
    gx: number;
    gy: number;
    cost: number;
  }
  const frontier: FrontierNode[] = [{ gx: startGx, gy: startGy, cost: 0 }];

  const obstacleMap = new Map<string, SceneObstacle>();
  const COLS = cols;
  const ROWS = rows;

  for (const obs of obstacles) {
    const originGx = Math.floor(obs.x / 5);
    const originGy = Math.floor(obs.y / 5);
    const span = Math.max(1, Math.round((obs.radius_ft || 5) / 5));
    for (let dx = 0; dx < span; dx++) {
      for (let dy = 0; dy < span; dy++) {
        const cellGx = originGx + dx;
        const cellGy = originGy + dy;
        if (cellGx >= 0 && cellGx < COLS && cellGy >= 0 && cellGy < ROWS) {
          const key = `${cellGx},${cellGy}`;
          const existing = obstacleMap.get(key);
          if (!existing || (!existing.blocks_movement && obs.blocks_movement)) {
            obstacleMap.set(key, obs);
          }
        }
      }
    }
  }

  const DIRS = [
    [-1, -1], [0, -1], [1, -1],
    [-1,  0],          [1,  0],
    [-1,  1], [0,  1], [1,  1],
  ];

  while (frontier.length > 0) {
    frontier.sort((a, b) => a.cost - b.cost);
    const current = frontier.shift()!;

    if (current.cost > (distances.get(`${current.gx},${current.gy}`) ?? Infinity)) {
      continue;
    }

    for (const [dx, dy] of DIRS) {
      const nx = current.gx + dx;
      const ny = current.gy + dy;

      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
        continue;
      }

      const neighborKey = `${nx},${ny}`;
      const obs = obstacleMap.get(neighborKey);

      if (obs && obs.blocks_movement) {
        continue;
      }

      const stepCost = obs && obs.obstacle_type === 'difficult_terrain' ? 10 : 5;
      const newCost = current.cost + stepCost;

      if (newCost > dashSpeedFt) {
        continue;
      }

      const prevCost = distances.get(neighborKey) ?? Infinity;
      if (newCost < prevCost) {
        distances.set(neighborKey, newCost);
        if (newCost <= normalSpeedFt) {
          normalCells.add(neighborKey);
        }
        if (newCost <= dashSpeedFt) {
          dashCells.add(neighborKey);
        }
        frontier.push({ gx: nx, gy: ny, cost: newCost });
      }
    }
  }

  return { normalCells, dashCells, distances };
}

/**
 * Calculates exact Euclidean distance and movement cost for a continuous movement segment.
 * Doubles cost in difficult terrain.
 */
export function calculateSegmentMovementCost(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  obstacles: SceneObstacle[] = []
): { distFt: number; costFt: number; hasDifficultTerrain: boolean; hasDifficult: boolean } {
  const rawDist = Math.hypot(toX - fromX, toY - fromY);
  if (rawDist === 0) {
    return { distFt: 0, costFt: 0, hasDifficultTerrain: false, hasDifficult: false };
  }

  const difficultObstacles = obstacles.filter(
    (obs) => obs.obstacle_type === 'difficult_terrain' && !obs.blocks_movement
  );

  if (difficultObstacles.length === 0) {
    const distFt = Math.round(rawDist * 10) / 10;
    return { distFt, costFt: distFt, hasDifficultTerrain: false, hasDifficult: false };
  }

  const numSamples = Math.max(10, Math.ceil(rawDist * 2));
  const stepDist = rawDist / numSamples;
  let difficultSamples = 0;

  for (let i = 0; i < numSamples; i++) {
    const t = (i + 0.5) / numSamples;
    const sx = fromX + t * (toX - fromX);
    const sy = fromY + t * (toY - fromY);
    const gx = sx / 5;
    const gy = sy / 5;

    const inDifficult = difficultObstacles.some((obs) => isCellInsideObstacle(gx, gy, obs));
    if (inDifficult) {
      difficultSamples++;
    }
  }

  const normalDist = (numSamples - difficultSamples) * stepDist;
  const difficultDist = difficultSamples * stepDist;
  const rawCost = normalDist + difficultDist * 2.0;

  const distFt = Math.round(rawDist * 10) / 10;
  const costFt = Math.round(rawCost * 10) / 10;
  const hasDiff = difficultSamples > 0;

  return {
    distFt,
    costFt,
    hasDifficultTerrain: hasDiff,
    hasDifficult: hasDiff,
  };
}

/**
 * Checks whether a line segment intersects any solid blocking obstacles (blocks_movement === true).
 */
export function segmentIntersectsSolidObstacle(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  obstacles: SceneObstacle[] = []
): boolean {
  const solidObstacles = obstacles.filter((obs) => Boolean(obs.blocks_movement));
  if (solidObstacles.length === 0) {
    return false;
  }

  const rawDist = Math.hypot(toX - fromX, toY - fromY);
  if (rawDist === 0) {
    const gx = Math.floor(fromX / 5);
    const gy = Math.floor(fromY / 5);
    return solidObstacles.some((obs) => isCellInsideObstacle(gx, gy, obs));
  }

  const numSamples = Math.max(25, Math.ceil(rawDist * 5));
  let prevGx = Math.floor(fromX / 5);
  let prevGy = Math.floor(fromY / 5);

  if (solidObstacles.some((obs) => isCellInsideObstacle(prevGx, prevGy, obs))) {
    return true;
  }

  for (let i = 1; i <= numSamples; i++) {
    const t = i / numSamples;
    const sx = fromX + t * (toX - fromX);
    const sy = fromY + t * (toY - fromY);
    const currGx = Math.floor(sx / 5);
    const currGy = Math.floor(sy / 5);

    if (currGx !== prevGx || currGy !== prevGy) {
      // Corner-cutting check: if moving diagonally between cells sharing only a corner vertex,
      // verify that neither orthogonal adjacent cell contains a solid obstacle.
      if (currGx !== prevGx && currGy !== prevGy) {
        if (
          solidObstacles.some(
            (obs) =>
              isCellInsideObstacle(currGx, prevGy, obs) ||
              isCellInsideObstacle(prevGx, currGy, obs)
          )
        ) {
          return true;
        }
      }

      if (solidObstacles.some((obs) => isCellInsideObstacle(currGx, currGy, obs))) {
        return true;
      }

      prevGx = currGx;
      prevGy = currGy;
    } else {
      if (solidObstacles.some((obs) => isCellInsideObstacle(currGx, currGy, obs))) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Checks whether continuous world feet coordinates (x, y) lie inside any solid obstacle.
 */
export function isPointInsideSolidObstacle(
  x: number,
  y: number,
  obstacles: TacticalObstacle[] = []
): boolean {
  const gx = Math.floor(x / 5);
  const gy = Math.floor(y / 5);
  return obstacles.some(
    (obs) => Boolean(obs.blocks_movement) && isCellInsideObstacle(gx, gy, obs)
  );
}

/**
 * Verifies whether a direct line of sight between two continuous points is completely unobstructed
 * by solid blocking obstacles (blocks_movement === true).
 * Aligns strictly with PROJECT.md:80.
 */
export function isLineOfSightClear(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  obstacles: TacticalObstacle[] = []
): boolean {
  return !segmentIntersectsSolidObstacle(fromX, fromY, toX, toY, obstacles);
}

/**
 * Reconstructs a grid coordinate path [gx, gy][] from a Dijkstra/A* cameFrom map.
 */
export function reconstructPath(
  cameFrom: Map<string, string>,
  targetKey: string
): [number, number][] {
  const path: [number, number][] = [];
  let curr: string | undefined = targetKey;
  while (curr !== undefined) {
    const [gxStr, gyStr] = curr.split(',');
    path.push([Number(gxStr), Number(gyStr)]);
    curr = cameFrom.get(curr);
  }
  return path.reverse();
}

/**
 * Dijkstra / BFS algorithm for computing reachable tactical cells and parent tracking.
 * Generalizes calculateTacticalHalos with configurable grid boundaries and cameFrom map.
 */
export function findDijkstraHalos(
  originX: number,
  originY: number,
  normalSpeedFt: number,
  dashSpeedFt: number,
  obstacles: TacticalObstacle[] = [],
  cols: number = GRID_COLS,
  rows: number = GRID_ROWS,
  options?: { avoidCornerCutting?: boolean }
): ExtendedHalosData {
  const normalCells = new Set<string>();
  const dashCells = new Set<string>();
  const distances = new Map<string, number>();
  const cameFrom = new Map<string, string>();

  const startGx = Math.floor(originX / 5);
  const startGy = Math.floor(originY / 5);

  const startKey = `${startGx},${startGy}`;
  distances.set(startKey, 0);
  normalCells.add(startKey);
  dashCells.add(startKey);

  interface FrontierNode {
    gx: number;
    gy: number;
    cost: number;
  }
  const frontier: FrontierNode[] = [{ gx: startGx, gy: startGy, cost: 0 }];

  const obstacleMap = new Map<string, TacticalObstacle>();
  const solidGrid: boolean[][] = Array.from({ length: cols }, () => Array(rows).fill(false));

  for (const obs of obstacles) {
    const originGx = Math.floor(obs.x / 5);
    const originGy = Math.floor(obs.y / 5);
    const span = Math.max(1, Math.round((obs.radius_ft || 5) / 5));
    for (let dx = 0; dx < span; dx++) {
      for (let dy = 0; dy < span; dy++) {
        const cellGx = originGx + dx;
        const cellGy = originGy + dy;
        if (cellGx >= 0 && cellGx < cols && cellGy >= 0 && cellGy < rows) {
          const key = `${cellGx},${cellGy}`;
          const existing = obstacleMap.get(key);
          if (!existing || (!existing.blocks_movement && obs.blocks_movement)) {
            obstacleMap.set(key, obs);
          }
          if (obs.blocks_movement) {
            solidGrid[cellGx][cellGy] = true;
          }
        }
      }
    }
  }

  const DIRS = [
    // Orthogonal
    [0, -1], [0, 1], [-1, 0], [1, 0],
    // Diagonal
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];

  while (frontier.length > 0) {
    frontier.sort((a, b) => a.cost - b.cost);
    const current = frontier.shift()!;
    const currentKey = `${current.gx},${current.gy}`;

    if (current.cost > (distances.get(currentKey) ?? Infinity)) {
      continue;
    }

    for (const [dx, dy] of DIRS) {
      const nx = current.gx + dx;
      const ny = current.gy + dy;

      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) {
        continue;
      }

      const neighborKey = `${nx},${ny}`;
      const obs = obstacleMap.get(neighborKey);

      if (obs && obs.blocks_movement) {
        continue;
      }

      const isDiagonal = dx !== 0 && dy !== 0;

      // Optional strict corner-cutting prevention for halos
      if (options?.avoidCornerCutting && isDiagonal) {
        if (solidGrid[current.gx + dx][current.gy] || solidGrid[current.gx][current.gy + dy]) {
          continue;
        }
      }

      const stepCost = obs && obs.obstacle_type === 'difficult_terrain' ? 10 : 5;
      const newCost = current.cost + stepCost;

      if (newCost > dashSpeedFt) {
        continue;
      }

      const prevCost = distances.get(neighborKey) ?? Infinity;
      if (newCost < prevCost) {
        distances.set(neighborKey, newCost);
        cameFrom.set(neighborKey, currentKey);

        if (newCost <= normalSpeedFt) {
          normalCells.add(neighborKey);
        }
        if (newCost <= dashSpeedFt) {
          dashCells.add(neighborKey);
        }
        frontier.push({ gx: nx, gy: ny, cost: newCost });
      }
    }
  }

  return { normalCells, dashCells, distances, cameFrom };
}

/**
 * Finds the shortest detour path between continuous points around solid obstacles.
 * Uses A* search on the tactical grid, strictly prevents corner cutting through solid edges,
 * and smooths the resulting route with raycast line-of-sight shortcutting.
 *
 * Aligns strictly with PROJECT.md:79 & ORIGINAL_REQUEST R3.
 */
export function findShortestDetourPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  obstacles: TacticalObstacle[] = [],
  cols: number = GRID_COLS,
  rows: number = GRID_ROWS
): DetourPathResult {
  // 1. Boundary and Solid Obstacle Guards
  const maxXFt = cols * 5;
  const maxYFt = rows * 5;

  if (fromX < 0 || fromX > maxXFt || fromY < 0 || fromY > maxYFt) {
    return { pathFound: false, waypoints: [], totalCostFt: Infinity };
  }
  if (toX < 0 || toX > maxXFt || toY < 0 || toY > maxYFt) {
    return { pathFound: false, waypoints: [], totalCostFt: Infinity };
  }
  if (isPointInsideSolidObstacle(fromX, fromY, obstacles)) {
    return { pathFound: false, waypoints: [], totalCostFt: Infinity };
  }
  if (isPointInsideSolidObstacle(toX, toY, obstacles)) {
    return { pathFound: false, waypoints: [], totalCostFt: Infinity };
  }

  // 2. Exact same location
  if (fromX === toX && fromY === toY) {
    return { pathFound: true, waypoints: [[fromX, fromY]], totalCostFt: 0 };
  }

  // 3. Fast Path: Unobstructed Direct Line-of-Sight
  if (isLineOfSightClear(fromX, fromY, toX, toY, obstacles)) {
    const direct = calculateSegmentMovementCost(fromX, fromY, toX, toY, obstacles);
    return {
      pathFound: true,
      waypoints: [[fromX, fromY], [toX, toY]],
      totalCostFt: direct.costFt,
    };
  }

  // 4. A* Search on Tactical Grid
  const startGx = Math.max(0, Math.min(cols - 1, Math.floor(fromX / 5)));
  const startGy = Math.max(0, Math.min(rows - 1, Math.floor(fromY / 5)));
  const targetGx = Math.max(0, Math.min(cols - 1, Math.floor(toX / 5)));
  const targetGy = Math.max(0, Math.min(rows - 1, Math.floor(toY / 5)));

  // Pre-index solid and difficult terrain grids
  const solidGrid: boolean[][] = Array.from({ length: cols }, () => Array(rows).fill(false));
  const difficultGrid: boolean[][] = Array.from({ length: cols }, () => Array(rows).fill(false));

  for (const obs of obstacles) {
    const originGx = Math.floor(obs.x / 5);
    const originGy = Math.floor(obs.y / 5);
    const span = Math.max(1, Math.round((obs.radius_ft || 5) / 5));
    for (let dx = 0; dx < span; dx++) {
      for (let dy = 0; dy < span; dy++) {
        const gx = originGx + dx;
        const gy = originGy + dy;
        if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
          if (obs.blocks_movement) {
            solidGrid[gx][gy] = true;
          } else if (obs.obstacle_type === 'difficult_terrain') {
            difficultGrid[gx][gy] = true;
          }
        }
      }
    }
  }

  // If target cell itself is solid, no path possible
  if (solidGrid[targetGx][targetGy]) {
    return { pathFound: false, waypoints: [], totalCostFt: Infinity };
  }

  interface AStarNode {
    gx: number;
    gy: number;
    gCost: number;
    hCost: number;
    fCost: number;
    parent?: AStarNode;
  }

  const openSet: AStarNode[] = [];
  const closedSet = new Set<string>();
  const gCosts = new Map<string, number>();

  const startKey = `${startGx},${startGy}`;
  const initialH = Math.hypot((targetGx - startGx) * 5, (targetGy - startGy) * 5);
  const startNode: AStarNode = {
    gx: startGx,
    gy: startGy,
    gCost: 0,
    hCost: initialH,
    fCost: initialH,
  };

  openSet.push(startNode);
  gCosts.set(startKey, 0);

  const DIRS = [
    // Orthogonal
    [0, -1], [0, 1], [-1, 0], [1, 0],
    // Diagonal
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];

  let endNode: AStarNode | null = null;

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.fCost - b.fCost);
    const current = openSet.shift()!;
    const currentKey = `${current.gx},${current.gy}`;

    if (current.gx === targetGx && current.gy === targetGy) {
      endNode = current;
      break;
    }

    closedSet.add(currentKey);

    for (const [dx, dy] of DIRS) {
      const nx = current.gx + dx;
      const ny = current.gy + dy;

      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (solidGrid[nx][ny]) continue;

      const neighborKey = `${nx},${ny}`;
      if (closedSet.has(neighborKey)) continue;

      const isDiagonal = dx !== 0 && dy !== 0;

      // Strict Corner-Cutting Prevention:
      // Moving diagonally between two cells is only allowed if NEITHER adjacent
      // orthogonal cell is a solid blocking obstacle.
      if (isDiagonal) {
        if (solidGrid[current.gx + dx][current.gy] || solidGrid[current.gx][current.gy + dy]) {
          continue;
        }
      }

      const mult = difficultGrid[nx][ny] ? 2.0 : 1.0;
      const stepDist = isDiagonal ? 5 * Math.SQRT2 : 5;
      const moveCost = stepDist * mult;
      const tentativeGCost = current.gCost + moveCost;

      const prevGCost = gCosts.get(neighborKey) ?? Infinity;
      if (tentativeGCost < prevGCost) {
        gCosts.set(neighborKey, tentativeGCost);
        const hCost = Math.hypot((targetGx - nx) * 5, (targetGy - ny) * 5);
        const neighborNode: AStarNode = {
          gx: nx,
          gy: ny,
          gCost: tentativeGCost,
          hCost,
          fCost: tentativeGCost + hCost,
          parent: current,
        };

        const existingIdx = openSet.findIndex((n) => n.gx === nx && n.gy === ny);
        if (existingIdx !== -1) {
          openSet[existingIdx] = neighborNode;
        } else {
          openSet.push(neighborNode);
        }
      }
    }
  }

  if (!endNode) {
    return { pathFound: false, waypoints: [], totalCostFt: Infinity };
  }

  // 5. Reconstruct Grid Path
  const gridCells: [number, number][] = [];
  let curr: AStarNode | undefined = endNode;
  while (curr) {
    gridCells.push([curr.gx, curr.gy]);
    curr = curr.parent;
  }
  gridCells.reverse();

  // 6. Convert to Initial Continuous Waypoints
  const rawWaypoints: [number, number][] = [[fromX, fromY]];
  for (let i = 1; i < gridCells.length - 1; i++) {
    const [gx, gy] = gridCells[i];
    rawWaypoints.push([gx * 5 + 2.5, gy * 5 + 2.5]);
  }
  rawWaypoints.push([toX, toY]);

  // 7. Continuous Waypoint Smoothing (Raycast String-Pulling)
  const smoothedWaypoints: [number, number][] = [rawWaypoints[0]];
  let currentIdx = 0;

  while (currentIdx < rawWaypoints.length - 1) {
    let foundShortcut = false;

    for (let testIdx = rawWaypoints.length - 1; testIdx > currentIdx; testIdx--) {
      const [p1x, p1y] = rawWaypoints[currentIdx];
      const [p2x, p2y] = rawWaypoints[testIdx];

      if (isLineOfSightClear(p1x, p1y, p2x, p2y, obstacles)) {
        smoothedWaypoints.push([p2x, p2y]);
        currentIdx = testIdx;
        foundShortcut = true;
        break;
      }
    }

    if (!foundShortcut) {
      currentIdx++;
      if (currentIdx < rawWaypoints.length) {
        smoothedWaypoints.push(rawWaypoints[currentIdx]);
      }
    }
  }

  // 8. Calculate Exact Movement Cost along Final Smoothed Waypoints (or Curvature Spline if >= 3 points)
  let totalCostFt = 0;
  let curveWaypoints: [number, number][] | undefined = undefined;

  if (smoothedWaypoints.length >= 3) {
    curveWaypoints = generateCatmullRomSpline(smoothedWaypoints, 8, 0.4);
    totalCostFt = calculateSplineArcLength(curveWaypoints, obstacles);
  } else {
    for (let i = 0; i < smoothedWaypoints.length - 1; i++) {
      const [x1, y1] = smoothedWaypoints[i];
      const [x2, y2] = smoothedWaypoints[i + 1];
      const seg = calculateSegmentMovementCost(x1, y1, x2, y2, obstacles);
      totalCostFt += seg.costFt;
    }
    totalCostFt = Math.round(totalCostFt * 10) / 10;
  }

  return {
    pathFound: true,
    waypoints: smoothedWaypoints,
    curveWaypoints,
    totalCostFt,
  };
}

/**
 * Computes movement halos (normal and dash reachable cells) via Dijkstra/BFS.
 * Interface strictly aligned with PROJECT.md:115.
 */
export function computeMovementHalos(
  originX: number,
  originY: number,
  normalSpeedFt: number,
  dashSpeedFt: number,
  obstacles: SceneObstacle[] = []
): HalosData {
  return calculateTacticalHalos(originX, originY, normalSpeedFt, dashSpeedFt, obstacles);
}

export {
  isCellInsideObstacle,
};
