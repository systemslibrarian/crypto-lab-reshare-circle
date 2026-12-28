"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import unittest
from collections import Counter

from kit_checks import ROOT, FrameChecks, oracle, run_game

COMMITTEES = json.loads((ROOT / "fixtures" / "committees.json").read_text(encoding="utf-8"))["committees"]


class ReshareCircleTests(FrameChecks, unittest.TestCase):
    EXERCISE = "patient-attacker"
    SOLUTION = STARTER = "patient_attacker.py"
    # This program counts stolen custodians over all epochs, as if the committee had never reshared.
    CONTROL = ('sum(turn < theft["epoch"] for turn in committee["reshared_after"])', "0")
    WRONG_ITEMS = (1, 0, "True", None, [True])

    def test_committees_worked_out_by_hand_are_reproduced(self):
        for one in COMMITTEES:
            with self.subTest(one["why"]):
                self.assertEqual(oracle.attack(one["committee"]).answer, one["reconstructed"])
                self.assertEqual(oracle.read_committee(one["committee"])[0], one["reconstructed"])
        game = oracle.create_game(self.EXERCISE, [one["committee"] for one in COMMITTEES])
        self.assertEqual(self.program()(run_game.open_oracle(game)[0]), [one["reconstructed"] for one in COMMITTEES])

    def test_other_careless_programs_lose_every_game(self):
        careless = {
            "counts copies instead of custodians": ("set()).add(", "[]).append("),
            "thinks that every new epoch changes the shares": ('sum(turn < theft["epoch"] for turn in committee["reshared_after"])', 'theft["epoch"]'),
        }
        for name, change in careless.items():
            with self.subTest(name):
                program = self.program(*change)
                self.assertFalse(any(run_game.play(program, self.EXERCISE).won for _ in range(40)))

    def test_every_game_makes_sense_and_all_answers_are_equally_likely(self):
        answers = Counter()
        for _ in range(3000):
            committees = oracle.draw_committees()
            for one in committees:
                self.assertIn((one["threshold"], len(one["custodians"])), oracle.SCHEMES)
                self.assertTrue(all(1 <= turn < one["epochs"] for turn in one["reshared_after"]))
                pairs = [(theft["epoch"], theft["custodian"]) for theft in one["thefts"]]
                self.assertEqual(pairs, sorted(set(pairs)))
                self.assertGreaterEqual(len(pairs), one["threshold"])
                self.assertTrue(all(1 <= epoch <= one["epochs"] and label in one["custodians"] for epoch, label in pairs))
            readings = [oracle.read_committee(one) for one in committees]
            self.assertTrue(all(any(one[reader] != one[0] for one in readings) for reader in (1, 2, 3)))
            answers[tuple(one[0] for one in readings)] += 1
        # C(6,2) + C(6,3) + C(6,4) = 50 lists, 60 games each on average. 8 is about one deviation.
        self.assertEqual(len(answers), 50)
        self.assertTrue(all(10 < count < 125 for count in answers.values()))

    def test_resharing_keeps_the_secret_and_changes_the_shares(self):
        secret = 123456789
        old = oracle.deal(secret, 3, 5)
        new = oracle.reshare(old, 3)
        self.assertEqual(oracle.reconstruct([(1, old[0]), (3, old[2]), (5, old[4])]), secret)
        self.assertEqual(oracle.reconstruct([(2, new[1]), (3, new[2]), (4, new[3])]), secret)
        self.assertNotEqual(oracle.reconstruct([(1, old[0]), (2, old[1]), (3, new[2])]), secret)
        self.assertNotEqual(oracle.reconstruct([(1, old[0]), (2, old[1])]), secret)
        self.assertTrue(all(before != after for before, after in zip(old, new)))

    def test_reconstruction_on_small_numbers_worked_out_by_hand(self):
        # f(x) = 7 + 2x + 3x^2 has f(1) = 12, f(2) = 23 and f(3) = 40.
        self.assertEqual(oracle.reconstruct([(1, 12), (2, 23), (3, 40)]), 7)


if __name__ == "__main__":
    unittest.main()
