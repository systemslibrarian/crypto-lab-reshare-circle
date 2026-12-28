import { describe, expect, it } from 'vitest';

import fixture from '../../python/fixtures/committees.json';
import { createPatientAttackerGame, drawCommittees, readCommittee, runCommittee, type Committee } from './patient-attacker';

/** Committees with answers worked out by hand. The Python kit reproduces the same file. */
const byHand = fixture.committees as readonly { why: string; committee: Committee; reconstructed: boolean }[];
const six = byHand.slice(0, 6).map((one) => one.committee);

/** A student's program, written again here from the rules of the game. */
const judge = (committees: readonly Committee[], seesTheResharing = true): boolean[] =>
  committees.map(({ threshold, epochs, reshared_after, thefts }) => {
    let held = new Set<string>();
    let lost = false;
    for (let epoch = 1; epoch <= epochs; epoch += 1) {
      for (const theft of thefts) if (theft.epoch === epoch) held.add(theft.custodian);
      lost ||= held.size >= threshold;
      if (seesTheResharing && reshared_after.includes(epoch)) held = new Set();
    }
    return lost;
  });

describe('Patient attacker Challenge', () => {
  it('reproduces every committee that was worked out by hand, with real shares', async () => {
    expect(byHand).toHaveLength(8);
    for (const { why, committee, reconstructed } of byHand) {
      expect((await runCommittee(committee)).answer, why).toBe(reconstructed);
      expect(readCommittee(committee).right, why).toBe(reconstructed);
    }
  });

  it('gives the program the committees and nothing about the outcome', async () => {
    expect(await createPatientAttackerGame(six).oracles.info!(null)).toEqual({ committees: six });
  });

  it('is won in fresh games by watching the resharings, and never by ignoring them', async () => {
    for (let trial = 0; trial < 3; trial += 1) {
      const committees = drawCommittees();
      const game = createPatientAttackerGame(committees);
      const info = await game.oracles.info!(null) as unknown as { committees: Committee[] };
      expect(await game.finish(game.parseResult(judge(info.committees)))).toMatchObject({ won: true, title: 'All 6 predictions are right' });
      const careless = createPatientAttackerGame(committees);
      const lost = await careless.finish(careless.parseResult(judge(info.committees, false)));
      expect(lost.won).toBe(false);
      expect(lost.detail).toMatch(/^Your program predicted that the attacker can reconstruct the secret\. In C[1-6], the attacker holds shares of \d custodians, but no more than \d of them/);
    }
  });

  it('draws all 50 lists of answers, and all three careless rules fail every time', () => {
    const lists = new Set<string>();
    for (let draw = 0; draw < 1500; draw += 1) {
      const committees = drawCommittees();
      const readings = committees.map(readCommittee);
      const right = readings.map((one) => one.right);
      const lost = right.filter(Boolean).length;
      expect(lost >= 2 && lost <= 4).toBe(true);
      for (const reader of Object.keys(readings[0]!.careless)) expect(readings.map((one) => one.careless[reader]), reader).not.toEqual(right);
      lists.add(right.join());
    }
    // Each list is missing after 1,500 draws with a chance of about 1 in 14 million million.
    expect(lists.size).toBe(50);
  });

  it('says which shares fitted together, or why there were too few', async () => {
    const whys = await Promise.all(six.map(async (one) => (await runCommittee(one)).why));
    expect(whys[0]).toBe('In C1, the shares of A from epoch 1, B from epoch 3 and C from epoch 5 lie on one polynomial, and they gave the secret of the public key.');
    expect(whys[1]).toBe('In C2, the attacker holds shares of 3 custodians, but no more than 1 of them lie on the same polynomial, and 3 are needed. Interpolation gave a value that does not match the public key.');
    expect(whys[5]).toBe('In C6, the attacker holds shares of only 2 different custodians, and 3 are needed.');
  });
});
