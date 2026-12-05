import type { Level, LevelNode, Route } from './types';

const node = (
  id: string,
  kind: LevelNode['kind'],
  x: number,
  y: number,
  color?: LevelNode['color'],
  label?: string,
): LevelNode => ({ id, kind, x, y, color, label });

const core = (id: string, x: number, y: number, color: LevelNode['color']) =>
  node(id, 'core', x, y, color, 'CORE');
const relay = (id: string, x: number, y: number) =>
  node(id, 'relay', x, y, undefined, id.toUpperCase());
const junction = (id: string, x: number, y: number) =>
  node(id, 'junction', x, y, undefined, 'SPLIT');
const beacon = (id: string, x: number, y: number, color: LevelNode['color']) =>
  node(id, 'beacon', x, y, color, 'BEACON');

const r = (a: string, b: string): Route => [a, b];

export const levels: Level[] = [
  {
    id: 1,
    name: 'First light',
    eyebrow: 'A small beginning',
    description: 'Carry light from the core to the beacon. The relay between them needs power too.',
    hint: 'Start at the glowing core. Connect it to R1, then connect R1 to the beacon.',
    nodes: [core('c', 80, 250, 'mint'), relay('r1', 350, 250), beacon('b', 620, 250, 'mint')],
    routes: [r('c', 'r1'), r('r1', 'b')],
    solution: [r('c', 'r1'), r('r1', 'b')],
  },
  {
    id: 2,
    name: 'Two of us',
    eyebrow: 'Keep colors apart',
    description: 'Two currents share the board. Build a mint path and a gold path without letting them touch.',
    hint: 'Mint travels across the upper relays. Gold begins along the lower edge of the board.',
    nodes: [
      core('mc', 60, 100, 'mint'), relay('m1', 250, 65), relay('m2', 435, 165), beacon('mb', 650, 100, 'mint'),
      core('gc', 60, 390, 'gold'), relay('g1', 255, 405), relay('g2', 440, 305), beacon('gb', 650, 375, 'gold'),
    ],
    routes: [
      r('mc', 'm1'), r('m1', 'm2'), r('m2', 'mb'),
      r('gc', 'g1'), r('g1', 'g2'), r('g2', 'gb'),
      r('m1', 'g2'), r('g1', 'm2'), r('mc', 'g1'), r('m2', 'g2'),
    ],
    solution: [r('mc', 'm1'), r('m1', 'm2'), r('m2', 'mb'), r('gc', 'g1'), r('g1', 'g2'), r('g2', 'gb')],
  },
  {
    id: 3,
    name: 'One becomes two',
    eyebrow: 'Meet the splitter',
    description: 'A junction can carry three wires. Share one mint core between both matching beacons.',
    hint: 'Power R1 first, then feed the central splitter. One branch goes up; the other goes down.',
    nodes: [
      core('c', 55, 250, 'mint'), relay('r1', 220, 250), junction('j', 385, 250),
      relay('r2', 485, 85), beacon('b1', 660, 70, 'mint'),
      relay('r3', 485, 415), beacon('b2', 660, 430, 'mint'),
    ],
    routes: [
      r('c', 'r1'), r('r1', 'j'), r('j', 'r2'), r('r2', 'b1'), r('j', 'r3'), r('r3', 'b2'),
      r('r1', 'r2'), r('r1', 'r3'), r('r2', 'r3'), r('j', 'b1'), r('j', 'b2'),
    ],
    solution: [r('c', 'r1'), r('r1', 'j'), r('j', 'r2'), r('r2', 'b1'), r('j', 'r3'), r('r3', 'b2')],
  },
  {
    id: 4,
    name: 'Crossed wires',
    eyebrow: 'Take the scenic route',
    description: 'The shortest line is not always the right one. Every diamond-shaped relay must join a circuit.',
    hint: 'The mint current bends upward before crossing the middle. Coral stays low at the edges.',
    nodes: [
      core('mc', 45, 105, 'mint'), relay('m1', 205, 55), relay('m2', 365, 170), relay('m3', 525, 85), beacon('mb', 690, 135, 'mint'),
      core('cc', 45, 395, 'coral'), relay('c1', 205, 435), relay('c2', 365, 320), relay('c3', 525, 405), beacon('cb', 690, 350, 'coral'),
    ],
    routes: [
      r('mc', 'm1'), r('m1', 'm2'), r('m2', 'm3'), r('m3', 'mb'),
      r('cc', 'c1'), r('c1', 'c2'), r('c2', 'c3'), r('c3', 'cb'),
      r('m1', 'c2'), r('c1', 'm2'), r('m2', 'c3'), r('c2', 'm3'), r('m1', 'm3'), r('c1', 'c3'),
    ],
    solution: [r('mc', 'm1'), r('m1', 'm2'), r('m2', 'm3'), r('m3', 'mb'), r('cc', 'c1'), r('c1', 'c2'), r('c2', 'c3'), r('c3', 'cb')],
  },
  {
    id: 5,
    name: 'Three body',
    eyebrow: 'A little more crowded',
    description: 'Three colors, three independent paths. Watch the crossing routes and plan before you connect.',
    hint: 'Sky owns the top relay, mint the middle, and coral the bottom. Their paths only look tangled.',
    nodes: [
      core('sc', 35, 75, 'sky'), relay('s1', 205, 45), relay('s2', 410, 125), beacon('sb', 665, 70, 'sky'),
      core('mc', 35, 255, 'mint'), relay('m1', 215, 225), relay('m2', 420, 310), beacon('mb', 665, 250, 'mint'),
      core('cc', 35, 450, 'coral'), relay('c1', 205, 485), relay('c2', 410, 420), beacon('cb', 665, 455, 'coral'),
    ],
    routes: [
      r('sc', 's1'), r('s1', 's2'), r('s2', 'sb'),
      r('mc', 'm1'), r('m1', 'm2'), r('m2', 'mb'),
      r('cc', 'c1'), r('c1', 'c2'), r('c2', 'cb'),
      r('s1', 'm2'), r('m1', 's2'), r('m1', 'c2'), r('c1', 'm2'), r('s2', 'm2'), r('m2', 'c2'),
    ],
    solution: [r('sc', 's1'), r('s1', 's2'), r('s2', 'sb'), r('mc', 'm1'), r('m1', 'm2'), r('m2', 'mb'), r('cc', 'c1'), r('c1', 'c2'), r('c2', 'cb')],
  },
  {
    id: 6,
    name: 'Fork in the road',
    eyebrow: 'Branch, then breathe',
    description: 'Sky needs to split while violet runs a longer relay race. Cores and beacons accept only one wire.',
    hint: 'Build the violet chain first. Then power the sky splitter and send one branch to each beacon.',
    nodes: [
      core('sc', 35, 85, 'sky'), relay('s1', 180, 75), junction('sj', 340, 100),
      relay('s2', 485, 25), beacon('sb1', 680, 30, 'sky'), relay('s3', 490, 195), beacon('sb2', 680, 205, 'sky'),
      core('vc', 35, 405, 'violet'), relay('v1', 180, 420), relay('v2', 325, 365), relay('v3', 465, 435), relay('v4', 580, 350), beacon('vb', 690, 405, 'violet'),
    ],
    routes: [
      r('sc', 's1'), r('s1', 'sj'), r('sj', 's2'), r('s2', 'sb1'), r('sj', 's3'), r('s3', 'sb2'),
      r('vc', 'v1'), r('v1', 'v2'), r('v2', 'v3'), r('v3', 'v4'), r('v4', 'vb'),
      r('s1', 's2'), r('s1', 's3'), r('s2', 's3'), r('v1', 'v3'), r('v2', 'v4'), r('v3', 'vb'), r('sj', 'v2'),
    ],
    solution: [r('vc', 'v1'), r('v1', 'v2'), r('v2', 'v3'), r('v3', 'v4'), r('v4', 'vb'), r('sc', 's1'), r('s1', 'sj'), r('sj', 's2'), r('s2', 'sb1'), r('sj', 's3'), r('s3', 'sb2')],
  },
  {
    id: 7,
    name: 'Night shift',
    eyebrow: 'Follow the quiet paths',
    description: 'Gold and coral travel alone. Violet must divide. Use the shape of each node to read its capacity.',
    hint: 'The violet splitter is the only junction on the board. It needs exactly three live wires.',
    nodes: [
      core('gc', 25, 65, 'gold'), relay('g1', 165, 45), relay('g2', 320, 120), relay('g3', 490, 55), beacon('gb', 690, 100, 'gold'),
      core('vc', 25, 275, 'violet'), relay('v1', 160, 255), junction('vj', 310, 265),
      relay('v2', 460, 185), beacon('vb1', 680, 175, 'violet'), relay('v3', 470, 365), beacon('vb2', 680, 355, 'violet'),
      core('cc', 25, 495, 'coral'), relay('c1', 190, 505), relay('c2', 390, 450), beacon('cb', 690, 485, 'coral'),
    ],
    routes: [
      r('gc', 'g1'), r('g1', 'g2'), r('g2', 'g3'), r('g3', 'gb'),
      r('vc', 'v1'), r('v1', 'vj'), r('vj', 'v2'), r('v2', 'vb1'), r('vj', 'v3'), r('v3', 'vb2'),
      r('cc', 'c1'), r('c1', 'c2'), r('c2', 'cb'),
      r('g1', 'v2'), r('g2', 'vj'), r('v1', 'v2'), r('v1', 'v3'), r('v2', 'v3'), r('v3', 'c2'), r('c1', 'v3'), r('g3', 'v2'),
    ],
    solution: [r('gc', 'g1'), r('g1', 'g2'), r('g2', 'g3'), r('g3', 'gb'), r('vc', 'v1'), r('v1', 'vj'), r('vj', 'v2'), r('v2', 'vb1'), r('vj', 'v3'), r('v3', 'vb2'), r('cc', 'c1'), r('c1', 'c2'), r('c2', 'cb')],
  },
  {
    id: 8,
    name: 'Lumen loop',
    eyebrow: 'The whole constellation',
    description: 'Four colors fill the night. Mint must split in two while sky, coral, and gold find their way home.',
    hint: 'Solve the three single-beacon paths from the bottom up. Finish with the mint splitter at the top.',
    nodes: [
      core('mc', 25, 60, 'mint'), relay('m1', 165, 45), junction('mj', 320, 80),
      relay('m2', 465, 20), beacon('mb1', 680, 30, 'mint'), relay('m3', 475, 160), beacon('mb2', 680, 155, 'mint'),
      core('sc', 25, 255, 'sky'), relay('s1', 195, 225), relay('s2', 385, 295), relay('s3', 525, 230), beacon('sb', 690, 265, 'sky'),
      core('cc', 25, 425, 'coral'), relay('c1', 180, 455), relay('c2', 360, 395), relay('c3', 520, 455), beacon('cb', 690, 415, 'coral'),
      core('gc', 25, 600, 'gold'), relay('g1', 195, 585), relay('g2', 375, 625), relay('g3', 525, 575), beacon('gb', 690, 610, 'gold'),
    ],
    routes: [
      r('mc', 'm1'), r('m1', 'mj'), r('mj', 'm2'), r('m2', 'mb1'), r('mj', 'm3'), r('m3', 'mb2'),
      r('sc', 's1'), r('s1', 's2'), r('s2', 's3'), r('s3', 'sb'),
      r('cc', 'c1'), r('c1', 'c2'), r('c2', 'c3'), r('c3', 'cb'),
      r('gc', 'g1'), r('g1', 'g2'), r('g2', 'g3'), r('g3', 'gb'),
      r('m1', 'm2'), r('m1', 'm3'), r('m2', 'm3'), r('mj', 's2'),
      r('s1', 's3'), r('s2', 'c2'), r('s3', 'c3'), r('c1', 'c3'), r('c2', 'g2'), r('c3', 'g3'), r('g1', 'g3'),
    ],
    solution: [r('gc', 'g1'), r('g1', 'g2'), r('g2', 'g3'), r('g3', 'gb'), r('cc', 'c1'), r('c1', 'c2'), r('c2', 'c3'), r('c3', 'cb'), r('sc', 's1'), r('s1', 's2'), r('s2', 's3'), r('s3', 'sb'), r('mc', 'm1'), r('m1', 'mj'), r('mj', 'm2'), r('m2', 'mb1'), r('mj', 'm3'), r('m3', 'mb2')],
  },
];

export const parFor = (level: Level) => level.solution.length;
