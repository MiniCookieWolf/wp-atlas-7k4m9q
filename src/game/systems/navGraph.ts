import marisRails from './marisRails.json';
import renal from './renalRails.json';
// Clearance-verified invisible navigation node graphs for all interior zones and dynamic exterior flight.
import * as THREE from 'three';
import type { Vec3 } from '../../data/types';
import { LEFT_HEART, RIGHT_HEART } from './cardiacRoute';
import type { CollisionWorld } from './collision';
import type { FlightBounds } from './flight';
import type { RegionAnchor } from './regions';

export interface NavNode {
  id: string;
  pos: Vec3;
  /** Measured lumen clearance radius in zone units (optional metadata for adaptive sizing). */
  clearance?: number;
  /** Optional safe busScale cap at this node (prevents wedging in narrow ducts). */
  maxScale?: number;
  /** Portal IDs anchored near this node so multi-branch junctions route to the exact target exit. */
  portals?: string[];
}

export interface NavEdge {
  a: string;
  b: string;
  directed?: boolean;
  /** True when crossing an anatomical barrier / valve (villi wall, tympanic membrane, uterine wall, cardiac valve). */
  membrane?: boolean;
  clearance?: number;
}

export interface ZoneNavGraph {
  nodes: NavNode[];
  edges: NavEdge[];
}

export interface NavWaypoint {
  pos: THREE.Vector3;
  nodeId?: string;
  clearance?: number;
  maxScale?: number;
  membrane?: boolean;
}

function chainNodes(
  prefix: string,
  coords: ReadonlyArray<Vec3>,
  tags?: Record<number, Partial<Omit<NavNode, 'id' | 'pos'>>>,
): NavNode[] {
  return coords.map((pos, i) => ({
    id: `${prefix}${i}`,
    pos,
    ...tags?.[i],
  }));
}

function chainEdges(prefix: string, count: number, membraneAt?: ReadonlySet<number>): NavEdge[] {
  const edges: NavEdge[] = [];
  for (let i = 0; i + 1 < count; i++) {
    edges.push({
      a: `${prefix}${i}`,
      b: `${prefix}${i + 1}`,
      membrane: membraneAt?.has(i),
    });
  }
  return edges;
}

function earCanalGraph(side: 1 | -1, suffix: 'left' | 'right'): ZoneNavGraph {
  const nodes: NavNode[] = [
    { id: 'ext', pos: [side * 0.9, 4.0, 3.4], portals: [`canal_to_exterior_${suffix}`], maxScale: 0.35 },
    { id: 'c1', pos: [side * 0.9, 2.0, 3.4], maxScale: 0.25 },
    { id: 'c2', pos: [side * 0.85, 1.35, 3.37], maxScale: 0.18 },
    { id: 'c3', pos: [side * 0.64, 0.38, 3.1], maxScale: 0.14 },
    { id: 'c4', pos: [side * 0.32, 0.04, 2.45], maxScale: 0.08 },
    { id: 'c5', pos: [0, 0, 1.2], maxScale: 0.04 },
    {
      id: 'eardrum',
      pos: [0, -0.26, 0.22],
      clearance: 0.175,
      maxScale: 0.008,
      portals: [`phase_eardrum_${suffix}`],
    },
  ];
  const edges: NavEdge[] = [
    { a: 'ext', b: 'c1' },
    { a: 'c1', b: 'c2' },
    { a: 'c2', b: 'c3' },
    { a: 'c3', b: 'c4' },
    { a: 'c4', b: 'c5' },
    { a: 'c5', b: 'eardrum' },
  ];
  return { nodes, edges };
}

function middleEarGraph(side: 1 | -1, suffix: 'left' | 'right'): ZoneNavGraph {
  const nodes: NavNode[] = [
    {
      id: 'eardrum',
      pos: [0, -0.26, -0.22],
      clearance: 0.17,
      maxScale: 0.008,
      portals: [`return_eardrum_${suffix}`],
    },
    { id: 'spawn', pos: [0, -0.26, -0.55], maxScale: 0.08 },
    { id: 'cav', pos: [0, -0.25, -1.46], maxScale: 0.11 },
    { id: 't1', pos: [-side * 0.12, -0.12, -2.2], maxScale: 0.11 },
    { id: 't2', pos: [-side * 0.45, -0.48, -2.72], maxScale: 0.12 },
    { id: 't3', pos: [-side * 0.73, -0.79, -3.19], maxScale: 0.12 },
    { id: 't4', pos: [-side * 1.02, -1.06, -4.38], maxScale: 0.13 },
    {
      id: 'pharynx',
      pos: [-side * 1.2, -1.2, -5.5],
      maxScale: 0.13,
      portals: [`auditory_tube_to_pharynx_${suffix}`],
    },
  ];
  const edges: NavEdge[] = [
    { a: 'eardrum', b: 'spawn' },
    { a: 'spawn', b: 'cav' },
    { a: 'cav', b: 't1' },
    { a: 't1', b: 't2' },
    { a: 't2', b: 't3' },
    { a: 't3', b: 't4' },
    { a: 't4', b: 'pharynx' },
  ];
  return { nodes, edges };
}

function buildHeartGraph(): ZoneNavGraph {
  // Indices 3->4 (tricuspid/mitral) and 11->12 (pulmonary/aortic) cross valves; l0->l1 crosses venous return collar.
  const rightNodes = chainNodes('r', RIGHT_HEART, {
    0: { portals: ['heart_to_vena_cava'], maxScale: 0.16 },
    14: { portals: ['heart_to_pulmonary'], maxScale: 0.16 },
  });
  const rightEdges = chainEdges('r', RIGHT_HEART.length, new Set([3, 11]));

  const leftNodes = chainNodes('l', LEFT_HEART, {
    [LEFT_HEART.length - 1]: { portals: ['heart_to_aorta'], maxScale: 0.16 },
  });
  const leftEdges = chainEdges('l', LEFT_HEART.length, new Set([0, 3, 11]));

  return {
    nodes: [...rightNodes, ...leftNodes],
    edges: [...rightEdges, ...leftEdges],
  };
}

const SMALL_INTESTINE_COIL: ReadonlyArray<Vec3> = [
  [-1.8, 1.79, 0.41],
  [-1.3, 1.8, 0.4],
  [-0.4, 1.9, 0.3],
  [0.7, 1.75, 0.1],
  [1.3, 0.9, 0.0],
  [1.35, -0.2, 0.0],
  [1.0, -1.35, 0.05],
  [-0.1, -1.75, 0.2],
  [-1.2, -1.3, 0.2],
  [-1.6, -0.2, 0.3],
  [-1.2, 0.6, 1.6],
  [0.1, 0.9, 2.3],
  [1.5, 0.3, 2.1],
  [1.5, -0.9, 2.6],
  [0.2, -1.4, 3.3],
  [-1.3, -0.6, 3.6],
  [-1.2, 0.8, 4.5],
  [0.2, 1.0, 5.2],
  [1.4, 0.0, 5.0],
  [1.7, -1.3, 4.4],
  [1.7, -2.4, 4.2],
  [1.7, -2.9, 4.19],
];

// Sample the same path used for each tube's cross sections. Keep both ureters
// separate until their orifices reach the common bladder chamber.
function renalGraph(key: keyof typeof renal, start: string, end: string): ZoneNavGraph {
  const startIdx = key === 'nephron' ? 9 : 0;
  const endIdx = key === 'renal_vessels' ? -3 : undefined;
  const path = renal[key]
    .slice(startIdx, endIdx)
    .filter((_, i, arr) => i % 4 === 0 || i === arr.length - 1) as Vec3[];
  const defaultScale =
    key === 'nephron' ? 0.08 : key === 'renal_vessels' ? 0.12 : 0.24;
  const tags: Record<number, Partial<Omit<NavNode, 'id' | 'pos'>>> = {};
  for (let i = 0; i < path.length; i++) {
    tags[i] = {
      maxScale:
        key === 'renal_vessels' && i === path.length - 1
          ? 0.008
          : i === 0 && (key === 'urinary' || key === 'contralateral')
            ? 0.22
            : defaultScale,
      ...(i === 0 ? { portals: [start] } : {}),
      ...(i === path.length - 1 ? { portals: [end] } : {}),
    };
  }
  return {
    nodes: chainNodes(key, path, tags),
    edges: chainEdges(key, path.length),
  };
}
function urinaryGraph(): ZoneNavGraph {
  const l = renalGraph('urinary', 'urinary_to_nephron', 'leftJet');
  const r = renalGraph('contralateral', 'right_to_nephron', 'rightJet');
  const neck = chainNodes('neck', renal.outlet as Vec3[], {
    0: { maxScale: 0.24 },
    1: { maxScale: 0.24 },
    2: { maxScale: 0.24 },
    3: { maxScale: 0.24 },
    4: { maxScale: 0.24 },
    5: { maxScale: 0.24 },
    6: { maxScale: 0.24, portals: ['urinary_to_exterior'] },
  });
  return {
    nodes: [...l.nodes, ...r.nodes, ...neck],
    edges: [
      ...l.edges,
      ...r.edges,
      ...chainEdges('neck', neck.length),
      { a: l.nodes.at(-1)!.id, b: 'neck0' },
      { a: r.nodes.at(-1)!.id, b: 'neck0' },
    ],
  };
}
export const ZONE_NAV_GRAPHS: Record<string, ZoneNavGraph> = {
  mouth: {
    nodes: [
      { id: 'exterior', pos: [0, 0.1, 2.5], portals: ['mouth_to_exterior'] },
      { id: 'spawn', pos: [0, 0.1, 1.8] },
      { id: 'back', pos: [0, 0.06, -1.6] },
      { id: 'pharynx', pos: [0, 0.05, -2.4], portals: ['mouth_to_pharynx'] },
    ],
    edges: [
      { a: 'exterior', b: 'spawn' },
      { a: 'spawn', b: 'back' },
      { a: 'back', b: 'pharynx' },
    ],
  },

  pharynx: {
    nodes: [
      { id: 'mouth', pos: [0, 1.35, 1.4], portals: ['pharynx_to_mouth'] },
      { id: 'oro_front', pos: [0, 1.23, 0.5] },
      { id: 'oro_hub', pos: [0, 0.9, -0.16] },
      { id: 'naso_mid', pos: [0, 1.65, -0.05] },
      { id: 'naso_top', pos: [0, 2.05, 0.2] },
      { id: 'nasal', pos: [0, 2.1, 0.6], portals: ['pharynx_to_nasal'] },
      { id: 'aud_l_pre', pos: [0.22, 2.05, -0.05], maxScale: 0.14 },
      {
        id: 'aud_l',
        pos: [0.42, 2.05, -0.05],
        clearance: 0.057,
        maxScale: 0.13,
        portals: ['pharynx_to_auditory_tube_left'],
      },
      { id: 'aud_r_pre', pos: [-0.22, 2.05, -0.05], maxScale: 0.14 },
      {
        id: 'aud_r',
        pos: [-0.42, 2.05, -0.05],
        clearance: 0.057,
        maxScale: 0.13,
        portals: ['pharynx_to_auditory_tube_right'],
      },
      { id: 'mid_post', pos: [0, 0.04, -0.32] },
      { id: 'esoph_mid', pos: [0, -1.12, -0.39] },
      { id: 'esophagus', pos: [0, -1.9, -0.45], portals: ['pharynx_to_esophagus'] },
      { id: 'mid_air', pos: [-0.125, 0.015, -0.114] },
      { id: 'laryngo_air', pos: [0, -0.79, 0.075] },
      { id: 'glottis_pre', pos: [0, -1.29, 0.307], maxScale: 0.18 },
      { id: 'trachea', pos: [0, -1.7, 0.45], maxScale: 0.18, portals: ['pharynx_to_trachea'] },
    ],
    edges: [
      { a: 'mouth', b: 'oro_front' },
      { a: 'oro_front', b: 'oro_hub' },
      { a: 'oro_hub', b: 'naso_mid' },
      { a: 'naso_mid', b: 'naso_top' },
      { a: 'naso_top', b: 'nasal' },
      { a: 'naso_top', b: 'aud_l_pre' },
      { a: 'aud_l_pre', b: 'aud_l' },
      { a: 'naso_top', b: 'aud_r_pre' },
      { a: 'aud_r_pre', b: 'aud_r' },
      { a: 'oro_hub', b: 'mid_post' },
      { a: 'mid_post', b: 'esoph_mid' },
      { a: 'esoph_mid', b: 'esophagus' },
      { a: 'oro_hub', b: 'mid_air' },
      { a: 'mid_air', b: 'laryngo_air' },
      { a: 'laryngo_air', b: 'glottis_pre' },
      { a: 'glottis_pre', b: 'trachea' },
    ],
  },

  nasal_cavity: {
    nodes: [
      { id: 'ext_l', pos: [-0.42, 0.05, 2.2], portals: ['nasal_to_exterior_left'] },
      { id: 'l1', pos: [-0.42, 0.05, 1.5] },
      { id: 'l2', pos: [-0.4, 0.02, 0.6] },
      { id: 'l3', pos: [-0.4, -0.02, -0.5] },
      { id: 'l4', pos: [-0.36, -0.08, -1.35] },
      { id: 'ext_r', pos: [0.42, 0.05, 2.2], portals: ['nasal_to_exterior_right'] },
      { id: 'r1', pos: [0.42, 0.05, 1.5] },
      { id: 'r2', pos: [0.4, 0.02, 0.6] },
      { id: 'r3', pos: [0.4, -0.02, -0.5] },
      { id: 'r4', pos: [0.36, -0.08, -1.35] },
      { id: 'choana', pos: [0, -0.1, -1.85] },
      { id: 'pharynx', pos: [0, -0.1, -2.0], portals: ['nasal_to_pharynx'] },
      { id: 'brain', pos: [0.38, 0.35, -0.2], portals: ['nasal_to_brain'] },
    ],
    edges: [
      { a: 'ext_l', b: 'l1' },
      { a: 'l1', b: 'l2' },
      { a: 'l2', b: 'l3' },
      { a: 'l3', b: 'l4' },
      { a: 'l4', b: 'choana' },
      { a: 'ext_r', b: 'r1' },
      { a: 'r1', b: 'r2' },
      { a: 'r2', b: 'r3' },
      { a: 'r3', b: 'r4' },
      { a: 'r4', b: 'choana' },
      { a: 'choana', b: 'pharynx' },
      { a: 'r3', b: 'brain' },
    ],
  },

  esophagus: {
    nodes: chainNodes(
      'e',
      [
        [0.05, 3.05, -0.24],
        [-0.045, 2.0, 0.3],
        [-0.103, 1.0, 0.766],
        [-0.108, 0.0, 0.99],
        [-0.09, -1.5, 1.205],
        [-0.065, -3.0, 1.16],
        [-0.07, -4.0, 0.991],
        [-0.104, -5.0, 0.712],
        [-0.189, -6.0, 0.312],
        [-0.33, -7.0, -0.192],
        [-0.512, -8.0, -0.735],
        [-0.701, -8.5, -1.158],
        [-0.91, -9.19, -1.63],
      ],
      {
        0: { portals: ['esophagus_to_pharynx'] },
        12: { portals: ['esophagus_to_stomach'] },
      },
    ),
    edges: chainEdges('e', 13),
  },

  stomach: {
    nodes: chainNodes(
      's',
      [
        [-0.14, 1.91, 0.37],
        [-0.21, 1.68, 0.22],
        [-0.45, 1.57, -0.53],
        [-0.97, 1.36, -1.59],
        [-1.02, 0.18, -1.63],
        [-0.35, -0.58, -1.65],
        [0.38, -0.66, -1.53],
        [1.15, -0.74, -1.14],
      ],
      {
        0: { portals: ['stomach_to_esophagus'] },
        7: { portals: ['stomach_to_small_intestine'] },
      },
    ),
    edges: chainEdges('s', 8),
  },

  small_intestine: {
    nodes: [
      ...chainNodes('n', SMALL_INTESTINE_COIL, {
        0: { portals: ['small_intestine_to_stomach'] },
        21: { portals: ['small_intestine_to_large_intestine'] },
      }),
      { id: 'pap_lumen', pos: [1.11, -0.17, -0.15], maxScale: 0.13 },
      { id: 'pap_lip', pos: [0.841, -0.139, -0.312], maxScale: 0.12 },
      {
        id: 'hepatobiliary',
        pos: [0.077, -0.047, -0.779],
        maxScale: 0.12,
        portals: ['small_intestine_to_hepatobiliary'],
      },
      {
        id: 'villi_portal',
        pos: [-0.2, 0.3, 1.2],
        maxScale: 0.14,
        portals: ['small_intestine_villi_to_bloodstream'],
      },
    ],
    edges: [
      ...chainEdges('n', SMALL_INTESTINE_COIL.length),
      { a: 'n5', b: 'pap_lumen' },
      { a: 'pap_lumen', b: 'pap_lip' },
      { a: 'pap_lip', b: 'hepatobiliary' },
      { a: 'n10', b: 'villi_portal', directed: true, membrane: true },
    ],
  },

  large_intestine: {
    nodes: chainNodes(
      'c',
      [
        [-0.36, -1.46, 0.4],
        [-0.2, -1.45, 0.35],
        [1.6, -1.5, 0.0],
        [1.6, -0.55, 0.05],
        [1.6, 0.4, 0.1],
        [1.6, 2.0, 0.2],
        [1.0, 3.5, 0.6],
        [0.0, 3.2, 1.4],
        [-1.2, 3.4, 1.0],
        [-2.4, 3.8, 0.1],
        [-2.8, 2.2, -0.2],
        [-2.6, -0.6, -0.3],
        [-1.8, -2.4, -0.6],
        [-0.8, -3.6, -0.9],
        [-0.25, -5.2, -1.0],
        [-0.16, -5.71, -1.06],
      ],
      {
        0: { portals: ['large_intestine_to_small_intestine'] },
        15: { portals: ['large_intestine_to_exterior'] },
      },
    ),
    edges: chainEdges('c', 16),
  },

  hepatobiliary: {
    nodes: [
      { id: 'small_int', pos: [0.3, -4.1, 0.9], portals: ['hepatobiliary_to_small_intestine'], maxScale: 0.15 },
      { id: 'duct_mid', pos: [0.3, -2.0, 0.9], maxScale: 0.16 },
      { id: 'hilum', pos: [0.35, 0.4, 0.85], maxScale: 0.16 },
      { id: 'spawn', pos: [0.3, 2.0, 2.4] },
      { id: 'bloodstream', pos: [0.3, 2.4, 2.2], portals: ['hepatobiliary_to_bloodstream'] },
    ],
    edges: [
      { a: 'small_int', b: 'duct_mid' },
      { a: 'duct_mid', b: 'hilum' },
      { a: 'hilum', b: 'spawn' },
      { a: 'spawn', b: 'bloodstream' },
    ],
  },

  trachea: {
    nodes: [
      { id: 'pharynx', pos: [0, 3.08, 0.12], portals: ['trachea_to_pharynx'] },
      { id: 't1', pos: [0, 2.54, 0] },
      { id: 't2', pos: [0, 1.66, 0] },
      { id: 'carina', pos: [0, -1.6, 0] },
      { id: 'r1', pos: [-0.14, -2.05, 0] },
      { id: 'r2', pos: [-0.36, -2.54, 0] },
      { id: 'right_lung', pos: [-0.51, -2.92, 0], portals: ['trachea_to_lungs'] },
      { id: 'l1', pos: [0.16, -2.05, 0] },
      { id: 'l2', pos: [0.4, -2.54, 0] },
      { id: 'left_lung', pos: [0.58, -2.9, 0], portals: ['trachea_to_left_lung'] },
    ],
    edges: [
      { a: 'pharynx', b: 't1' },
      { a: 't1', b: 't2' },
      { a: 't2', b: 'carina' },
      { a: 'carina', b: 'r1' },
      { a: 'r1', b: 'r2' },
      { a: 'r2', b: 'right_lung' },
      { a: 'carina', b: 'l1' },
      { a: 'l1', b: 'l2' },
      { a: 'l2', b: 'left_lung' },
    ],
  },

  lungs: {
    nodes: [
      { id: 'trachea', pos: [0, 4.4, 0.4], portals: ['lungs_to_trachea'] },
      { id: 'l1', pos: [0, 2.7, 2.0] },
      { id: 'spawn', pos: [0, 1.0, 3.6] },
      { id: 'l3', pos: [0, 0.2, 2.2] },
      {
        id: 'alveoli',
        pos: [-0.5, -0.5, 2.6],
        clearance: 0.201,
        maxScale: 0.16,
        portals: ['lungs_alveoli_to_bloodstream'],
      },
    ],
    edges: [
      { a: 'trachea', b: 'l1' },
      { a: 'l1', b: 'spawn' },
      { a: 'spawn', b: 'l3' },
      { a: 'l3', b: 'alveoli' },
    ],
  },

  heart: buildHeartGraph(),

  brain: {
    nodes: [
      { id: 'spawn', pos: [0, 0.6, -4.2] },
      { id: 'nasal', pos: [0, -0.5, -4.9], portals: ['brain_to_nasal'] },
      { id: 'bbb', pos: [0, -1.6, -1.8], portals: ['brain_bbb_to_bloodstream'] },
      { id: 'center', pos: [0, 0.3, 0.0] },
    ],
    edges: [
      { a: 'nasal', b: 'spawn' },
      { a: 'spawn', b: 'bbb' },
      { a: 'nasal', b: 'bbb' },
      { a: 'spawn', b: 'center' },
    ],
  },

  renal_vessels: renalGraph('renal_vessels','renal_vessels_to_bloodstream','phase_filtration'),
  nephron:renalGraph('nephron','capsule','nephron_to_urinary'),
  urinary: urinaryGraph(),
  mammary: {
    nodes: chainNodes('duct', [[0,0,5.86],[0,0,3.8],[0,0,0],[0,0,-2.6],[0,0,-4.6]], {
      0: { portals: ['mammary_to_exterior'], maxScale: 0.12 },
    }),
    edges: chainEdges('duct', 5),
  },

  reproductive_tract: {
    nodes: [
      ...chainNodes(
        'rep',
        [
          [0, -10.1, 1.55],
          [0, -8.8, 1.3],
          [0, -6.5, 0.9],
          [0, -3.3, -0.4],
          [0, -2.8, -0.4],
          [0, -1.4, -0.15],
          [0, 0.0, 0.0],
          [0, 0.6, 0.15],
          [0, 1.6, 0.3],
        ],
        {
          0: { portals: ['reproductive_to_exterior'] },
        },
      ),
      {
        id: 'bloodstream',
        pos: [1.6, 1.6, 0.3],
        maxScale: 0.17,
        portals: ['reproductive_to_bloodstream'],
      },
    ],
    edges: [
      ...chainEdges('rep', 9),
      { a: 'rep8', b: 'bloodstream', directed: true, membrane: true },
    ],
  },

  musculoskeletal: {
    nodes: [
      { id: 'bloodstream', pos: [0, 3.0, 8.2], portals: ['musculoskeletal_to_bloodstream'] },
      { id: 'spawn', pos: [0, 2.8, 7.6] },
      { id: 'integumentary', pos: [-0.8, 2.2, 6.2], portals: ['musculoskeletal_to_integumentary'] },
      { id: 'deep', pos: [0, 2.4, 5.2] },
    ],
    edges: [
      { a: 'bloodstream', b: 'spawn' },
      { a: 'spawn', b: 'integumentary' },
      { a: 'spawn', b: 'deep' },
    ],
  },

  integumentary: {
    nodes: [
      { id: 'exterior', pos: [0, 1.8, 5.4], portals: ['integumentary_to_exterior'] },
      { id: 'spawn', pos: [0, 1.2, 4.4] },
      { id: 'mid', pos: [0, 0.8, 2.4] },
      { id: 'bloodstream', pos: [0.6, 0.5, 2.6], portals: ['integumentary_to_bloodstream'] },
      { id: 'musculoskeletal', pos: [-0.8, 0.4, 2.4], portals: ['integumentary_to_musculoskeletal'] },
      { id: 'deep', pos: [0, 0.2, 0.4] },
    ],
    edges: [
      { a: 'exterior', b: 'spawn' },
      { a: 'spawn', b: 'mid' },
      { a: 'mid', b: 'bloodstream' },
      { a: 'mid', b: 'musculoskeletal' },
      { a: 'mid', b: 'deep' },
    ],
  },

  ear_canal_left: earCanalGraph(1, 'left'),
  ear_canal_right: earCanalGraph(-1, 'right'),
  middle_ear_left: middleEarGraph(1, 'left'),
  middle_ear_right: middleEarGraph(-1, 'right'),

  bloodstream: {
    nodes: chainNodes('b', [
      [0, -4.0, 0.0],
      [0, -2.0, 0.0],
      [0, 0.0, 0.0],
      [0, 2.0, 0.0],
      [0, 3.7, -0.1],
      [0, 5.6, -0.1],
    ]),
    edges: chainEdges('b', 6),
  },
};

interface AdjEntry {
  to: NavNode;
  cost: number;
  membrane: boolean;
}

function dijkstra(
  nodes: NavNode[],
  edges: NavEdge[],
  startIds: string[],
  goalId: string,
  allowEdge: (edge: NavEdge) => boolean,
): NavNode[] | null {
  const byId = new Map<string, NavNode>();
  const vecs = new Map<string, THREE.Vector3>();
  const adj = new Map<string, AdjEntry[]>();
  for (const n of nodes) {
    byId.set(n.id, n);
    vecs.set(n.id, new THREE.Vector3(...n.pos));
    adj.set(n.id, []);
  }
  for (const edge of edges) {
    if (!allowEdge(edge)) continue;
    const a = byId.get(edge.a);
    const b = byId.get(edge.b);
    if (!a || !b) continue;
    const cost = vecs.get(a.id)!.distanceTo(vecs.get(b.id)!) * (edge.membrane ? 1.15 : 1);
    adj.get(a.id)!.push({ to: b, cost, membrane: Boolean(edge.membrane) });
    if (!edge.directed) {
      adj.get(b.id)!.push({ to: a, cost, membrane: Boolean(edge.membrane) });
    }
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const queue: string[] = [];
  for (const id of startIds) {
    if (!byId.has(id) || dist.has(id)) continue;
    dist.set(id, 0);
    queue.push(id);
  }

  while (queue.length > 0) {
    let bestIdx = 0;
    let bestD = dist.get(queue[0]!) ?? Infinity;
    for (let i = 1; i < queue.length; i++) {
      const d = dist.get(queue[i]!) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const curId = queue.splice(bestIdx, 1)[0]!;
    if (curId === goalId) {
      const path: NavNode[] = [];
      let at: string | undefined = curId;
      while (at) {
        const n = byId.get(at);
        if (n) path.unshift(n);
        at = prev.get(at);
      }
      return path;
    }
    for (const next of adj.get(curId) ?? []) {
      const alt = bestD + next.cost;
      if (alt < (dist.get(next.to.id) ?? Infinity)) {
        dist.set(next.to.id, alt);
        prev.set(next.to.id, curId);
        queue.push(next.to.id);
      }
    }
  }
  return null;
}

function pickNearestNode(
  nodes: NavNode[],
  pos: THREE.Vector3,
  collision?: CollisionWorld,
  radius = 0.03,
  filter?: (n: NavNode) => boolean,
): NavNode | null {
  let bestClear: NavNode | null = null;
  let bestClearDist = Infinity;
  let bestAny: NavNode | null = null;
  let bestAnyDist = Infinity;

  const v = new THREE.Vector3();
  for (const n of nodes) {
    if (filter && !filter(n)) continue;
    v.set(...n.pos);
    const d = pos.distanceToSquared(v);
    if (d < bestAnyDist) {
      bestAnyDist = d;
      bestAny = n;
    }
    if (collision?.ready) {
      if (d < bestClearDist && collision.passageClear(pos, v, radius)) {
        bestClearDist = d;
        bestClear = n;
      }
    }
  }
  return bestClear ?? bestAny;
}

export const MARIS_NAV_GRAPHS = marisRails as unknown as Record<string, ZoneNavGraph>;

/** Return the zone's interior navigation graph for `classmateId`, falling back to shared graphs. */
export function getZoneNavGraph(zoneId: string, classmateId?: string): ZoneNavGraph | undefined {
  return (classmateId === 'maris' && MARIS_NAV_GRAPHS[zoneId]) || ZONE_NAV_GRAPHS[zoneId];
}

/** Sample all nodes and intermediate non-membrane chord positions strictly inside a zone's nav graph. */
export function sampleNavGraphPoints(
  graph: ZoneNavGraph,
  opts?: { zoneId?: string; busPos?: THREE.Vector3; maxStep?: number },
): THREE.Vector3[] {
  const maxStep = Math.max(0.1, opts?.maxStep ?? 0.45);
  let nodes = graph.nodes;
  let edges = graph.edges;
  if (opts?.zoneId === 'heart' && opts.busPos) {
    const prefix = opts.busPos.x > 0 ? 'l' : 'r';
    nodes = graph.nodes.filter((n) => n.id.startsWith(prefix));
    edges = graph.edges.filter((e) => e.a.startsWith(prefix) && e.b.startsWith(prefix));
  }
  const byId = new Map(nodes.map((n) => [n.id, new THREE.Vector3(...n.pos)]));
  const out: THREE.Vector3[] = [];
  for (const v of byId.values()) out.push(v.clone());
  for (const e of edges) {
    if (e.membrane) continue;
    const va = byId.get(e.a);
    const vb = byId.get(e.b);
    if (!va || !vb) continue;
    const dist = va.distanceTo(vb);
    const steps = Math.floor(dist / maxStep);
    for (let s = 1; s < steps; s++) {
      out.push(va.clone().lerp(vb, s / steps));
    }
  }
  return out;
}
export interface ZoneGraphPathOptions {
  classmateId?: string;
  collision?: CollisionWorld;
  radius?: number;
  portalId?: string;
  allowMembrane?: boolean;
}

/**
 * Compute an unobstructed sequence of invisible navigation nodes inside `zoneId` from `fromPos` to `goalPos`.
 * Handles multi-branch hubs, septum separation (nasal_cavity / heart), and portal-tagged dead-end branches.
 */
export function findZoneGraphPath(
  zoneId: string,
  fromPos: THREE.Vector3,
  goalPos: THREE.Vector3,
  opts?: ZoneGraphPathOptions,
): NavWaypoint[] {
  const collision = opts?.collision;
  const checkR = Math.max(opts?.radius ?? 0.03, 0.025);

  const graph = (opts?.classmateId === 'maris' && MARIS_NAV_GRAPHS[zoneId]) || ZONE_NAV_GRAPHS[zoneId];
  if (!graph || graph.nodes.length === 0) {
    return [{ pos: goalPos.clone() }];
  }

  let candidateNodes = graph.nodes;
  let candidateEdges = graph.edges;
  if (zoneId === 'heart') {
    const prefix = fromPos.x > 0 ? 'l' : 'r';
    candidateNodes = graph.nodes.filter((n) => n.id.startsWith(prefix));
    candidateEdges = graph.edges.filter((e) => e.a.startsWith(prefix) && e.b.startsWith(prefix));
  }

  const portalMatch = opts?.portalId
    ? candidateNodes.find((n) => n.portals?.includes(opts.portalId!))
    : undefined;

  if (
    collision?.ready &&
    !portalMatch &&
    fromPos.distanceTo(goalPos) < 2.5 &&
    collision.passageClear(fromPos, goalPos, checkR * 1.15)
  ) {
    return [{ pos: goalPos.clone() }];
  }

  const startNode = pickNearestNode(candidateNodes, fromPos, collision, checkR);
  const goalNode = portalMatch ?? pickNearestNode(candidateNodes, goalPos, collision, checkR);
  if (!startNode || !goalNode) {
    return [{ pos: goalPos.clone() }];
  }

  const allowMembrane = opts?.allowMembrane !== false;
  const edgeAllowed = (edge: NavEdge) => {
    if (!edge.membrane) return true;
    if (!allowMembrane) return false;
    return zoneId === 'heart' || edge.a === goalNode.id || edge.b === goalNode.id;
  };

  let chain = dijkstra(candidateNodes, candidateEdges, [startNode.id], goalNode.id, edgeAllowed);
  if (!chain) {
    // Fallback without membrane restriction in case a custom branch requires it.
    chain = dijkstra(candidateNodes, candidateEdges, [startNode.id], goalNode.id, () => true);
  }
  if (!chain || chain.length === 0) {
    return [{ pos: goalPos.clone() }];
  }

  // Track which edges crossed a membrane so runtime won't skip past a membrane gate.
  const membraneDest = new Set<string>();
  for (const edge of candidateEdges) {
    if (!edge.membrane) continue;
    membraneDest.add(edge.b);
    if (!edge.directed) membraneDest.add(edge.a);
  }

  // Drop leading node(s) already behind fromPos if the next node is directly visible & clear.
  let startSlice = 0;
  while (startSlice + 1 < chain.length) {
    const curV = new THREE.Vector3(...chain[startSlice]!.pos);
    const nextV = new THREE.Vector3(...chain[startSlice + 1]!.pos);
    if (membraneDest.has(chain[startSlice + 1]!.id)) break;
    const closeToCur = fromPos.distanceTo(curV) < 0.35;
    const pastCur = curV.clone().sub(fromPos).dot(nextV.clone().sub(curV)) <= 0;
    const canSeeNext = collision?.ready ? collision.passageClear(fromPos, nextV, checkR) : closeToCur;
    if ((closeToCur || pastCur) && canSeeNext) {
      startSlice++;
    } else {
      break;
    }
  }

  const out: NavWaypoint[] = [];
  for (let i = startSlice; i < chain.length; i++) {
    const n = chain[i]!;
    const prevN = i > 0 ? chain[i - 1] : undefined;
    const crossesMembrane =
      Boolean(prevN) &&
      candidateEdges.some(
        (e) =>
          e.membrane &&
          ((e.a === prevN!.id && e.b === n.id) || (!e.directed && e.b === prevN!.id && e.a === n.id)),
      );
    const v = new THREE.Vector3(...n.pos);
    if (v.distanceTo(fromPos) > 0.08 || i === chain.length - 1) {
      out.push({
        pos: v,
        nodeId: n.id,
        clearance: n.clearance,
        maxScale: n.maxScale,
        membrane: crossesMembrane || undefined,
      });
    }
  }

  if (out.length === 0) {
    out.push({
      pos: new THREE.Vector3(...goalNode.pos),
      nodeId: goalNode.id,
      clearance: goalNode.clearance,
      maxScale: goalNode.maxScale,
    });
  }

  const lastWp = out[out.length - 1]!;
  const distToGoal = lastWp.pos.distanceTo(goalPos);
  if (distToGoal > 0.06) {
    const lastToGoalClear = !collision?.ready || collision.passageClear(lastWp.pos, goalPos, Math.min(checkR, 0.025));
    if (lastToGoalClear) {
      out.push({ pos: goalPos.clone() });
    }
  }

  return out;
}

/**
 * Smooth corners between verified waypoints using quadratic Beziers ONLY when every sub-chord is verified clear
 * against `collision` (so turns glide smoothly without ever cutting into curved organ walls).
 */
export function smoothVerifiedPath(
  waypoints: NavWaypoint[],
  fromPos: THREE.Vector3,
  collision?: CollisionWorld,
  radius = 0.03,
  maxSegmentLen = 0.7,
): NavWaypoint[] {
  if (waypoints.length <= 1) return waypoints.map((w) => ({ ...w, pos: w.pos.clone() }));

  const checkR = Math.max(radius, 0.02);
  const defaultFillet = collision?.ready ? 0.35 : 0.16;

  // Step 1: clearance-checked corner fillets
  const filleted: NavWaypoint[] = [];
  let prevAnchor = fromPos.clone();

  for (let i = 0; i < waypoints.length; i++) {
    const cur = waypoints[i]!;
    if (i === waypoints.length - 1 || cur.membrane || waypoints[i + 1]?.membrane) {
      filleted.push({ ...cur, pos: cur.pos.clone() });
      prevAnchor = cur.pos;
      continue;
    }

    const next = waypoints[i + 1]!;
    const vIn = cur.pos.clone().sub(prevAnchor);
    const vOut = next.pos.clone().sub(cur.pos);
    const lenIn = vIn.length();
    const lenOut = vOut.length();
    if (lenIn < 0.2 || lenOut < 0.2) {
      filleted.push({ ...cur, pos: cur.pos.clone() });
      prevAnchor = cur.pos;
      continue;
    }

    vIn.divideScalar(lenIn);
    vOut.divideScalar(lenOut);
    const cosAngle = THREE.MathUtils.clamp(vIn.dot(vOut), -1, 1);
    // Skip almost straight segments
    if (cosAngle > 0.985) {
      filleted.push({ ...cur, pos: cur.pos.clone() });
      prevAnchor = cur.pos;
      continue;
    }

    const cutIn = Math.min(lenIn * 0.28, defaultFillet);
    const cutOut = Math.min(lenOut * 0.28, defaultFillet);
    const p1 = cur.pos.clone().addScaledVector(vIn, -cutIn);
    const p2 = cur.pos.clone().addScaledVector(vOut, cutOut);
    const mid = p1
      .clone()
      .multiplyScalar(0.25)
      .addScaledVector(cur.pos, 0.5)
      .addScaledVector(p2, 0.25);

    const safe =
      !collision?.ready ||
      (collision.passageClear(prevAnchor, p1, checkR) &&
        collision.passageClear(p1, mid, checkR) &&
        collision.passageClear(mid, p2, checkR) &&
        collision.passageClear(p2, next.pos, checkR));

    if (safe) {
      filleted.push({ pos: p1, clearance: cur.clearance, maxScale: cur.maxScale });
      filleted.push({ pos: mid, nodeId: cur.nodeId, clearance: cur.clearance, maxScale: cur.maxScale });
      filleted.push({ pos: p2, clearance: cur.clearance, maxScale: cur.maxScale });
      prevAnchor = p2;
    } else {
      filleted.push({ ...cur, pos: cur.pos.clone() });
      prevAnchor = cur.pos;
    }
  }

  // Step 2: lightly subdivide long unobstructed chords so adaptive scale probing & pure pursuit track cleanly.
  if (maxSegmentLen <= 0) return filleted;
  const dense: NavWaypoint[] = [];
  let cursor = fromPos.clone();
  for (const wp of filleted) {
    const dist = cursor.distanceTo(wp.pos);
    if (!wp.membrane && dist > maxSegmentLen) {
      const steps = Math.min(6, Math.ceil(dist / maxSegmentLen));
      for (let s = 1; s < steps; s++) {
        dense.push({
          pos: cursor.clone().lerp(wp.pos, s / steps),
          clearance: wp.clearance,
          maxScale: wp.maxScale,
        });
      }
    }
    dense.push(wp);
    cursor = wp.pos;
  }
  return dense;
}

export interface ExteriorTrackOptions {
  anchors: RegionAnchor[];
  collision?: CollisionWorld;
  radius?: number;
  bounds?: FlightBounds;
  orbitRadius?: number;
  worldScale?: number;
}

/**
 * Build an unobstructed multi-ring orbital navigation graph around the classmate's posed skeleton
 * so exterior autopilot flies smoothly around body limbs and room furniture instead of ramming them.
 */
export function buildExteriorNodeTrack(
  fromPos: THREE.Vector3,
  goalPos: THREE.Vector3,
  opts: ExteriorTrackOptions,
): NavWaypoint[] {
  const { anchors, collision, bounds } = opts;
  const extScale = Math.max(1, opts.worldScale ?? 1);
  const checkR = Math.max(opts.radius ?? 0.04 * extScale, 0.03 * extScale);

  if (collision?.ready && collision.passageClear(fromPos, goalPos, checkR * 1.2)) {
    return [{ pos: goalPos.clone() }];
  }

  if (anchors.length === 0) {
    return [{ pos: goalPos.clone() }];
  }

  const bodyCentre = new THREE.Vector3();
  let minY = Infinity;
  let maxY = -Infinity;
  for (const a of anchors) {
    bodyCentre.add(a.position);
    if (a.position.y < minY) minY = a.position.y;
    if (a.position.y > maxY) maxY = a.position.y;
  }
  bodyCentre.divideScalar(anchors.length);

  const clampBound = (v: THREE.Vector3) => {
    const floorY = bounds ? Math.max(bounds.min[1] + 0.28 * extScale, minY - 0.1 * extScale) : 0.28 * extScale;
    v.y = Math.max(floorY, v.y);
    if (bounds) {
      const pad = Math.max(checkR * 1.5, 0.12 * extScale);
      v.x = THREE.MathUtils.clamp(v.x, bounds.min[0] + pad, bounds.max[0] - pad);
      v.y = THREE.MathUtils.clamp(v.y, bounds.min[1] + pad, bounds.max[1] - pad);
      v.z = THREE.MathUtils.clamp(v.z, bounds.min[2] + pad, bounds.max[2] - pad);
    }
    return v;
  };

  const nudgeClear = (p: THREE.Vector3, center: THREE.Vector3) => {
    clampBound(p);
    if (!collision?.ready) return p;
    const radial = p.clone().sub(center);
    if (radial.lengthSq() < 1e-6) radial.set(0, 0, 1);
    else radial.normalize();
    for (let step = 0; step < 3; step++) {
      if (collision.clearance(p, checkR * 1.5) >= checkR * 1.3) break;
      p.addScaledVector(radial, 0.14 * extScale);
      p.y += 0.08 * extScale;
      clampBound(p);
    }
    return p;
  };

  const spanY = Math.max(0.4 * extScale, maxY - minY);
  const ringYs = [minY + spanY * 0.42, maxY + 0.06 * extScale];
  const baseOrbitR = Math.max(opts.orbitRadius ?? 0.68 * extScale, checkR * 4);
  const ringCount = 8;

  const nodes: NavNode[] = [{ id: 'start', pos: [fromPos.x, fromPos.y, fromPos.z] }];

  // Approach standoff node just outside goalPos away from bodyCentre (prevents grazing skin/head on final angle).
  const outDir = goalPos.clone().sub(bodyCentre);
  if (outDir.lengthSq() < 1e-6) outDir.subVectors(fromPos, goalPos);
  if (outDir.lengthSq() < 1e-6) outDir.set(0, 0, 1);
  outDir.normalize();
  const standoffPos = nudgeClear(goalPos.clone().addScaledVector(outDir, 0.2 * extScale), bodyCentre);
  nodes.push({ id: 'standoff', pos: [standoffPos.x, standoffPos.y, standoffPos.z] });
  nodes.push({ id: 'goal', pos: [goalPos.x, goalPos.y, goalPos.z] });

  ringYs.forEach((ry, ringIdx) => {
    for (let k = 0; k < ringCount; k++) {
      const ang = (k / ringCount) * Math.PI * 2;
      const candidate = nudgeClear(
        new THREE.Vector3(
          bodyCentre.x + Math.sin(ang) * baseOrbitR,
          ry,
          bodyCentre.z + Math.cos(ang) * baseOrbitR,
        ),
        bodyCentre,
      );
      nodes.push({ id: `r${ringIdx}_${k}`, pos: [candidate.x, candidate.y, candidate.z] });
    }
  });
  const crown = nudgeClear(new THREE.Vector3(bodyCentre.x, maxY + 0.42 * extScale, bodyCentre.z), bodyCentre);
  nodes.push({ id: 'crown', pos: [crown.x, crown.y, crown.z] });

  const chordClearsBody = (va: THREE.Vector3, vb: THREE.Vector3, minClearance: number): boolean => {
    const seg = vb.clone().sub(va);
    const lenSq = seg.lengthSq();
    if (lenSq < 1e-8) return va.distanceTo(bodyCentre) >= minClearance;
    const t = THREE.MathUtils.clamp(bodyCentre.clone().sub(va).dot(seg) / lenSq, 0, 1);
    const closest = va.clone().addScaledVector(seg, t);
    return closest.distanceTo(bodyCentre) >= minClearance;
  };

  const standoffDist = standoffPos.distanceTo(bodyCentre);
  const vecOf = new Map<string, THREE.Vector3>(nodes.map((n) => [n.id, new THREE.Vector3(...n.pos)]));
  const edges: NavEdge[] = [];
  const tryConnect = (a: string, b: string) => {
    const va = vecOf.get(a)!;
    const vb = vecOf.get(b)!;
    if (collision?.ready) {
      if (!collision.passageClear(va, vb, checkR)) return;
    } else {
      const isFinalApproach = (a === 'standoff' && b === 'goal') || (b === 'standoff' && a === 'goal');
      if (!isFinalApproach) {
        const touchesStandoff = (a === 'standoff' || b === 'standoff') && a !== 'start' && b !== 'start';
        const minClr = touchesStandoff ? Math.min(standoffDist * 0.92, baseOrbitR * 0.68) : baseOrbitR * 0.68;
        if (!chordClearsBody(va, vb, minClr)) return;
      }
    }
    edges.push({ a, b });
  };

  for (let ringIdx = 0; ringIdx < ringYs.length; ringIdx++) {
    for (let k = 0; k < ringCount; k++) {
      const nextK = (k + 1) % ringCount;
      const curId = `r${ringIdx}_${k}`;
      tryConnect(curId, `r${ringIdx}_${nextK}`);
      if (ringIdx + 1 < ringYs.length) tryConnect(curId, `r${ringIdx + 1}_${k}`);
      if (ringIdx === ringYs.length - 1) tryConnect(curId, 'crown');
      tryConnect('start', curId);
      tryConnect(curId, 'standoff');
      tryConnect(curId, 'goal');
    }
  }
  tryConnect('start', 'crown');
  tryConnect('crown', 'standoff');
  tryConnect('standoff', 'goal');
  tryConnect('start', 'standoff');
  tryConnect('start', 'goal');

  const path = dijkstra(nodes, edges, ['start'], 'goal', () => true);
  if (!path || path.length < 2) {
    // Soft orbital fallback if the room collider surrounds start tightly: connect ring nodes & crown unobstructed by edges check.
    const fallbackEdges: NavEdge[] = [];
    for (let ringIdx = 0; ringIdx < ringYs.length; ringIdx++) {
      for (let k = 0; k < ringCount; k++) {
        const curId = `r${ringIdx}_${k}`;
        fallbackEdges.push({ a: curId, b: `r${ringIdx}_${(k + 1) % ringCount}` });
        if (ringIdx + 1 < ringYs.length) fallbackEdges.push({ a: curId, b: `r${ringIdx + 1}_${k}` });
        fallbackEdges.push({ a: 'start', b: curId }, { a: curId, b: 'standoff' });
      }
    }
    fallbackEdges.push({ a: 'standoff', b: 'goal' });
    const fb = dijkstra(nodes, fallbackEdges, ['start'], 'goal', () => true);
    if (fb && fb.length >= 2) {
      const wps = fb.slice(1).map((n) => ({ pos: new THREE.Vector3(...n.pos), nodeId: n.id }));
      return smoothVerifiedPath(wps, fromPos, collision, checkR, 0.45);
    }
    return [{ pos: goalPos.clone() }];
  }

  const wps = path.slice(1).map((n) => ({ pos: new THREE.Vector3(...n.pos), nodeId: n.id }));
  return smoothVerifiedPath(wps, fromPos, collision, checkR, 0.45);
}

/**
 * Compute a smooth sliding Pure-Pursuit lookahead point along `waypoints` starting at `currentIdx`,
 * advancing `nextIdx` past reached waypoints (never past `membrane` gates) and reporting upcoming corner alignment.
 */
export function samplePurePursuit(
  waypoints: THREE.Vector3[],
  currentIdx: number,
  pos: THREE.Vector3,
  lookahead: number,
  meta?: ReadonlyArray<Pick<NavWaypoint, 'membrane'>>,
): { target: THREE.Vector3; nextIdx: number; bendCos: number } {
  const lastIdx = waypoints.length - 1;
  if (lastIdx < 0) return { target: pos.clone(), nextIdx: 0, bendCos: 1 };

  let idx = Math.min(Math.max(0, currentIdx), lastIdx);
  const captureDist = Math.max(0.08, Math.min(lookahead * 0.45, 0.32));

  // Advance idx when close or after passing the perpendicular plane of non-final, non-membrane nodes.
  while (idx < lastIdx) {
    if (meta?.[idx]?.membrane) break;
    const wp = waypoints[idx]!;
    const nextWp = waypoints[idx + 1]!;
    const dist = pos.distanceTo(wp);
    const seg = nextWp.clone().sub(wp);
    const toWp = wp.clone().sub(pos);
    const passedPlane = seg.lengthSq() > 1e-6 && toWp.dot(seg) < -0.02 && dist < Math.max(lookahead * 1.1, 0.45);
    if (dist <= captureDist || passedPlane) {
      idx++;
    } else {
      break;
    }
  }

  const curTarget = waypoints[idx]!;
  if (idx === lastIdx || meta?.[idx]?.membrane) {
    const seg1 = curTarget.clone().sub(pos);
    let bendCos = 1;
    if (idx < lastIdx && seg1.lengthSq() > 1e-8) {
      const seg2 = waypoints[idx + 1]!.clone().sub(curTarget);
      if (seg2.lengthSq() > 1e-8) {
        bendCos = THREE.MathUtils.clamp(seg1.normalize().dot(seg2.normalize()), -1, 1);
      }
    }
    return { target: curTarget.clone(), nextIdx: idx, bendCos };
  }

  // Walk ahead along remaining path from pos -> curTarget -> waypoints[idx+1]... up to lookahead distance.
  let remaining = Math.max(0.05, lookahead);
  let anchor = pos.clone();
  let lookPt = curTarget.clone();
  for (let i = idx; i < waypoints.length; i++) {
    const wp = waypoints[i]!;
    const segLen = anchor.distanceTo(wp);
    if (segLen >= remaining) {
      lookPt = anchor.clone().lerp(wp, remaining / Math.max(segLen, 1e-6));
      break;
    }
    remaining -= segLen;
    anchor = wp;
    lookPt = wp.clone();
    if (i < lastIdx && meta?.[i + 1]?.membrane) {
      break;
    }
  }

  let bendCos = 1;
  const dirToTarget = lookPt.clone().sub(pos);
  if (idx < lastIdx && dirToTarget.lengthSq() > 1e-8) {
    const nextSeg = waypoints[idx + 1]!.clone().sub(waypoints[idx]!);
    if (nextSeg.lengthSq() > 1e-8) {
      bendCos = THREE.MathUtils.clamp(dirToTarget.normalize().dot(nextSeg.normalize()), -1, 1);
    }
  }

  return { target: lookPt, nextIdx: idx, bendCos };
}
