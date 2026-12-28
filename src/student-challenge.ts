import starter from '../python/starters/patient_attacker.py?raw';
import solution from '../python/solutions/patient_attacker.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createPatientAttackerGame } from './challenge/patient-attacker';

export function mountReshareCircleChallenge(panel: HTMLElement): void {
  mountScenarioPanel(panel, {
    lab: 'reshare-circle',
    level: 'Advanced',
    goal: 'Predict whether an attacker who copies one share at a time can reconstruct the secret of a committee.',
    intro:
      'In the exhibit about the mobile adversary, three thefts in different years were enough when nobody reshared. Now you get six committees with different thresholds, different thefts and different days of resharing. Write the rule that says which secrets are lost. Then the lab deals real shares, runs all epochs, and lets the attacker try to reconstruct.',
    rules:
      'Every game has 6 new committees. At least 2 secrets are lost and at least 2 are safe. There are 50 possible lists of answers and all are equally likely, so guessing wins about 1 game in 50. You win a game when all 6 predictions are right. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'patient-attacker',
      label: 'Which stolen shares fit together?',
      description:
        'Each committee shares one secret among its custodians. In some epochs the attacker copies the share that one custodian holds at that moment. After some epochs the committee reshares: every custodian gets a new share, and the secret stays the same. Your program must decide for each committee whether the attacker can reconstruct the secret at the end.',
      inputHint:
        'Return a list of 6 answers, in the order of the committees: True if the attacker can reconstruct the secret, False if not.',
      apiHint:
        'def predict(scenario) -> list[bool]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "committees". Each committee has "name", "threshold" (how many shares are needed), "custodians", "epochs", "reshared_after" (the epochs after which the committee reshared) and "thefts". Each theft has "epoch" and "custodian".',
      explanation:
        'The success rate is the percentage of fresh games for which all your predictions were right. It shows that your rule agrees with real interpolation in this lab. It does not show how often a real committee should reshare, and it assumes that old shares are really deleted.',
      card: {
        construction:
          'The shares are points of a random polynomial, and the secret is its value at 0. For a resharing, every custodian deals a new random polynomial with the value 0 at 0, and all these points are added to the shares.',
        game: 'The epochs run from 1 to "epochs". In each epoch the thefts come first. If the number of the epoch is in "reshared_after", the committee then reshares. If the list is empty, the shares never change. The attacker keeps every copy.',
        budget: 'Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'Suppose that a program counts from how many different custodians the attacker has stolen. Before you run anything, decide whether it names too many lost secrets, too few, or both.',
        notes: [
          'A custodian who is robbed twice still has only one place on the polynomial.',
          'The custodians keep the same letters when they reshare.',
          'The custodians delete their old shares, but the copies of the attacker stay.',
        ],
        links: [
          { href: 'https://doi.org/10.1007/3-540-44750-4_27', label: 'Herzberg, Jarecki, Krawczyk, Yung: proactive secret sharing' },
          { href: 'https://doi.org/10.1145/112600.112605', label: 'Ostrovsky, Yung: the mobile adversary' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'Count custodians between two resharings.',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'Shares fit together when they lie on the same polynomial, and a new polynomial begins only at a resharing. So the program counts, for each theft, how many resharings came before it. Thefts with the same count belong together, even when they are several epochs apart. In each group the program counts different custodians and takes the largest group. The secret is lost when this group reaches the threshold. Resharing takes away the value of old copies, but it cannot help when enough shares were stolen between two resharings. A program that counts all robbed custodians is wrong in every game here, because at least one committee was saved by a resharing.',
      createGame: () => createPatientAttackerGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 6 answers, for example <code>return [True, False, False, True, False, True]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. Draw one committee as a line of epochs, and mark the thefts and the resharings.',
        'Write down your six answers for one game before you change the program.',
        'Finish the program and compare your measured success with your prediction.',
        'Change the solution so that it counts copies instead of custodians. Find a committee that it gets wrong and explain why the second copy does not help.',
        'A committee can afford only one resharing in six epochs. Say when you would do it if you do not know when the thefts happen, and what remains possible for the attacker.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  });
}
