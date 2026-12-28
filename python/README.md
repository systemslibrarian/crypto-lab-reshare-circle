# Reshare Circle Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-reshare-circle/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/patient_attacker.py` and read it. It prints the six committees and the thefts.
2. Run it. It says False for everything, so it wins no games yet.

   ```sh
   python3 run_game.py starters/patient_attacker.py
   ```

3. Replace the TODO part, so that your program names exactly the committees whose secret is lost.

On Windows, type `py` instead of `python3`.

## The exercise

Six committees each share a secret among custodians. An attacker copies single shares over several
epochs. Some committees reshare between epochs, and others do not. Which secrets can the attacker
reconstruct at the end?

`scenario.info()` returns a dictionary with one entry, `committees`. It is a list of six dictionaries:

| Name | Value |
| --- | --- |
| `name` | `C1` to `C6` |
| `threshold` | how many shares are needed to reconstruct the secret |
| `custodians` | the letters of the custodians, such as `["A", "B", "C", "D", "E"]` |
| `epochs` | the number of epochs, from 1 to this number |
| `reshared_after` | the epochs after which the committee reshared; an empty list means that it never did |
| `thefts` | a list of dictionaries with `epoch` and `custodian`: in this epoch the attacker copied the share that this custodian held |

A theft in epoch 3 happens before the resharing after epoch 3. The attacker keeps every copy for ever.
The custodians keep the same letters and the secret stays the same.

`predict(scenario)` must return a list of six answers, in the same order as `committees`: `True` if the
attacker can reconstruct the secret, `False` if not.

You win a game when all six answers are right. At least two secrets are lost and at least two are safe.
Guessing wins about 1 game in 50. You may call `scenario.info()` up to 8 times per game.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The thefts and the attack run only after your answer is in. Your program may use 4 seconds for each game. An error,
a broken rule or more time than that ends the whole run, and the stopped game is not a win and not a loss.

## Two differences from the page

The page uses the 2048-bit group of RFC 3526, which is slow. This kit uses a prime of 256 bits. That is
too small for real use, but the sharing, the resharing and the check against the public key follow the
same steps.

The page tries the best set of stolen shares for each committee. This kit is faster, so it tries every
choice of enough different custodians. Both find the secret in the same cases.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the committees, the sharing, the resharing and the attacker.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

This is a teaching program and nobody has audited it. Do not use it to protect a real secret. Real
systems should use a maintained and reviewed library.
