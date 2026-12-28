/**
 * Challenge game: which committees lose their secret to an attacker who is patient.
 *
 * Six committees hold a shared secret for several epochs. The attacker copies single shares, and
 * some committees reshare in between. The student predicts for each committee whether the attacker
 * can reconstruct the secret. Then the lab deals real shares, runs the epochs and lets the attacker
 * try, with its own field arithmetic, its own interpolation and its own public-key check.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';

import { addSubShares, matchesPublicKey, randomSecret, reconstruct, G, P, PARTY_LABELS, Q, type SharePoint } from '../reshare/reshare';
import { evalPoly, generateShares, randomBigInt } from '../reuse/shamir-math';
import { modPow } from '../reuse/vss';
import { createScenarioGame, drawAnswers, pick, randomBelow, yesOrNo, type Outcome } from './scenario-game';

const NAMES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] as const;
/** At least this many committees lose the secret, and at least this many keep it. */
const LEAST = 2;
/** Threshold and number of custodians. */
const SCHEMES = [[2, 4], [3, 4], [3, 5], [3, 6], [4, 5], [4, 6]] as const;

export interface Theft { readonly epoch: number; readonly custodian: string }
export interface Committee {
  readonly name: string;
  readonly threshold: number;
  readonly custodians: readonly string[];
  readonly epochs: number;
  /** The committee reshares after these epochs. Empty: never. */
  readonly reshared_after: readonly number[];
  readonly thefts: readonly Theft[];
}

export const rules = yesOrNo({
  exercise: 'patient-attacker',
  noun: 'committee',
  shape: 'True if the attacker can reconstruct the secret, False if not.',
  yes: 'that the attacker can reconstruct the secret',
  no: 'that the attacker cannot reconstruct it',
});

function largest(thefts: readonly Theft[], key: (theft: Theft) => string | number, different = true): number {
  const groups = new Map<string | number, string[]>();
  for (const theft of thefts) groups.set(key(theft), [...(groups.get(key(theft)) ?? []), theft.custodian]);
  return Math.max(...[...groups.values()].map((names) => (different ? new Set(names).size : names.length)));
}

/** On paper: can the attacker reconstruct? Then the same question for three careless readers. */
export function readCommittee({ threshold, reshared_after, thefts }: Committee): { right: boolean; careless: Readonly<Record<string, boolean>> } {
  const polynomial = (theft: Theft) => reshared_after.filter((turn) => turn < theft.epoch).length;
  return {
    right: largest(thefts, polynomial) >= threshold,
    careless: {
      ignoresTheResharing: largest(thefts, () => 'all') >= threshold,
      countsCopies: largest(thefts, polynomial, false) >= threshold,
      thinksEveryEpochReshares: largest(thefts, (theft) => theft.epoch) >= threshold,
    },
  };
}

/* ---------- Drawing the committees ---------- */

function drawCommittee(name: string, answer: boolean): Committee {
  for (;;) {
    const [threshold, size] = pick(SCHEMES);
    const custodians = PARTY_LABELS.slice(0, size);
    const epochs = 4 + randomBelow(3);
    const turns = Array.from({ length: epochs - 1 }, (_, place) => place + 1);
    const reshared_after = randomBelow(3) === 0 ? [] : turns.filter(() => randomBelow(5) < 2);
    const wanted = threshold + randomBelow(4);
    const chosen = new Set<number>();
    while (chosen.size < wanted) chosen.add(randomBelow(epochs * size));
    const thefts = [...chosen].sort((a, b) => a - b).map((place) => ({ epoch: 1 + Math.floor(place / size), custodian: custodians[place % size]! }));
    const committee = { name, threshold, custodians, epochs, reshared_after, thefts };
    if (readCommittee(committee).right === answer) return committee;
  }
}

/** Draw the answers first, then committees that have them and that catch the three careless readers. */
export function drawCommittees(): Committee[] {
  const answers = drawAnswers(NAMES.length, LEAST);
  for (;;) {
    const committees = NAMES.map((name, place) => drawCommittee(name, answers[place]!));
    const neverReshared = committees.filter((one) => one.reshared_after.length === 0).length;
    const readings = committees.map(readCommittee);
    const caught = Object.keys(readings[0]!.careless).every((reader) => readings.some((one) => one.careless[reader] !== one.right));
    if (neverReshared >= 1 && neverReshared <= 3 && caught) return committees;
  }
}

/* ---------- Running one committee ---------- */

/** Every custodian deals a random polynomial with the value 0 at 0, and all points are added to the shares. */
async function reshare(shares: bigint[], threshold: number): Promise<bigint[]> {
  const dealings = [];
  for (let dealer = 0; dealer < shares.length; dealer += 1) {
    const poly = [0n];
    for (let k = 1; k < threshold; k += 1) poly.push(await randomBigInt(k === threshold - 1 ? 1n : 0n, Q - 1n));
    dealings.push({ subShares: shares.map((_, place) => evalPoly(poly, BigInt(place + 1), Q)) });
  }
  return addSubShares(shares, dealings, Q);
}

interface Copy extends Theft { readonly sharings: number; readonly point: SharePoint }

/** The attack of Exhibit 3: begin with the largest set of copies between two resharings and fill it up. */
function chooseCopies(loot: readonly Copy[], threshold: number): { readonly used: Copy[]; readonly fitting: number } {
  const groups = new Map<number, Map<string, Copy>>();
  for (const copy of loot) {
    const group = groups.get(copy.sharings) ?? new Map<string, Copy>();
    if (!group.has(copy.custodian)) group.set(copy.custodian, copy);
    groups.set(copy.sharings, group);
  }
  const best = [...groups.values()].sort((a, b) => b.size - a.size)[0]!;
  const used = new Map(best);
  for (const copy of loot) if (used.size < threshold && !used.has(copy.custodian)) used.set(copy.custodian, copy);
  return { used: [...used.values()].slice(0, threshold), fitting: best.size };
}

const inWords = (items: readonly string[]) => (items.length < 2 ? items.join() : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

export async function runCommittee({ name, threshold, custodians, epochs, reshared_after, thefts }: Committee): Promise<Outcome<boolean>> {
  const secret = await randomSecret();
  const publicKey = modPow(G, secret, P);
  let shares = (await generateShares(secret, threshold, custodians.length, Q)).shares.map((share) => share.y);
  let sharings = 0;
  const loot: Copy[] = [];
  for (let epoch = 1; epoch <= epochs; epoch += 1) {
    for (const theft of thefts) {
      const place = custodians.indexOf(theft.custodian);
      if (theft.epoch === epoch) loot.push({ ...theft, sharings, point: { x: BigInt(place + 1), y: shares[place]! } });
    }
    if (reshared_after.includes(epoch)) {
      shares = await reshare(shares, threshold);
      sharings += 1;
    }
  }
  const { used, fitting } = chooseCopies(loot, threshold);
  const answer = matchesPublicKey(reconstruct(used.map((copy) => copy.point)), publicKey);
  const holders = [...new Set(loot.map((copy) => copy.custodian))].sort();
  let why: string;
  if (answer) {
    why = `In ${name}, the shares of ${inWords(used.map((copy) => `${copy.custodian} from epoch ${copy.epoch}`))} lie on one polynomial, and they gave the secret of the public key.`;
  } else if (holders.length < threshold) {
    why = `In ${name}, the attacker holds shares of only ${holders.length} different ${holders.length === 1 ? 'custodian' : 'custodians'}, and ${threshold} are needed.`;
  } else {
    why = `In ${name}, the attacker holds shares of ${holders.length} custodians, but no more than ${fitting} of them lie on the same polynomial, and ${threshold} are needed. Interpolation gave a value that does not match the public key.`;
  }
  return { answer, why, evidence: { used: used.map((copy) => `${copy.custodian}@${copy.epoch}`), largest_group: fitting, matches_public_key: answer } };
}

/** Numbers of 2,048 bits take a moment, so the page gets a turn between two committees. */
async function runAll(committees: readonly Committee[]): Promise<Outcome<boolean>[]> {
  const outcomes: Outcome<boolean>[] = [];
  for (const committee of committees) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    outcomes.push(await runCommittee(committee));
  }
  return outcomes;
}

/** One fresh game for the browser Challenge. */
export function createPatientAttackerGame(committees: readonly Committee[] = drawCommittees()): StudentGame<boolean[]> {
  return createScenarioGame(rules, {
    info: {
      committees: committees.map((one) => ({
        ...one,
        custodians: [...one.custodians],
        reshared_after: [...one.reshared_after],
        thefts: one.thefts.map((theft) => ({ ...theft })),
      })),
    },
    names: committees.map((one) => `committee ${one.name}`),
    run: () => runAll(committees),
  });
}
