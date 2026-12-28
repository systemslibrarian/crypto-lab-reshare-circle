# Reshare Circle — crypto-lab

[![GitHub Pages](https://img.shields.io/badge/demo-live-brightgreen)](https://systemslibrarian.github.io/crypto-lab-reshare-circle/)

> Threshold shares refreshed into a new epoch — the public key unchanged, with no protocol-level reconstruction and no pooling partial shares across epochs.

## What It Is

An interactive browser demo of **proactive secret sharing** — the HJKY share-refresh protocol (Herzberg, Jarecki, Krawczyk, Yung, [*"Proactive Secret Sharing, or: How to Cope with Perpetual Leakage"*](https://doi.org/10.1007/3-540-44750-4_27), CRYPTO 1995) plus share redistribution to a new committee.

The problem it teaches: a *t*-of-*n* threshold scheme defends a moment in time, but keys live for years. A **mobile adversary** doesn't need *t* break-ins at once — one custodian this year, another next year, and the quorum is quietly theirs. Proactive resharing resets that clock: on a schedule, every party deals a random polynomial with **zero constant term**, sub-shares are exchanged and Feldman-verified, and each party adds what it received to its share. The sharing is re-randomized while the secret f(0) — and its public key Y = g^s — provably cannot move. Each individual share is overwhelmingly likely, but not mathematically guaranteed, to have a different numeric value because the aggregate update can evaluate to zero at a particular point.

The primitives are real and **consumed from sibling labs, not reimplemented**:

- **Shamir secret sharing over Z_q** — polynomial evaluation, Lagrange interpolation, rejection-sampled randomness — copied verbatim from [crypto-lab-shamir-gate](https://github.com/systemslibrarian/crypto-lab-shamir-gate) (`src/reuse/shamir-math.ts`).
- **The RFC 3526 group 14 prime** (2048 bits). The RFC specifies generator 2. This lab uses its square, g = 4, for the order-q subgroup. These parameters and **Feldman VSS commitments/verification** — copied verbatim from [crypto-lab-vss-gate](https://github.com/systemslibrarian/crypto-lab-vss-gate) (`src/reuse/vss.ts`, with `export` added to three originally-private helpers).
- The **HJKY resharing layer** on top (`src/reshare/reshare.ts`) is this lab's own hand-rolled, inspectable teaching code.

**What's real vs simulated:** all field and group arithmetic, all dealings, all Feldman checks, and all audit-view reconstructions run genuinely in your browser (BigInt, `crypto.getRandomValues`). The refresh protocol itself never reconstructs the secret, but this teaching page deliberately does so in tab memory to compare epochs. What's simulated is the *world around* the committee: all five parties live in one browser tab, so private channels, broadcast and epoch clocks are simulated. The tab retains old shares for comparison. Panel 2's step-through additionally runs the identical equations over a small labelled field, GF(1019), purely so the numbers fit on screen.

**What it does NOT prove:** that proactive resharing survives a real network (no asynchrony, no Byzantine agreement, no complaint rounds are modeled); that erasure happens (the guarantee collapses if old shares aren't destroyed); or that a breach reaching *t* shares *within one epoch* can be undone — it can't. Feldman commitments reveal g^(a_k), so share secrecy here is computational (discrete log), not information-theoretic.

**Not production crypto — a teaching demo.** Key material is generated per visit and lives only in tab memory.

## Exhibits

1. **Turn the epoch** — the headline. One click runs a full verified HJKY refresh in the real 2048-bit group: 5 zero-commitment checks (D₀ = 1), 25 Feldman sub-share checks, then a side-by-side audit showing which share values changed while the reconstructed secret is byte-identical and the public key never moved. The full dealing matrix is one `<details>` away.
2. **The whole trick** — a 4-step animated walkthrough of *why* a polynomial pinned to zero at x = 0 moves the displayed shares but not the secret, over the labelled small field GF(1019) (2-of-3, re-rollable numbers). An honest plot draws the share points, the update polynomial visibly pinned to the origin, every displayed point's +Δ(x) jump with x = 0 unmoved, and finally the mixed-epoch chord landing on deterministic garbage; the table beside it carries the same numbers.
3. **The mobile adversary** — plan the theft campaign yourself in a custodian × epoch grid (default: A@1, B@3, C@5), then run five epochs with and without resharing. Without: the loot interpolates to the private scalar and **g^v = Y says MATCH — rendered as BREACH**, because the verdict and the math are separate indicators. With: cross-epoch interpolation is checked against Y and, absent a same-epoch quorum, is overwhelmingly likely not to match. The simulator prioritizes any complete same-epoch quorum — so putting all three thefts inside one epoch defeats resharing, and the demo says so honestly instead of pretending otherwise.
4. **Break it yourself** — a checkbox grid of every share from every epoch this page has produced. Pick any three, hit reconstruct: real Lagrange, real public-key check, no guard rails. Mixed epochs are expected not to match Y; a same-epoch quorum recovers by design; duplicate custodians fail closed with the division-by-zero explanation.
5. **The dealer who lies** — make party C deal δ(0) = 7 instead of 0. Its sub-shares all pass the Feldman check (they honestly match the committed polynomial!) and only the D₀ = 1 check catches the lie. The "if nobody checked" counterfactual is computed, not asserted: the secret shifts by exactly +7 and the public key silently becomes Y·g⁷ — the forged-but-accepted ALARM state.
6. **Rotate the committee** — redistribute 3-of-5 into 4-of-7: a quorum of three old custodians deal their *shares* (never the secret) into fresh degree-3 polynomials; the new seven verify each D₀ against the old public commitments and combine with public Lagrange weights. The audit reconstructs the same secret from four new shares and, separately, from three retained shares of one old epoch. The public key stays the same. Retiring the old committee requires secure erasure.
7. **[Challenge](https://systemslibrarian.github.io/crypto-lab-reshare-circle/#challenge)** — write a Python program that predicts which committees lose their secret to the attacker of Exhibit 3, then let the lab run them.

## When to Use It

- **Use proactive resharing** when a threshold secret must outlive the assumption that any fixed set of share-holders stays honest and uncompromised — long-lived custody keys, root CAs, foundation cold keys, validator withdrawal keys.
- **Use redistribution** when operators join, leave, or the threshold itself must change without a key ceremony that reassembles the secret.
- **Do NOT use this code** for real custody: it is a single-tab teaching demo with no network, no erasure enforcement, no Byzantine fault handling, and no side-channel hardening. Use audited MPC/threshold libraries and their operational playbooks.
- Do NOT reach for resharing to fix a breach that already collected *t* same-epoch shares — nothing can; the key is gone. Resharing is prevention, not revocation.

## Live Demo

**[systemslibrarian.github.io/crypto-lab-reshare-circle](https://systemslibrarian.github.io/crypto-lab-reshare-circle/)**

Advance epochs and watch the compare table; run the mobile adversary both ways; mix epochs in the break-it grid; make a dealer cheat and watch the commitment check catch it; rotate the committee to 4-of-7.

## Challenge: The Patient Attacker

The [Challenge panel](https://systemslibrarian.github.io/crypto-lab-reshare-circle/#challenge) lets students write and run Python in the page. It has one exercise, at advanced level.

| The program receives | It must return |
| --- | --- |
| six committees, each with its threshold, the epochs after which it reshared, and the shares that an attacker copied | a list of six answers: `True` if the attacker can reconstruct the secret of that committee, and `False` if not |

A game is won only when all answers agree with the lab. The lab computes no outcome before it has the answers. It then deals real shares over the 2,048-bit group, runs every epoch, and lets the attacker of Exhibit 3 interpolate and check the result against the public key. The commitment checks of Exhibits 1 and 5 are left out here, because they are slow and do not change which shares fit together.

| Program | Predicted wins | Why |
| --- | --- | --- |
| The worked solution | every game | Copies fit together when no resharing lies between them. The secret is lost when such a group has enough different custodians. |
| The starter, which answers `False` for everything | none | In every game at least two secrets are lost. |
| A program that ignores the resharing | none | In every game a resharing saved at least one committee. |
| The best guess without the facts | 1 in 50 | The answers are drawn first, and the 50 possible lists are equally likely. |

The page counts wins over 10 to 20 fresh games and shows the success rate with a 95% interval. An exception, a wrong return type or a timeout stops the run as an error and is never counted as a win. The result assumes that the custodians really delete their old shares.

The rules of the game are in `src/challenge/patient-attacker.ts`. Python runs in the browser with Pyodide, which is served from this site and is loaded only after the first run.

**Python kit.** The panel links to `reshare-circle-python-kit.zip`, which plays the same game on your own computer. It needs Python 3.10 or newer and nothing else, so it works with a 256-bit prime and not with the 2,048-bit group. Its source is in [`python/`](python/), with its own [README](python/README.md).

## What Can Go Wrong

- **No resharing at all** — the mobile adversary's slow collection stays valid forever; three thefts years apart equal one clean quorum (exhibit 3).
- **Old shares not erased** — the epoch turn is cosmetic: the attacker's epoch-1 loot still lies on the epoch-1 polynomial, and enough of it reconstructs.
- **A dealer smuggles a nonzero constant term** — the secret silently shifts and the committee loses its own key (sabotage, not theft). The proactive-renewal protocol requires every update polynomial to have zero constant term, so the committee separately checks D₀ = 1; the Feldman equations then check that each sub-share matches the polynomial the dealer committed to (exhibit 5).
- **A tampered sub-share** — caught receiver-by-receiver by the Feldman check; the demo's tests pin this down per-index.
- **≥ t compromises within a single epoch** — outside the model; no refresh schedule saves you.
- **Trusting the interpolation output** — Lagrange always answers, confidently, even on garbage input. The only honest signal is the separate public-key check (exhibits 3 and 4).

## Where the Mechanism Fits

- **Long-lived threshold secrets** fit the original HJKY mobile-adversary model when parties can refresh within defined periods and securely erase previous shares.
- **Committee changes** can use redistribution to move from an old authorized quorum to a new committee and threshold without changing the public key (exhibit 6).
- **Production deployments need more than this algebra**: authenticated private channels, consistent broadcast, complaint and exclusion rules, durable epoch agreement, secure erasure, side-channel defenses, and a protocol-specific security proof. This lab does not claim that any named custody or wallet product uses this exact construction.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-reshare-circle.git
cd crypto-lab-reshare-circle
npm install
npm run dev        # dev server
npm test           # the Python kit's tests, then 60 unit tests incl. KATs (Vitest)
npm run build      # typecheck + production build
npm run test:a11y  # browser behavior + axe-core WCAG 2.1 A/AA gate (Playwright)
```

## Build & Verify

- **60 unit tests, all passing** (`npm test`): 11 for the Challenge, and 49 for the exhibits: `src/reuse/reuse.test.ts` (11) pins the consumed modules with KATs — Shamir vectors from shamir-gate's own suite, RFC 3526 group-14 vectors (2048-bit safe prime, Fermat checks, subgroup order) from vss-gate's — and `src/reshare/reshare.test.ts` (38) covers every-subset round-trips, refresh invariants, exact wire shapes and threshold degree, zero-update rejection, the valid single-share collision case, a fully hand-computed reshare KAT over GF(1019), exact cheat consequences (+c and Y·g^c), fail-closed malformed/duplicate/non-canonical inputs, membership change, and the mobile adversary in every honesty-critical regime.
- **Workflow policy has 7 executable controls** (`npm run test:workflow-controls`): repository code gets read-only permissions, publishing authority stays in no-checkout jobs, pull requests retain no Pages bundle, Node 22/24/26 all run unit/build controls, browser tests gate publishing and dependency merges, main deploys cannot be cancelled midway, and only gated patch/minor Dependabot updates can auto-merge.
- **Browser behavior and accessibility are gated in CI**: `npm run test:a11y` scans the production build with axe-core (WCAG 2.1 A/AA) after driving every exhibit, and the GitHub Pages deploy is blocked on failure.

The Challenge adds:

- 11 unit tests: scenarios worked out by hand and run with the lab's own code, the win and lose check, fresh scenarios, and every refused answer.
- 16 tests of the Python kit, which run with `npm test` and need only Python 3.10 or newer.
- 13 browser tests that run real Python in the page, with an axe check of the finished panel at three widths.
- `npm run test:challenge-mutations`, which makes 5 deliberate mistakes in the rules, one at a time, and requires a named test to fail for each. The record is `mutation-evidence-challenge.json`.

## Performance

The demo runs real 2048-bit modular exponentiation in BigInt: a fully verified epoch turn is ~35 group exponentiations plus 25 verification checks and takes a few seconds on commodity hardware. That cost is the honest price of "no simulated math" and is narrated in the UI status lines.

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Proactive secret-sharing construction.** Amir Herzberg, Stanisław Jarecki, Hugo Krawczyk, Moti Yung. Proactive Secret Sharing Or: How to Cope With Perpetual Leakage. Advances in Cryptology — CRYPTO ’95, 1995, pp. 339-352. [doi:10.1007/3-540-44750-4_27](https://doi.org/10.1007/3-540-44750-4_27). The original HJKY share-refresh protocol paper.
- **Threshold sharing construction.** Adi Shamir. How to share a secret. Communications of the ACM 22(11), 1979, pp. 612–613. [doi:10.1145/359168.359176](https://doi.org/10.1145/359168.359176). The original Shamir secret-sharing paper.
- **Verifiable sharing construction.** Torben Pryds Pedersen. Non-Interactive and Information-Theoretic Secure Verifiable Secret Sharing. Advances in Cryptology — CRYPTO ’91, 1992, pp. 129-140. [doi:10.1007/3-540-46766-1_9](https://doi.org/10.1007/3-540-46766-1_9). The Pedersen VSS proceedings paper, published in 1992 after CRYPTO ’91.
- **The share-verification layer.** Paul Feldman. A practical scheme for non-interactive verifiable secret sharing. 28th Annual Symposium on Foundations of Computer Science, pp. 427–438, 1987. [doi:10.1109/SFCS.1987.4](https://doi.org/10.1109/SFCS.1987.4). Feldman’s original non-interactive verifiable-sharing construction grounds the coefficient commitments and share checks used for each refresh dealing. It supplies the verification layer; the proactive refresh protocol is the separate Herzberg–Jarecki–Krawczyk–Yung reference above.
- **Origin of the mobile adversary.** Rafail Ostrovsky, Moti Yung. How to withstand mobile virus attacks (extended abstract). Proceedings of the Tenth Annual ACM Symposium on Principles of Distributed Computing (PODC ’91), 1991, pp. 51–59. [doi:10.1145/112600.112605](https://doi.org/10.1145/112600.112605). Introduces the adversary whose faults are not fixed but move through the network like a virus, the mobile adversary that Exhibit 3 lets you plan across custodians and epochs.
- **Attack on a proactive refresh scheme.** Stanisław Jarecki, Nitesh Saxena, Jeong Hyun Yi. An attack on the proactive RSA signature scheme in the URSA ad hoc network access control protocol. Proceedings of the 2nd ACM Workshop on Security of Ad Hoc and Sensor Networks (SASN ’04), 2004, pp. 1–9. [doi:10.1145/1029102.1029105](https://doi.org/10.1145/1029102.1029105). Shows group members who never exceed the allowed corruption threshold still recovering the whole shared RSA key over the scheme’s lifetime, by steering its threshold signing protocol so that the small pieces of key information it leaks add up: the slow collection of Exhibit 3, succeeding against a flawed proactive scheme.
- **Verifiable redistribution to a new committee.** Theodore M. Wong, Chenxi Wang, Jeannette M. Wing. Verifiable secret redistribution for archive systems. First International IEEE Security in Storage Workshop (SISW 2002), 2003, pp. 94–105. [doi:10.1109/SISW.2002.1183515](https://doi.org/10.1109/SISW.2002.1183515). Moves a sharing from an (m, n) to an (m′, n′) threshold scheme without reconstructing the secret and lets the new shareholders verify their shares, closing the gap through which faulty old shareholders could hand out invalid shares: the committee rotation of Exhibit 6.
- **Refresh over an asynchronous network.** Christian Cachin, Klaus Kursawe, Anna Lysyanskaya, Reto Strobl. Asynchronous verifiable secret sharing and proactive cryptosystems. Proceedings of the 9th ACM Conference on Computer and Communications Security (CCS ’02), 2002, pp. 88–97. [doi:10.1145/586110.586124](https://doi.org/10.1145/586110.586124). Gives the first practical verifiable secret sharing for asynchronous networks and a protocol for refreshing the shares of a discrete-log key there, the network setting that this lab’s single-tab simulation leaves out.

<!-- END GENERATED FURTHER READING -->

The page and this list share `src/reading.json`. Run `npm run reading:write` in the application directory after editing it; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.

## Related Demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Shamir Gate](https://systemslibrarian.github.io/crypto-lab-shamir-gate/)
- [VSS Gate](https://systemslibrarian.github.io/crypto-lab-vss-gate/)
- [GG20 Wallet](https://systemslibrarian.github.io/crypto-lab-gg20-wallet/)
- [Threshold Decrypt](https://systemslibrarian.github.io/crypto-lab-threshold-decrypt/)
- [FROST Threshold](https://systemslibrarian.github.io/crypto-lab-frost-threshold/)
- [Shamir vs FROST](https://systemslibrarian.github.io/crypto-lab-shamir-vs-frost/)

<!-- END GENERATED RELATED DEMOS -->
