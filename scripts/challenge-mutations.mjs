/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/patient-attacker.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "reproduces every committee that was worked out by hand, with real shares";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "is won only when every prediction is right", file: frame,
    before: "prediction === answer,",
    after: "prediction !== answer," },
  // The lab's own outcome.
  { name: "a resharing leaves the shares as they are", owner: byHand,
    before: "shares = await reshare(shares, threshold);",
    after: "shares = [...shares];" },
  { name: "only a copy from another resharing is tried", owner: byHand,
    before: "const best = [...groups.values()].sort((a, b) => b.size - a.size)[0]!",
    after: "const best = [...groups.values()].sort((a, b) => a.size - b.size)[0]!" },
  { name: "every copy is the first share", owner: byHand,
    before: "y: shares[place]! }",
    after: "y: shares[0]! }" },
];
