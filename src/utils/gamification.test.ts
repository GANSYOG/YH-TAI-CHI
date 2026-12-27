import { describe, expect, it } from 'vitest';
import { CANONICAL_MOVEMENTS } from '../data/movements';
import { POSE_TRACKS, samplePoseTrack } from '../three/poseTracks';
import {
  buildGuidedSessionPlan,
  calculateSessionXp,
  computeMasteryPercent,
  computeStreaksFromSessions,
  evaluateBadges,
  getLevelInfo,
} from './gamification';
import type { PracticeSession } from '../types';

describe('Yang Style 24 Form curriculum & 3D pose integrity', () => {
  it('contains all 24 properly sequenced Yang Style movements', () => {
    const yang = CANONICAL_MOVEMENTS.filter((m) => m.track === 'yang24').sort(
      (a, b) => a.sequenceNumber - b.sequenceNumber
    );
    expect(yang).toHaveLength(24);
    expect(yang.map((m) => m.sequenceNumber)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
    expect(yang[0].name).toBe('Commencing Form');
    expect(yang[23].name).toBe('Closing Form');
  });

  it('every movement maps to a valid rigged 3D pose track and has complete metadata', () => {
    for (const m of CANONICAL_MOVEMENTS) {
      expect(POSE_TRACKS[m.poseKey]).toBeDefined();
      expect(m.steps.length).toBeGreaterThanOrEqual(4);
      expect(m.breathingCues.length).toBeGreaterThanOrEqual(2);
      expect(m.commonMistakes.length).toBeGreaterThanOrEqual(2);
      expect(m.benefits.length).toBeGreaterThanOrEqual(2);
      const pose = samplePoseTrack(m.poseKey, 0.42);
      expect(pose.leftWeight).toBeGreaterThanOrEqual(0);
      expect(pose.leftWeight).toBeLessThanOrEqual(1);
    }
  });
});

describe('Verified gamification & guided session calculations', () => {
  it('awards 0 XP for sessions under 30 active seconds and real XP for verified sessions', () => {
    expect(calculateSessionXp(15, 2, 'studio')).toBe(0);
    expect(calculateSessionXp(60, 1, 'studio')).toBe(14);
    expect(calculateSessionXp(1800, 6, 'guided')).toBe(289);
  });

  it('computes consecutive daily streaks accurately from verified session dates', () => {
    const mkSession = (dateKey: string): PracticeSession => ({
      ownerId: 'u1',
      mode: 'guided',
      goal: 'learn_yang24',
      targetMinutes: 15,
      durationSeconds: 900,
      movementIds: ['yang-01'],
      xpEarned: 120,
      dateKey,
      completedAt: `${dateKey}T08:00:00Z`,
    });

    const streaks = computeStreaksFromSessions(
      [mkSession('2026-12-25'), mkSession('2026-12-26'), mkSession('2026-12-27')],
      '2026-12-27'
    );
    expect(streaks.currentStreak).toBe(3);
    expect(streaks.longestStreak).toBe(3);
    expect(streaks.uniquePracticeDays).toBe(3);
  });

  it('scales guided sessions proportionally across 10, 15, 30, 45, and 60 minute durations', () => {
    const plan30 = buildGuidedSessionPlan(30, 'learn_yang24');
    expect(plan30).toHaveLength(6);
    expect(plan30.map((p) => p.durationSeconds / 60)).toEqual([3, 5, 7, 10, 3, 2]);

    const plan60 = buildGuidedSessionPlan(60, 'improve_balance');
    expect(plan60.reduce((sum, p) => sum + p.durationSeconds, 0)).toBe(3600);
  });

  it('calculates levels, mastery, and badges deterministically', () => {
    expect(getLevelInfo(0).level).toBe(1);
    expect(getLevelInfo(450).title).toBe('Flowing Practitioner');
    expect(computeMasteryPercent(5, 800)).toBe(100);

    const badges = evaluateBadges([], {}, { currentStreak: 0, longestStreak: 0, uniquePracticeDays: 0 });
    expect(badges.every((b) => !b.earned)).toBe(true);
  });
});
