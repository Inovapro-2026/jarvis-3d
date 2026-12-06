import type { Vec2 } from '../types/office';

// Grid covers X: [-13, 13], Z: [-9, 9] at 0.5m resolution => 52 x 36 cells
const MIN_X = -13;
const MAX_X = 13;
const MIN_Z = -9;
const MAX_Z = 9;
const CELL = 0.5;
const COLS = Math.round((MAX_X - MIN_X) / CELL); // 52
const ROWS = Math.round((MAX_Z - MIN_Z) / CELL); // 36

const blockedGrid = new Uint8Array(COLS * ROWS);

function idx(col: number, row: number): number {
  return row * COLS + col;
}

function worldToGrid(x: number, z: number): { col: number; row: number } {
  const col = Math.max(0, Math.min(COLS - 1, Math.floor((x - MIN_X) / CELL)));
  const row = Math.max(0, Math.min(ROWS - 1, Math.floor((z - MIN_Z) / CELL)));
  return { col, row };
}

function gridToWorld(col: number, row: number): Vec2 {
  return {
    x: MIN_X + (col + 0.5) * CELL,
    z: MIN_Z + (row + 0.5) * CELL,
  };
}

function blockRect(x1: number, z1: number, x2: number, z2: number) {
  const c1 = Math.max(0, Math.floor((Math.min(x1, x2) - MIN_X) / CELL));
  const c2 = Math.min(COLS - 1, Math.floor((Math.max(x1, x2) - MIN_X) / CELL));
  const r1 = Math.max(0, Math.floor((Math.min(z1, z2) - MIN_Z) / CELL));
  const r2 = Math.min(ROWS - 1, Math.floor((Math.max(z1, z2) - MIN_Z) / CELL));
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      blockedGrid[idx(c, r)] = 1;
    }
  }
}

function clearRect(x1: number, z1: number, x2: number, z2: number) {
  const c1 = Math.max(0, Math.floor((Math.min(x1, x2) - MIN_X) / CELL));
  const c2 = Math.min(COLS - 1, Math.floor((Math.max(x1, x2) - MIN_X) / CELL));
  const r1 = Math.max(0, Math.floor((Math.min(z1, z2) - MIN_Z) / CELL));
  const r2 = Math.min(ROWS - 1, Math.floor((Math.max(z1, z2) - MIN_Z) / CELL));
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      blockedGrid[idx(c, r)] = 0;
    }
  }
}

function buildNavGrid() {
  blockedGrid.fill(0);

  // Outer perimeter buffer
  blockRect(-13.0, -9.0, 13.0, -8.5);
  blockRect(-13.0, -9.0, -12.5, 9.0);
  blockRect(12.5, -9.0, 13.0, 9.0);
  blockRect(-13.0, 8.5, 13.0, 9.0);

  // Open space 8 desks (each ~1.8m wide x 0.9m deep)
  const deskXs = [-10.2, -6.6, -3.0, 0.6];
  const deskZs = [1.4, 5.4];
  for (const dx of deskXs) {
    for (const dz of deskZs) {
      blockRect(dx - 0.95, dz - 0.45, dx + 0.95, dz + 0.45);
    }
  }

  // Supervisor Office walls & furniture
  blockRect(-12.6, -3.35, -6.3, -3.05); // Front glass wall
  clearRect(-8.8, -3.5, -7.2, -2.9); // Doorway opening
  blockRect(-6.55, -8.8, -6.25, -3.1); // Divider between Supervisor & Meeting
  blockRect(-11.4, -7.0, -9.2, -5.8); // Executive L-desk
  blockRect(-12.6, -6.4, -11.9, -4.4); // Bookshelf

  // Meeting Room walls & oval table
  blockRect(-6.3, -3.35, 1.5, -3.05); // Front glass wall
  clearRect(-3.3, -3.5, -1.5, -2.9); // Doorway opening
  blockRect(1.25, -8.8, 1.55, -3.1); // Divider between Meeting & Kitchen
  blockRect(-4.0, -6.7, -0.8, -5.1); // Oval table

  // Kitchen / Pantry counter & fridge
  blockRect(1.8, -8.6, 6.4, -7.5); // Counter
  blockRect(6.7, -8.6, 7.8, -7.4); // Fridge
  blockRect(8.2, -8.8, 8.5, -3.1); // Wall to Server Room

  // Server Room walls & racks
  blockRect(8.3, -3.55, 12.8, -3.25); // Front wall
  clearRect(9.7, -3.7, 11.3, -3.1); // Doorway
  blockRect(9.2, -8.2, 12.4, -6.9); // 3 Server racks

  // Chat Room glass enclosure (X: [3.2, 8.2], Z: [-3.2, 2.2])
  blockRect(3.05, -3.3, 3.35, 2.3); // Left glass wall
  clearRect(2.9, -1.3, 3.5, 0.5); // Doorway into Chat Room
  blockRect(3.1, -3.35, 8.3, -3.05); // Back glass wall
  blockRect(8.05, -3.3, 8.35, 2.3); // Right glass wall
  blockRect(3.1, 2.05, 8.3, 2.35); // Front curb
  blockRect(4.8, -0.9, 6.6, 0.3); // Coffee table inside chat room
  blockRect(4.2, -2.3, 7.2, -1.5); // Chat terminal sofa/console

  // Print Station & Context Trash
  blockRect(3.3, 3.7, 4.3, 4.7); // Printer cabinet
  blockRect(-5.4, -2.3, -4.6, -1.7); // Context trash bin

  // Lounge furniture
  blockRect(5.3, 4.1, 7.1, 5.1); // Foosball table
  blockRect(8.8, 6.1, 11.5, 7.6); // L-sofa
  blockRect(11.3, 2.6, 12.3, 3.5); // Arcade cabinet
}

buildNavGrid();

function findNearestWalkable(col: number, row: number): { col: number; row: number } {
  if (blockedGrid[idx(col, row)] === 0) return { col, row };
  for (let radius = 1; radius <= 8; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const nc = col + dc;
        const nr = row + dr;
        if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && blockedGrid[idx(nc, nr)] === 0) {
          return { col: nc, row: nr };
        }
      }
    }
  }
  return { col, row };
}

export function findPath(from: Vec2, to: Vec2): Vec2[] {
  const startRaw = worldToGrid(from.x, from.z);
  const goalRaw = worldToGrid(to.x, to.z);
  const start = findNearestWalkable(startRaw.col, startRaw.row);
  const goal = findNearestWalkable(goalRaw.col, goalRaw.row);

  if (start.col === goal.col && start.row === goal.row) {
    return [{ x: to.x, z: to.z }];
  }

  const total = COLS * ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const openSet: number[] = [];

  const startIdx = idx(start.col, start.row);
  const goalIdx = idx(goal.col, goal.row);

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goal.col - start.col, goal.row - start.row);
  openSet.push(startIdx);

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ];

  let iterations = 0;
  while (openSet.length > 0 && iterations < 2500) {
    iterations++;
    let bestPos = 0;
    for (let i = 1; i < openSet.length; i++) {
      if (fScore[openSet[i]] < fScore[openSet[bestPos]]) {
        bestPos = i;
      }
    }
    const current = openSet[bestPos];
    if (current === goalIdx) {
      const path: Vec2[] = [];
      let cur = current;
      while (cur !== -1 && cur !== startIdx) {
        const r = Math.floor(cur / COLS);
        const c = cur % COLS;
        path.push(gridToWorld(c, r));
        cur = cameFrom[cur];
      }
      path.reverse();
      // Replace final waypoint with exact target
      if (path.length > 0) {
        path[path.length - 1] = { x: to.x, z: to.z };
      } else {
        path.push({ x: to.x, z: to.z });
      }
      return simplifyPath(path);
    }

    openSet.splice(bestPos, 1);
    closed[current] = 1;

    const cc = current % COLS;
    const cr = Math.floor(current / COLS);

    for (const [dc, dr, cost] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nIdx = idx(nc, nr);
      if (closed[nIdx] || blockedGrid[nIdx] === 1) continue;

      // Prevent diagonal corner cutting
      if (dc !== 0 && dr !== 0) {
        if (blockedGrid[idx(cc + dc, cr)] === 1 || blockedGrid[idx(cc, cr + dr)] === 1) {
          continue;
        }
      }

      const tentativeG = gScore[current] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goal.col - nc, goal.row - nr);
        if (!openSet.includes(nIdx)) {
          openSet.push(nIdx);
        }
      }
    }
  }

  return [{ x: to.x, z: to.z }];
}

function simplifyPath(points: Vec2[]): Vec2[] {
  if (points.length <= 2) return points;
  const result: Vec2[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = result[result.length - 1];
    const curr = points[i];
    const next = points[i + 1];
    const dx1 = curr.x - prev.x;
    const dz1 = curr.z - prev.z;
    const dx2 = next.x - curr.x;
    const dz2 = next.z - curr.z;
    if (Math.abs(dx1 * dz2 - dz1 * dx2) > 0.01) {
      result.push(curr);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}
