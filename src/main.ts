import './styles.css';
import { adversaryPanel } from './ui/adversary';
import { breakitPanel } from './ui/breakit';
import { cheatPanel } from './ui/cheat';
import { circlePanel } from './ui/circle';
import { introPanel, scopePanel } from './ui/intro';
import { mechanismPanel } from './ui/mechanism';
import { membershipPanel } from './ui/membership';
import { createSession } from './ui/state';
import { mountExhibitStrip } from './ui/strip';
import { mountReshareCircleChallenge } from './student-challenge';

const app = document.getElementById('app');
if (!app) throw new Error('missing #app mount point');

// index.html ships <main> with its loading status line, between the exhibit
// strip and Further reading, so the page keeps its order while the deal runs.
const main = app.querySelector<HTMLElement>('main.lab-main');
if (!main) throw new Error('missing <main> mount point');
const updateStrip = mountExhibitStrip();
mountReshareCircleChallenge(document.getElementById('challenge')!);

void (async () => {
  const session = await createSession();
  main.replaceChildren(
    introPanel(),
    circlePanel(session),
    mechanismPanel(),
    adversaryPanel(),
    breakitPanel(session),
    cheatPanel(session),
    membershipPanel(session),
    scopePanel(),
  );
  // A strip link followed during the deal, or a shared link to an exhibit,
  // names a section that exists only now: take the reader to it. The Challenge
  // was there before, but the exhibits have just pushed it down the page.
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (target && (main.contains(target) || target.id === 'challenge')) target.scrollIntoView();
  updateStrip();
})();
