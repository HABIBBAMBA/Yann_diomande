/**
 * État d'animation pré-calculé au format officiel Theatre.js Core (`0.7.2`, definitionVersion `0.4.0`).
 *
 * Concepts officiels utilisés (https://www.theatrejs.com/docs/latest/concepts) :
 * - Project : "Yan Diomande 3D"
 * - Sheets  : HeroSplit, KitShowcase, JerseyDissolve, Player_idle, Player_dribble, Player_shoot, Player_celebrate
 * - Objects : Camera, RatingReveal, Atmosphere, DissolveRing, Pose
 * - Tracks  : BasicKeyframedTrack avec courbes de Bézier fluides
 *
 * Ces keyframes peuvent aussi être réexportées/affinées depuis Theatre.js Studio en local.
 */

type KeyframeInput = {
  position: number;
  value: number;
  handles?: [number, number, number, number];
};

function makeTrack(debugName: string, idPrefix: string, points: KeyframeInput[]) {
  return {
    type: 'BasicKeyframedTrack' as const,
    __debugName: debugName,
    keyframes: points.map((pt, idx) => ({
      id: `${idPrefix}-${idx}`,
      position: pt.position,
      connectedRight: true,
      handles: pt.handles ?? ([0.5, 1, 0.5, 0] as [number, number, number, number]),
      value: pt.value,
      type: 'bezier' as const,
    })),
  };
}

function buildObjectTracks(
  objectName: string,
  props: Record<string, KeyframeInput[]>
) {
  const trackData: Record<string, ReturnType<typeof makeTrack>> = {};
  const trackIdByPropPath: Record<string, string> = {};

  for (const [propName, keyframes] of Object.entries(props)) {
    const trackId = `${objectName}-${propName}`;
    trackData[trackId] = makeTrack(`${objectName}:["${propName}"]`, trackId, keyframes);
    trackIdByPropPath[`["${propName}"]`] = trackId;
  }

  return { trackData, trackIdByPropPath };
}

export const THEATRE_PROJECT_STATE = {
  definitionVersion: '0.4.0',
  revisionHistory: ['yan-diomande-theatre-v1'],
  sheetsById: {
    // 1. Scène d'accueil scindée : entrée caméra cinéma + révélation note + projecteurs
    HeroSplit: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.8,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Camera: buildObjectTracks('Camera', {
            introOffsetZ: [
              { position: 0, value: 1.85, handles: [0.22, 1, 0.36, 1] },
              { position: 1.5, value: 0 },
            ],
            introOffsetY: [
              { position: 0, value: 0.55, handles: [0.22, 1, 0.36, 1] },
              { position: 1.5, value: 0 },
            ],
          }),
          RatingReveal: buildObjectTracks('RatingReveal', {
            y: [
              { position: 0, value: 2.95, handles: [0.16, 1, 0.3, 1] },
              { position: 1.25, value: 2.38 },
            ],
            scale: [
              { position: 0, value: 0.62, handles: [0.16, 1, 0.3, 1] },
              { position: 1.15, value: 1.0 },
            ],
          }),
          Atmosphere: buildObjectTracks('Atmosphere', {
            spotFactor: [
              { position: 0, value: 0.25, handles: [0.35, 0, 0.2, 1] },
              { position: 1.4, value: 1.0 },
            ],
          }),
        },
      },
    },

    // 2. Scène équipe / vestiaire : rampe lumineuse & entrée caméra douce
    KitShowcase: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.4,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          ShowcaseRig: buildObjectTracks('ShowcaseRig', {
            introOffsetZ: [
              { position: 0, value: 1.2, handles: [0.22, 1, 0.36, 1] },
              { position: 1.2, value: 0 },
            ],
            lightFactor: [
              { position: 0, value: 0.35, handles: [0.25, 0.1, 0.25, 1] },
              { position: 1.2, value: 1.0 },
            ],
          }),
        },
      },
    },

    // 3. Dissolution du maillot au changement dans le Vestiaire (~1 seconde)
    JerseyDissolve: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.0,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Dissolve: buildObjectTracks('Dissolve', {
            progress: [
              { position: 0, value: 0, handles: [0.4, 0, 0.2, 1] },
              { position: 1.0, value: 1 },
            ],
            ringY: [
              { position: 0, value: 1.50, handles: [0.42, 0, 0.58, 1] },
              { position: 1.0, value: 0.42 },
            ],
            ringScale: [
              { position: 0, value: 0.94, handles: [0.35, 0.2, 0.65, 1] },
              { position: 0.5, value: 1.14 },
              { position: 1.0, value: 0.94 },
            ],
            ringOpacity: [
              { position: 0, value: 0, handles: [0.2, 1, 0.4, 1] },
              { position: 0.15, value: 0.95 },
              { position: 0.82, value: 0.90 },
              { position: 1.0, value: 0 },
            ],
          }),
        },
      },
    },

    // 4. Animation joueur : idle (respiration naturelle, balancement des nattes)
    Player_idle: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 4.0,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Pose: buildObjectTracks('Pose', {
            rootY: [
              { position: 0, value: 0 },
              { position: 2.0, value: 0.012 },
              { position: 4.0, value: 0 },
            ],
            torsoRotX: [
              { position: 0, value: 0.01 },
              { position: 2.0, value: 0.03 },
              { position: 4.0, value: 0.01 },
            ],
            torsoRotY: [
              { position: 0, value: -0.035 },
              { position: 2.0, value: 0.035 },
              { position: 4.0, value: -0.035 },
            ],
            headRotY: [
              { position: 0, value: -0.05 },
              { position: 2.0, value: 0.055 },
              { position: 4.0, value: -0.05 },
            ],
            headRotX: [
              { position: 0, value: -0.01 },
              { position: 2.0, value: 0.02 },
              { position: 4.0, value: -0.01 },
            ],
            braidsRotZ: [
              { position: 0, value: -0.03 },
              { position: 2.0, value: 0.03 },
              { position: 4.0, value: -0.03 },
            ],
            braidsRotX: [
              { position: 0, value: 0.01 },
              { position: 2.0, value: -0.015 },
              { position: 4.0, value: 0.01 },
            ],
            lArmRotX: [
              { position: 0, value: 0.11 },
              { position: 2.0, value: 0.145 },
              { position: 4.0, value: 0.11 },
            ],
            rArmRotX: [
              { position: 0, value: 0.145 },
              { position: 2.0, value: 0.11 },
              { position: 4.0, value: 0.145 },
            ],
            lArmRotZ: [{ position: 0, value: 0.12 }, { position: 4.0, value: 0.12 }],
            rArmRotZ: [{ position: 0, value: -0.12 }, { position: 4.0, value: -0.12 }],
            lLegRotX: [{ position: 0, value: 0 }, { position: 4.0, value: 0 }],
            rLegRotX: [{ position: 0, value: 0 }, { position: 4.0, value: 0 }],
            ballVisible: [{ position: 0, value: 0 }, { position: 4.0, value: 0 }],
            ballX: [{ position: 0, value: 0 }, { position: 4.0, value: 0 }],
            ballZ: [{ position: 0, value: 0.34 }, { position: 4.0, value: 0.34 }],
          }),
        },
      },
    },

    // 5. Animation joueur : dribble dynamique
    Player_dribble: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.2,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Pose: buildObjectTracks('Pose', {
            rootY: [
              { position: 0, value: 0 },
              { position: 0.3, value: 0.036 },
              { position: 0.6, value: 0.004 },
              { position: 0.9, value: 0.036 },
              { position: 1.2, value: 0 },
            ],
            torsoRotX: [
              { position: 0, value: 0.17 },
              { position: 0.6, value: 0.21 },
              { position: 1.2, value: 0.17 },
            ],
            torsoRotY: [
              { position: 0, value: -0.14 },
              { position: 0.6, value: 0.14 },
              { position: 1.2, value: -0.14 },
            ],
            headRotY: [
              { position: 0, value: 0.08 },
              { position: 0.6, value: -0.08 },
              { position: 1.2, value: 0.08 },
            ],
            headRotX: [{ position: 0, value: -0.11 }, { position: 1.2, value: -0.11 }],
            braidsRotZ: [
              { position: 0, value: -0.075 },
              { position: 0.6, value: 0.075 },
              { position: 1.2, value: -0.075 },
            ],
            braidsRotX: [{ position: 0, value: 0.11 }, { position: 1.2, value: 0.11 }],
            lArmRotX: [
              { position: 0, value: -0.48 },
              { position: 0.6, value: 0.48 },
              { position: 1.2, value: -0.48 },
            ],
            rArmRotX: [
              { position: 0, value: 0.48 },
              { position: 0.6, value: -0.48 },
              { position: 1.2, value: 0.48 },
            ],
            lArmRotZ: [{ position: 0, value: 0.26 }, { position: 1.2, value: 0.26 }],
            rArmRotZ: [{ position: 0, value: -0.26 }, { position: 1.2, value: -0.26 }],
            lLegRotX: [
              { position: 0, value: 0.38 },
              { position: 0.6, value: -0.38 },
              { position: 1.2, value: 0.38 },
            ],
            rLegRotX: [
              { position: 0, value: -0.38 },
              { position: 0.6, value: 0.38 },
              { position: 1.2, value: -0.38 },
            ],
            ballVisible: [{ position: 0, value: 1 }, { position: 1.2, value: 1 }],
            ballX: [
              { position: 0, value: -0.18 },
              { position: 0.6, value: 0.18 },
              { position: 1.2, value: -0.18 },
            ],
            ballZ: [
              { position: 0, value: 0.33 },
              { position: 0.3, value: 0.42 },
              { position: 0.6, value: 0.33 },
              { position: 0.9, value: 0.42 },
              { position: 1.2, value: 0.33 },
            ],
          }),
        },
      },
    },

    // 6. Animation joueur : frappe enroulée (armer → impact → accompagnement)
    Player_shoot: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.8,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Pose: buildObjectTracks('Pose', {
            rootY: [
              { position: 0, value: 0 },
              { position: 0.6, value: -0.025 },
              { position: 0.95, value: 0.03 },
              { position: 1.8, value: 0 },
            ],
            torsoRotX: [
              { position: 0, value: 0.06 },
              { position: 0.55, value: 0.22 },
              { position: 0.95, value: -0.08 },
              { position: 1.8, value: 0.06 },
            ],
            torsoRotY: [
              { position: 0, value: 0 },
              { position: 0.55, value: -0.34 },
              { position: 0.95, value: 0.28 },
              { position: 1.8, value: 0 },
            ],
            headRotY: [
              { position: 0, value: 0 },
              { position: 0.55, value: 0.22 },
              { position: 0.95, value: -0.15 },
              { position: 1.8, value: 0 },
            ],
            headRotX: [{ position: 0, value: -0.04 }, { position: 1.8, value: -0.04 }],
            braidsRotZ: [
              { position: 0, value: 0 },
              { position: 0.55, value: -0.11 },
              { position: 0.95, value: 0.14 },
              { position: 1.8, value: 0 },
            ],
            braidsRotX: [
              { position: 0, value: 0 },
              { position: 0.95, value: -0.09 },
              { position: 1.8, value: 0 },
            ],
            lArmRotX: [
              { position: 0, value: 0.1 },
              { position: 0.55, value: -0.68 },
              { position: 0.95, value: 0.42 },
              { position: 1.8, value: 0.1 },
            ],
            rArmRotX: [
              { position: 0, value: 0.1 },
              { position: 0.55, value: 0.58 },
              { position: 0.95, value: -0.52 },
              { position: 1.8, value: 0.1 },
            ],
            lArmRotZ: [{ position: 0, value: 0.36 }, { position: 1.8, value: 0.36 }],
            rArmRotZ: [{ position: 0, value: -0.34 }, { position: 1.8, value: -0.34 }],
            lLegRotX: [{ position: 0, value: -0.08 }, { position: 1.8, value: -0.08 }],
            rLegRotX: [
              { position: 0, value: 0 },
              { position: 0.55, value: 0.78 },
              { position: 0.95, value: -0.92 },
              { position: 1.8, value: 0 },
            ],
            ballVisible: [{ position: 0, value: 1 }, { position: 1.8, value: 1 }],
            ballX: [{ position: 0, value: 0.12 }, { position: 1.8, value: 0.12 }],
            ballZ: [
              { position: 0, value: 0.36 },
              { position: 0.9, value: 0.36 },
              { position: 1.25, value: 1.05 },
              { position: 1.8, value: 0.36 },
            ],
          }),
        },
      },
    },

    // 7. Animation joueur : célébration (bras levés, impulsion joyeuse)
    Player_celebrate: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.6,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Pose: buildObjectTracks('Pose', {
            rootY: [
              { position: 0, value: 0 },
              { position: 0.4, value: 0.085 },
              { position: 0.8, value: 0 },
              { position: 1.2, value: 0.075 },
              { position: 1.6, value: 0 },
            ],
            torsoRotX: [
              { position: 0, value: -0.06 },
              { position: 0.8, value: -0.11 },
              { position: 1.6, value: -0.06 },
            ],
            torsoRotY: [
              { position: 0, value: -0.08 },
              { position: 0.8, value: 0.08 },
              { position: 1.6, value: -0.08 },
            ],
            headRotY: [
              { position: 0, value: 0.04 },
              { position: 0.8, value: -0.04 },
              { position: 1.6, value: 0.04 },
            ],
            headRotX: [{ position: 0, value: -0.14 }, { position: 1.6, value: -0.14 }],
            braidsRotZ: [
              { position: 0, value: -0.04 },
              { position: 0.8, value: 0.04 },
              { position: 1.6, value: -0.04 },
            ],
            braidsRotX: [
              { position: 0, value: -0.1 },
              { position: 0.4, value: -0.16 },
              { position: 0.8, value: -0.1 },
              { position: 1.2, value: -0.15 },
              { position: 1.6, value: -0.1 },
            ],
            lArmRotX: [
              { position: 0, value: -2.35 },
              { position: 0.8, value: -2.55 },
              { position: 1.6, value: -2.35 },
            ],
            rArmRotX: [
              { position: 0, value: -2.55 },
              { position: 0.8, value: -2.35 },
              { position: 1.6, value: -2.55 },
            ],
            lArmRotZ: [{ position: 0, value: 0.30 }, { position: 1.6, value: 0.30 }],
            rArmRotZ: [{ position: 0, value: -0.30 }, { position: 1.6, value: -0.30 }],
            lLegRotX: [
              { position: 0, value: -0.10 },
              { position: 0.8, value: 0.10 },
              { position: 1.6, value: -0.10 },
            ],
            rLegRotX: [
              { position: 0, value: 0.10 },
              { position: 0.8, value: -0.10 },
              { position: 1.6, value: 0.10 },
            ],
            ballVisible: [{ position: 0, value: 0 }, { position: 1.6, value: 0 }],
            ballX: [{ position: 0, value: 0 }, { position: 1.6, value: 0 }],
            ballZ: [{ position: 0, value: 0.34 }, { position: 1.6, value: 0.34 }],
          }),
        },
      },
    },
    // 8. Montée de la note d'après-match (0 -> note sur 1,8 s)
    PostMatchRating: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 1.8,
        type: 'PositionalSequence' as const,
        tracksByObject: {
          Counter: buildObjectTracks('Counter', {
            factor: [
              { position: 0, value: 0, handles: [0.16, 1, 0.3, 1] },
              { position: 1.5, value: 1 },
            ],
            pulseScale: [
              { position: 0, value: 0.78, handles: [0.22, 1, 0.36, 1] },
              { position: 1.35, value: 1.06 },
              { position: 1.65, value: 1.0 },
            ],
          }),
        },
      },
    },
  },
};
