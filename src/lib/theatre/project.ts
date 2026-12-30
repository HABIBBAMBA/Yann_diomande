/**
 * Architecture Theatre.js Core (`@theatre/core`) pour Yan Diomandé 3D.
 * Respecte strictement les concepts officiels :
 * - getProject()  -> singleton "Yan Diomande 3D" initialisé avec `THEATRE_PROJECT_STATE`
 * - sheet()       -> regroupement par scène / chorégraphie
 * - object()      -> propriétés animées typées (`types.number`)
 * - onValuesChange -> liaison réactive sans re-render React vers les refs Three.js
 * - sequence.play() -> contrôle des timelines (boucles, plages, vitesse, aller-retour)
 *
 * Compatible React 19 + Next.js 15 + R3F 9 (sans dépendre de @theatre/r3f bloqué sur React 18).
 */
import { getProject, types, type IProject, type ISheet } from '@theatre/core';
import { THEATRE_PROJECT_STATE } from './state';

export type TheatrePlayerAnim = 'idle' | 'dribble' | 'shoot' | 'celebrate';

let singletonProject: IProject | null = null;

export function getYanTheatreProject(): IProject {
  if (!singletonProject) {
    singletonProject = getProject('Yan Diomande 3D', {
      state: THEATRE_PROJECT_STATE,
    });
  }
  return singletonProject;
}

export const PLAYER_POSE_SCHEMA = {
  rootY: types.number(0, { range: [-0.2, 0.3] }),
  torsoRotX: types.number(0.015, { range: [-1, 1] }),
  torsoRotY: types.number(0, { range: [-1.5, 1.5] }),
  headRotY: types.number(0, { range: [-1, 1] }),
  headRotX: types.number(0, { range: [-1, 1] }),
  braidsRotZ: types.number(0, { range: [-0.6, 0.6] }),
  braidsRotX: types.number(0, { range: [-0.6, 0.6] }),
  lArmRotX: types.number(0.12, { range: [-3.2, 2] }),
  rArmRotX: types.number(0.12, { range: [-3.2, 2] }),
  lArmRotZ: types.number(0.12, { range: [-1.5, 1.5] }),
  rArmRotZ: types.number(-0.12, { range: [-1.5, 1.5] }),
  lLegRotX: types.number(0, { range: [-1.5, 1.5] }),
  rLegRotX: types.number(0, { range: [-1.5, 1.5] }),
  ballVisible: types.number(0, { range: [0, 1] }),
  ballX: types.number(0, { range: [-0.5, 0.5] }),
  ballZ: types.number(0.34, { range: [0, 1.5] }),
};

export const DISSOLVE_SCHEMA = {
  progress: types.number(1, { range: [0, 1] }),
  ringY: types.number(0.42, { range: [0, 2] }),
  ringScale: types.number(0.94, { range: [0.5, 1.5] }),
  ringOpacity: types.number(0, { range: [0, 1] }),
};

export const HERO_CAMERA_SCHEMA = {
  introOffsetZ: types.number(0, { range: [0, 3] }),
  introOffsetY: types.number(0, { range: [0, 2] }),
};

export const HERO_RATING_SCHEMA = {
  y: types.number(2.38, { range: [1.5, 3.5] }),
  scale: types.number(1, { range: [0.3, 1.4] }),
};

export const HERO_ATMOSPHERE_SCHEMA = {
  spotFactor: types.number(1, { range: [0, 1.5] }),
};

export const KIT_SHOWCASE_SCHEMA = {
  introOffsetZ: types.number(0, { range: [0, 3] }),
  lightFactor: types.number(1, { range: [0, 1.5] }),
};

export const POST_MATCH_RATING_SCHEMA = {
  factor: types.number(1, { range: [0, 1] }),
  pulseScale: types.number(1, { range: [0.5, 1.3] }),
};

const sheetCache = new Map<string, ISheet>();

export function getCachedSheet(name: string): ISheet {
  const existing = sheetCache.get(name);
  if (existing) return existing;
  const sheet = getYanTheatreProject().sheet(name);
  sheetCache.set(name, sheet);
  return sheet;
}

export function getPlayerPoseDuration(anim: TheatrePlayerAnim): number {
  switch (anim) {
    case 'idle':
      return 4.0;
    case 'dribble':
      return 1.2;
    case 'shoot':
      return 1.8;
    case 'celebrate':
      return 1.6;
  }
}
