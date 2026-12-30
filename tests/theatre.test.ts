import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DISSOLVE_SCHEMA,
  getCachedSheet,
  getPlayerPoseDuration,
  getYanTheatreProject,
  HERO_CAMERA_SCHEMA,
  HERO_RATING_SCHEMA,
  PLAYER_POSE_SCHEMA,
} from '../src/lib/theatre/project';
import { THEATRE_PROJECT_STATE } from '../src/lib/theatre/state';

describe('Architecture Theatre.js Core', () => {
  it('définit toutes les sheets officielles avec definitionVersion 0.4.0', () => {
    assert.equal(THEATRE_PROJECT_STATE.definitionVersion, '0.4.0');
    const sheets: string[] = Object.keys(THEATRE_PROJECT_STATE.sheetsById);
    for (const expected of [
      'HeroSplit',
      'KitShowcase',
      'JerseyDissolve',
      'Player_idle',
      'Player_dribble',
      'Player_shoot',
      'Player_celebrate',
    ]) {
      assert.ok(sheets.includes(expected), `Sheet manquante : ${expected}`);
    }
  });

  it('retourne les bonnes durées de séquence joueur', () => {
    assert.equal(getPlayerPoseDuration('idle'), 4.0);
    assert.equal(getPlayerPoseDuration('dribble'), 1.2);
    assert.equal(getPlayerPoseDuration('shoot'), 1.8);
    assert.equal(getPlayerPoseDuration('celebrate'), 1.6);
  });

  it('charge le projet Theatre.js, les objets et déclenche onValuesChange', () => {
    const project = getYanTheatreProject();
    assert.equal(project.address.projectId, 'Yan Diomande 3D');

    const heroSheet = getCachedSheet('HeroSplit');
    const camObj = heroSheet.object('Camera', HERO_CAMERA_SCHEMA, { reconfigure: true });
    const ratingObj = heroSheet.object('RatingReveal', HERO_RATING_SCHEMA, { reconfigure: true });

    let camZ: number | null = null;
    const unsub1 = camObj.onValuesChange((v) => {
      camZ = v.introOffsetZ;
    });
    assert.equal(typeof camZ, 'number');
    unsub1();

    let ratingScale: number | null = null;
    const unsub2 = ratingObj.onValuesChange((v) => {
      ratingScale = v.scale;
    });
    assert.equal(typeof ratingScale, 'number');
    unsub2();

    const dissolveSheet = getCachedSheet('JerseyDissolve');
    const dissolveObj = dissolveSheet.object('Dissolve', DISSOLVE_SCHEMA, { reconfigure: true });
    let progressVal: number | null = null;
    const unsub3 = dissolveObj.onValuesChange((v) => {
      progressVal = v.progress;
    });
    assert.equal(typeof progressVal, 'number');
    unsub3();

    const idleSheet = getCachedSheet('Player_idle');
    const poseObj = idleSheet.object('Pose', PLAYER_POSE_SCHEMA, { reconfigure: true });
    let receivedPose = false;
    const unsub4 = poseObj.onValuesChange(() => {
      receivedPose = true;
    });
    assert.equal(receivedPose, true);
    unsub4();
  });
});
