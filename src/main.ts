import './style.css';
import { Action, Engine, Stat } from './engine';
import { Terminal } from './terminal';
import { translations, type Language, type TextKey } from './i18n';
import { MAX_ACTIONS, readLanguage, readSave, restore, seed, writeLanguage, writeSave, type Save } from './persistence';

const root = document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML = `
  <div class="game-shell">
    <header class="masthead">
      <a class="wordmark" href="./" aria-label="SpurguX 2">SPURGU<span>X</span><b>2</b></a>
      <div class="edition"><span data-text="country"></span><span class="edition-note">v0.1 <i>/</i> <span data-text="prototype"></span></span></div>
      <nav class="top-controls" aria-label="Settings">
        <div class="language-switch" role="group" id="language-switch">
          <button type="button" data-language="fi" lang="fi">FI</button>
          <button type="button" data-language="en" lang="en">EN</button>
        </div>
        <a class="source-link" href="https://github.com/timosaarinen/spurgux2" target="_blank" rel="noopener noreferrer">GitHub <span class="source-mark">&lt;/&gt;</span></a>
      </nav>
    </header>

    <main class="game-layout">
      <section class="map-section" aria-label="Helsinki">
        <div class="map-toolbar">
          <div class="location"><span class="location-symbol">@</span><h1 id="district">Helsinki</h1><span class="location-coordinates" id="coordinates"></span></div>
          <button id="map-toggle" type="button" class="map-toggle" aria-keyshortcuts="M"><span data-text="map"></span><kbd>M</kbd></button>
        </div>
        <div class="terminal-border">
          <div class="terminal" id="terminal" tabindex="0" role="group">
            <div class="terminal-status" id="terminal-status" aria-hidden="true"></div>
          </div>
          <div class="corner-mark top-left"></div><div class="corner-mark top-right"></div>
          <div class="corner-mark bottom-left"></div><div class="corner-mark bottom-right"></div>
        </div>
        <div class="map-caption"><span id="map-caption"></span><span class="grid-size">80 × 25</span></div>
        <div class="map-legend" aria-label="Map legend">
          <span><b class="legend-player">@</b><span data-text="player"></span></span>
          <span><b class="legend-door">+</b><span data-text="door"></span></span>
          <span><b class="legend-beer">!</b><span data-text="beer"></span></span>
          <span><b class="legend-money">$</b><span data-text="money"></span></span>
          <span><b class="legend-whisky">&amp;</b><span data-text="whisky"></span></span>
          <span><b class="legend-water">~</b><span data-text="water"></span></span>
        </div>
        <div class="event-panel">
          <h2 data-text="recent"></h2>
          <ol id="events" aria-live="polite" aria-relevant="additions text"></ol>
        </div>
      </section>

      <aside class="sidebar">
        <section class="mission-block">
          <h2 data-text="mission"></h2>
          <div class="quest-title"><span class="quest-mark">&amp;</span><h3 data-text="quest"></h3></div>
          <p data-text="questHint"></p>
        </section>

        <section class="stats-block">
          <div class="meter-label"><h2 data-text="drunk"></h2><strong id="drunk-value">—</strong></div>
          <div class="meter" id="drunk-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="drunk-fill"></div></div>
          <div class="inventory">
            <div><span class="inventory-icon beer-icon">!</span><span data-text="drinks"></span><strong id="drinks-value">—</strong></div>
            <div><span class="inventory-icon money-icon">$</span><span data-text="money"></span><strong id="money-value">—</strong></div>
          </div>
          <button type="button" class="action-button primary-action" data-action="4" aria-keyshortcuts="Q"><span data-text="drink"></span><kbd>Q</kbd></button>
          <button type="button" class="action-button" data-action="5" aria-keyshortcuts="E"><span id="interact-label" data-text="interact"></span><kbd>E</kbd></button>
        </section>

        <section class="controls-block">
          <h2 data-text="move"></h2>
          <div class="movement-controls">
            <div class="dpad">
              <button type="button" class="north" data-action="0" data-direction="north">W</button>
              <button type="button" class="west" data-action="3" data-direction="west">A</button>
              <button type="button" class="south" data-action="2" data-direction="south">S</button>
              <button type="button" class="east" data-action="1" data-direction="east">D</button>
            </div>
            <button type="button" class="wait-button" data-action="6" aria-keyshortcuts="Space"><span data-text="wait"></span><kbd>SPACE</kbd></button>
          </div>
        </section>
        <div class="session-block"><span data-text="turn"></span><strong id="turn-value">0000</strong></div>
        <button type="button" id="new-game" class="new-game-button" data-text="newGame"></button>
      </aside>
    </main>

    <footer class="footer"><p data-text="keyboardHelp"></p><div><span data-text="localGame"></span><span class="footer-separator">/</span><span id="save-state" data-text="loading"></span></div></footer>
    <p id="notice" class="notice" role="status" hidden></p>
  </div>

  <dialog id="language-dialog" class="game-dialog language-dialog" aria-labelledby="language-title">
    <span class="dialog-eyebrow">SPURGUX 2</span><h2 id="language-title">Valitse kieli</h2><p lang="en">Choose language</p>
    <div class="language-choices"><button type="button" data-choose-language="fi" lang="fi"><span>Suomi</span><b>FI</b></button><button type="button" data-choose-language="en" lang="en"><span>English</span><b>EN</b></button></div>
  </dialog>
  <dialog id="new-dialog" class="game-dialog" aria-labelledby="new-title">
    <h2 id="new-title" data-text="newTitle"></h2><p data-text="newBody"></p>
    <div class="dialog-actions"><button type="button" id="cancel-new" data-text="cancel"></button><button type="button" id="confirm-new" class="confirm-button" data-text="start"></button></div>
  </dialog>
  <dialog id="result-dialog" class="game-dialog" aria-labelledby="result-title">
    <span class="result-symbol" id="result-symbol"></span><h2 id="result-title"></h2><p id="result-body"></p>
    <div class="dialog-actions"><button type="button" id="result-close" data-text="closeMap"></button><button type="button" id="result-new" class="confirm-button" data-text="newGame"></button></div>
  </dialog>
  <dialog id="error-dialog" class="game-dialog" aria-labelledby="error-title">
    <h2 id="error-title" data-text="errorTitle"></h2><p data-text="errorBody"></p>
    <div class="dialog-actions"><button type="button" id="retry" class="confirm-button" data-text="retry"></button></div>
  </dialog>`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const languageDialog = element<HTMLDialogElement>('language-dialog');
const newDialog = element<HTMLDialogElement>('new-dialog');
const resultDialog = element<HTMLDialogElement>('result-dialog');
const errorDialog = element<HTMLDialogElement>('error-dialog');
const terminalElement = element('terminal');
const statusRow = element('terminal-status');
const terminal = new Terminal(terminalElement);
// Row 25 follows the 24 map rows regardless of the DOM renderer implementation.
terminalElement.append(statusRow);

const storedLanguage = readLanguage();
let language: Language = storedLanguage ?? 'fi';
let engine: Engine | null = null;
let gameSave: Save = { version: 1, seed: seed(), actions: [] };
let overview = false;
let notice: TextKey | null = null;
let saveAvailable = true;
let pendingResult = false;
let events: { id: number; turn: number }[] = [];
let lastKeyboardMove = 0;

function text() { return translations[language]; }
function isDialogOpen() { return [languageDialog, newDialog, resultDialog, errorDialog].some(d => d.open); }
function focusGame() { if (!isDialogOpen()) terminalElement.focus({ preventScroll: true }); }
function showPendingResult() {
  if (pendingResult && engine && !isDialogOpen()) {
    pendingResult = false;
    resultDialog.showModal();
  }
}

function localize() {
  const t = text();
  document.documentElement.lang = language;
  root.querySelectorAll<HTMLElement>('[data-text]').forEach(el => {
    el.textContent = t[el.dataset.text as TextKey];
  });
  root.querySelectorAll<HTMLButtonElement>('[data-language]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  });
  element('language-switch').setAttribute('aria-label', t.language);
  terminalElement.setAttribute('aria-label', t.screenReaderMap);
  element('drunk-meter').setAttribute('aria-label', t.drunk);
  root.querySelectorAll<HTMLButtonElement>('[data-direction]').forEach(button => {
    button.setAttribute('aria-label', t[button.dataset.direction as TextKey]);
    button.title = t[button.dataset.direction as TextKey];
  });
  render();
}

function showNotice(key: TextKey | null) {
  notice = key;
  element('notice').hidden = key === null;
  element('notice').textContent = key ? text()[key] : '';
}

function saveGame() {
  if (gameSave.actions.length > MAX_ACTIONS) { saveAvailable = false; showNotice('saveLimit'); return; }
  saveAvailable = writeSave(gameSave);
  if (!saveAvailable) showNotice('storageUnavailable');
}

function render() {
  const t = text();
  if (notice) showNotice(notice);
  element('map-caption').textContent = overview ? t.mapHelp : t.touchHelp;
  element('map-toggle').setAttribute('aria-pressed', String(overview));
  element('map-toggle').firstElementChild!.textContent = overview ? t.closeMap : t.map;
  if (!engine) return;
  const stat = (key: Stat) => engine!.stat(key);
  const drunk = stat(Stat.Drunk);
  const maxDrunk = stat(Stat.DrunkMax);
  const ratio = Math.round(100 * drunk / maxDrunk);
  const district = t.districts[stat(Stat.District)] ?? 'Helsinki';
  const turns = String(stat(Stat.Turns)).padStart(4, '0');
  const outcome = stat(Stat.Outcome);
  element('district').textContent = overview ? t.overview : district;
  element('coordinates').textContent = `${String(stat(Stat.X)).padStart(3, '0')},${String(stat(Stat.Y)).padStart(3, '0')}`;
  element('drunk-value').textContent = `${drunk}/${maxDrunk}`;
  element('drunk-fill').style.width = `${ratio}%`;
  element('drunk-meter').setAttribute('aria-valuenow', String(drunk));
  element('drunk-meter').setAttribute('aria-valuemax', String(maxDrunk));
  element('drunk-meter').classList.toggle('is-low', ratio <= 20);
  element('drinks-value').textContent = String(stat(Stat.Drinks));
  element('money-value').textContent = `${stat(Stat.Money)} €`;
  element('turn-value').textContent = turns;
  element('interact-label').textContent = stat(Stat.Zone) === 1 ? t.buy : t.interact;
  element('save-state').textContent = saveAvailable ? t.saved : t.unsaved;
  statusRow.textContent = (` ${t.drunk.toUpperCase()} ${drunk}/${maxDrunk}   ! ${stat(Stat.Drinks)}   EUR ${stat(Stat.Money)}   ${t.turn.toUpperCase()} ${turns}   ${district.toUpperCase()}`).padEnd(80).slice(0, 80);
  root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
    button.disabled = outcome !== 0 || (Number(button.dataset.action) === Action.Drink && stat(Stat.Drinks) === 0);
  });
  const list = element('events');
  list.replaceChildren(...events.map(event => {
    const item = document.createElement('li');
    const time = document.createElement('span');
    time.textContent = String(event.turn).padStart(4, '0');
    const message = document.createElement('span');
    message.textContent = t.events[event.id] ?? '';
    item.append(time, message);
    return item;
  }));
  element('result-title').textContent = outcome === 2 ? t.winTitle : t.deadTitle;
  element('result-body').textContent = `${outcome === 2 ? t.winBody : t.deadBody} ${t.turn}: ${stat(Stat.Turns)}.`;
  element('result-symbol').textContent = outcome === 2 ? '&' : '@';
  terminal.draw(engine.frame(overview));
}

function act(action: Action) {
  if (!engine || isDialogOpen() || engine.stat(Stat.Outcome) !== 0) return;
  overview = false;
  const accepted = engine.action(action);
  const event = engine.stat(Stat.Event);
  if (accepted) {
    if (gameSave.actions.length <= MAX_ACTIONS) gameSave.actions.push(action);
    saveGame();
  }
  if (event > 1 && (events[0]?.id !== event || events[0]?.turn !== engine.stat(Stat.Turns))) {
    events.unshift({ id: event, turn: engine.stat(Stat.Turns) });
    events = events.slice(0, 4);
  }
  render();
  if (engine.stat(Stat.Outcome) !== 0) resultDialog.showModal();
}

function restart() {
  if (!engine) return;
  gameSave = { version: 1, seed: seed(), actions: [] };
  engine.init(gameSave.seed);
  overview = false;
  events = [];
  pendingResult = false;
  showNotice(null);
  saveGame();
  newDialog.close();
  resultDialog.close();
  render();
  focusGame();
}

function selectLanguage(next: Language) {
  language = next;
  if (!writeLanguage(next)) showNotice('storageUnavailable');
  languageDialog.close();
  localize();
  showPendingResult();
  focusGame();
}

root.querySelectorAll<HTMLButtonElement>('[data-language], [data-choose-language]').forEach(button => {
  button.addEventListener('click', () => selectLanguage((button.dataset.language ?? button.dataset.chooseLanguage) as Language));
});
root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
  button.addEventListener('click', () => { act(Number(button.dataset.action)); focusGame(); });
});
element('map-toggle').addEventListener('click', () => {
  if (!engine) return;
  overview = !overview;
  render();
  focusGame();
});
element('new-game').addEventListener('click', () => { if (engine) newDialog.showModal(); });
element('cancel-new').addEventListener('click', () => { newDialog.close(); focusGame(); });
element('confirm-new').addEventListener('click', restart);
element('result-new').addEventListener('click', restart);
element('result-close').addEventListener('click', () => { resultDialog.close(); focusGame(); });
element('retry').addEventListener('click', () => location.reload());
// A first visit always chooses a language explicitly, including with Escape.
languageDialog.addEventListener('cancel', event => event.preventDefault());

const keys: Record<string, Action> = {
  ArrowUp: Action.Up, ArrowRight: Action.Right, ArrowDown: Action.Down, ArrowLeft: Action.Left,
  w: Action.Up, d: Action.Right, s: Action.Down, a: Action.Left,
  q: Action.Drink, e: Action.Interact, '.': Action.Wait, ' ': Action.Wait,
};
document.addEventListener('keydown', event => {
  if (isDialogOpen() || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement ||
    (event.target instanceof HTMLElement && event.target.isContentEditable)) return;
  if (event.key === ' ' && event.target instanceof HTMLButtonElement) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === 'm' && !event.repeat) {
    event.preventDefault(); element('map-toggle').click(); return;
  }
  const action = keys[key];
  if (action === undefined) return;
  event.preventDefault();
  // Holding movement is useful; holding drink/use should not spend an inventory.
  if (event.repeat && (action >= Action.Drink || performance.now() - lastKeyboardMove < 100)) return;
  lastKeyboardMove = performance.now();
  act(action);
});

localize();
if (!storedLanguage) languageDialog.showModal();

try {
  engine = await Engine.load();
  const saved = readSave();
  if (saved.error) showNotice(saved.error);
  if (saved.save) {
    try { restore(engine, saved.save); gameSave = saved.save; }
    catch { engine.init(gameSave.seed); showNotice('invalidSave'); }
  } else engine.init(gameSave.seed);
  saveGame();
  render();
  pendingResult = engine.stat(Stat.Outcome) !== 0;
  showPendingResult();
  focusGame();
} catch (error) {
  console.error('SpurguX 2 failed to load:', error);
  languageDialog.close();
  errorDialog.showModal();
}
