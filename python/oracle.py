"""The Reshare Circle game: six committees, a patient attacker, and six predictions.

Your job is to predict for each committee whether the attacker can reconstruct the secret.

This file is a separate Python version of the game on the page. The page uses the 2048-bit group of
RFC 3526. This kit uses a prime of 256 bits, so that it can try every choice of stolen shares. The
sharing, the resharing and the check against the public key follow the same steps.
"""

import secrets
from itertools import combinations, product

from labkit.scenario import Game, Outcome, Round, draw_answers, yes_or_no

EXERCISES = ("patient-attacker",)
COMMITTEES = ["C1", "C2", "C3", "C4", "C5", "C6"]
LEAST = 2  # at least this many committees lose the secret, and at least this many keep it
LABELS = "ABCDEF"
SCHEMES = [(2, 4), (3, 4), (3, 5), (3, 6), (4, 5), (4, 6)]  # (threshold, number of custodians)

RULES = yes_or_no("committee", "True if the attacker can reconstruct the secret, False if not.",
                  "that the attacker can reconstruct the secret", "that the attacker cannot reconstruct it")

# P = 2Q + 1 is the largest prime below 2^256 for which Q is prime too. G = 4 has order Q.
P = 2**256 - 36113
Q = (P - 1) // 2
G = 4


# ---------- Sharing and resharing ----------

def deal(constant, threshold, custodians):
    """Points 1, 2, 3, ... of a random polynomial with this value at 0. The top coefficient is not 0."""
    poly = [constant] + [secrets.randbelow(Q) for _ in range(threshold - 2)] + [secrets.randbelow(Q - 1) + 1]
    return [sum(a * pow(x, k, Q) for k, a in enumerate(poly)) % Q for x in range(1, custodians + 1)]


def reshare(shares, threshold):
    """Every custodian deals a random polynomial with the value 0 at 0. All points are added to the shares."""
    updates = [deal(0, threshold, len(shares)) for _ in shares]
    return [(share + sum(points)) % Q for share, points in zip(shares, zip(*updates))]


def reconstruct(points):
    """Lagrange interpolation at 0. `points` are pairs (place of the custodian, share)."""
    result = 0
    for x, y in points:
        for other, _ in points:
            if other != x:
                y = y * other * pow(other - x, -1, Q) % Q
        result += y
    return result % Q


# ---------- Drawing the committees ----------

def read_committee(committee):
    """On paper: can the attacker reconstruct? Then the same question for three careless readers."""
    turns, need = committee["reshared_after"], committee["threshold"]
    by_polynomial, by_epoch = {}, {}
    for theft in committee["thefts"]:
        dealt = sum(turn < theft["epoch"] for turn in turns)  # how often the shares were changed before
        by_polynomial.setdefault(dealt, []).append(theft["custodian"])
        by_epoch.setdefault(theft["epoch"], set()).add(theft["custodian"])
    return (max(len(set(names)) for names in by_polynomial.values()) >= need,
            len({theft["custodian"] for theft in committee["thefts"]}) >= need,  # ignores the resharing
            max(len(names) for names in by_polynomial.values()) >= need,         # counts copies, not custodians
            max(len(names) for names in by_epoch.values()) >= need)              # thinks that every new epoch reshares


def _random_committee(name):
    threshold, custodians = secrets.choice(SCHEMES)
    epochs = 4 + secrets.randbelow(3)
    turns = [] if secrets.randbelow(3) == 0 else [epoch for epoch in range(1, epochs) if secrets.randbelow(5) < 2]
    places = [(epoch, label) for epoch in range(1, epochs + 1) for label in LABELS[:custodians]]
    chosen = set()
    while len(chosen) < threshold + secrets.randbelow(4):
        chosen.add(secrets.choice(places))
    return {"name": name, "threshold": threshold, "custodians": list(LABELS[:custodians]), "epochs": epochs,
            "reshared_after": turns, "thefts": [{"epoch": epoch, "custodian": label} for epoch, label in sorted(chosen)]}


def draw_committees():
    """Draw the answers first, then committees that have them and that catch the three careless readers."""
    answers = draw_answers(len(COMMITTEES), LEAST)
    while True:
        committees = []
        for name, answer in zip(COMMITTEES, answers):
            committee = _random_committee(name)
            while read_committee(committee)[0] != answer:
                committee = _random_committee(name)
            committees.append(committee)
        readings = [read_committee(committee) for committee in committees]
        never_reshared = sum(not committee["reshared_after"] for committee in committees)
        if 1 <= never_reshared <= 3 and all(any(one[reader] != one[0] for one in readings) for reader in (1, 2, 3)):
            return committees


# ---------- Running it ----------

def attack(committee):
    """Run the committee with real shares, then let the attacker try every choice of what it copied."""
    need, names = committee["threshold"], committee["custodians"]
    secret = secrets.randbelow(Q - 1) + 1
    public_key = pow(G, secret, P)
    shares, loot = deal(secret, need, len(names)), {}
    for epoch in range(1, committee["epochs"] + 1):
        for theft in committee["thefts"]:
            if theft["epoch"] == epoch:
                loot.setdefault(theft["custodian"], []).append((epoch, shares[names.index(theft["custodian"])]))
        if epoch in committee["reshared_after"]:
            shares = reshare(shares, need)

    copies = sum(map(len, loot.values()))
    tried = 0
    for group in combinations(sorted(loot), min(need, len(loot))):
        for choice in product(*(loot[label] for label in group)):
            tried += 1
            value = reconstruct([(names.index(label) + 1, share) for label, (_, share) in zip(group, choice)])
            if pow(G, value, P) == public_key:
                used = ", ".join(f"{label} from epoch {epoch}" for label, (epoch, _) in zip(group, choice))
                return Outcome(True, f"In {committee['name']}, the shares {used} gave the secret of the public key.")
    if len(loot) < need:
        return Outcome(False, f"In {committee['name']}, the custodians who lost a share are {', '.join(sorted(loot))}. "
                              f"That is {len(loot)}, and {need} are needed.")
    return Outcome(False, f"In {committee['name']}, the attacker holds {copies} copies, but none of the {tried} ways to "
                          f"choose {need} different custodians gave the secret of the public key.")


def create_game(exercise, committees=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    committees = committees or draw_committees()
    return Game(RULES, Round({"committees": committees}, [f"committee {one['name']}" for one in committees],
                             lambda: [attack(one) for one in committees]))
