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

const app = document.getElementById('app');
if (!app) throw new Error('missing #app mount point');

// index.html ships <main> with its loading status line, between the exhibit
// strip and Further reading, so the page keeps its order while the deal runs.
const main = app.querySelector<HTMLElement>('main.lab-main');
if (!main) throw new Error('missing <main> mount point');
const updateStrip = mountExhibitStrip();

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
  // names a section that exists only now: take the reader to it.
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (target && main.contains(target)) target.scrollIntoView();
  updateStrip();
})();
