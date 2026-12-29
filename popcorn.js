(function mountPopcorn() {
  const playground = document.currentScript?.hasAttribute('data-playground');
  const projectUrl = () => {
    const [org, project] = location.pathname.split('/').slice(1);
    if (!org || !project || project.startsWith('_')) return '';
    return [org, project].map(part => decodeURIComponent(part)).join('/');
  };
  const project = playground ? 'Playground' : projectUrl();
  const lifetime = new AbortController();
  if (!playground) {
    // Remount on cross-project navigation without disturbing the board or unsaved work.
    window.navigation?.addEventListener('currententrychange', () => {
      if (projectUrl() === project) return;
      lifetime.abort();
      mountPopcorn();
    }, { signal: lifetime.signal });
    if (!project) return;
  }
  // Extension worlds have separate globals but share the document. Claim it
  // synchronously, before registering any project listeners or starting timers.
  function standDown() {
    lifetime.abort();
    if (document.querySelector('popcorn-warning')) return;
    const warning = document.createElement('popcorn-warning');
    const root = warning.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; position: fixed; z-index: 2147483647; top: 12px; left: 50%;
          transform: translateX(-50%); width: min(430px, 94vw); }
        :host([hidden]) { display: none; }
        aside { padding: 14px 18px; background: #fff6df; border: 2px solid #242037;
          border-radius: 16px; box-shadow: 0 4px #242037; color: #242037; font: 14px/1.5 system-ui; }
        strong { display: block; color: #a22b28; font-size: 16px; margin-bottom: 4px; }
        button { float: right; cursor: pointer; font: bold 18px system-ui; border: none; background: none; }
      </style>
      <aside role="alert"><button aria-label="Dismiss warning">×</button>
        <strong>Two copies of Popcorn detected</strong>
        One copy stopped on this page. In your browser’s Extensions, keep the copy with your team setup,
        turn off the extra copy and refresh Azure DevOps.
      </aside>`;
    root.querySelector('button').onclick = () => warning.hidden = true;
    document.documentElement.append(warning);
  }
  if (!playground && document.querySelector('standup-popcorn')) return standDown();
  const storageKey = 'project:' + project.toLowerCase();
  const defaultTimer = { enabled: false, seconds: 90 };
  const defaultTeam = { name: '', links: [], timer: defaultTimer, trackTime: false, assignees: [] };
  const defaultState = { names: [], picked: [], expanded: false, team: defaultTeam };
  const demoState = { ...defaultState, expanded: true, panelPinned: true, names: ['Alex', 'Jamie', 'Sam', 'Morgan'] };
  const host = document.createElement('standup-popcorn');
  lifetime.signal.addEventListener('abort', () => host.remove());
  // Local calendar dates. The end date is exclusive.
  const decorations = [{ id: 'holiday-hat', starts: '2026-12-21', ends: '2027-01-07' }];
  function localDay(date = new Date()) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(part => String(part).padStart(2, '0')).join('-');
  }

  let calendarCheck, today;
  function refreshCalendar() {
    clearTimeout(calendarCheck);
    const now = new Date();
    const previousDay = today;
    today = localDay(now);
    if (previousDay && previousDay !== today) render();
    const decoration = decorations.find(({ starts, ends }) => starts <= today && today < ends);
    if (decoration) host.dataset.decoration = decoration.id;
    else delete host.dataset.decoration;
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    calendarCheck = setTimeout(refreshCalendar, midnight - now);
  }
  document.addEventListener('visibilitychange', refreshCalendar, { signal: lifetime.signal });
  lifetime.signal.addEventListener('abort', () => clearTimeout(calendarCheck));
  const panel = host.attachShadow({ mode: 'open' });
  // Intercept board shortcuts before Azure's capture handlers. Native typing still runs.
  for (const type of ['keydown', 'keypress', 'keyup']) {
    window.addEventListener(type, event => {
      if (event.target === host && panel.activeElement?.matches('input, textarea, select') &&
          event.key !== 'Escape' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.stopImmediatePropagation();
      }
    }, { capture: true, signal: lifetime.signal });
  }
  const defaultCues = [
    'What changed since yesterday?',
    'What are you working on today?',
    'Anything blocked or needing help?',
  ];
  const bucket = `
    <span class="bucket" aria-hidden="true">
      <i class="corn"></i><i class="tub"></i><i class="rim"></i><i class="face"></i><i class="mascot-decoration"></i>
    </span>`;
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host { all: initial; position: fixed; z-index: 2147483000; right: 16px; bottom: 16px;
      --ink: #242037; --teal: #064d50; --paper: #fff6df; --red: #c33532; --gold: #ffca56;
      font: 14px/1.4 "Segoe UI", system-ui, sans-serif; color: var(--ink); }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    button, input, textarea, select { font: inherit; color: inherit; }
    button, select, summary { cursor: pointer; }
    button { background: none; border: 0; padding: 6px; font-weight: 700; }
    :focus-visible { outline: 3px solid #008b96; outline-offset: 2px; }
    button:disabled { opacity: .45; cursor: default; }
    button:enabled:hover, a:hover, summary:hover { filter: brightness(.88); }
    .shell { display: grid; justify-items: end; }
    .launch { display: flex; gap: 9px; align-items: center; color: var(--paper); background: var(--teal);
      padding: 7px 17px 7px 11px; border: 2px solid var(--ink); border-radius: 32px;
      font: bold 19px Georgia, serif; box-shadow: 0 3px var(--ink), 0 7px 18px #20172f33; }
    .launch[aria-expanded=true] { display: none; }
    .bucket { display: inline-block; position: relative; width: 1em; height: 1em; font-size: 32px; flex: none;
      transform: rotate(-9deg); filter: drop-shadow(0 .045em 0 #241b34); }
    .bucket i { position: absolute; display: block; }
    .corn { background: #fff5be; width: .24em; height: .24em; border-radius: 50%; top: .02em; left: .36em;
      box-shadow: .19em .045em #ffda77, -.19em .075em #ffe499, .29em .18em #fff4c5, -.27em .2em #ffcf58,
      .08em .19em #fffced, -.08em .2em #ffe37c, 0 .22em .02em .115em #fff4bf; }
    .tub { inset: 34% 11% 0; background: repeating-linear-gradient(90deg,#ed4840 0 14.3%,#fff3da 14.3% 28.6%);
      clip-path: polygon(0 0,100% 0,86% 100%,14% 100%); }
    .rim { background: var(--paper); top: 32%; left: 7%; width: 86%; height: 10%; border-radius: .04em; box-shadow: 0 .032em #782d37; }
    .face { border-radius: 50%; background: var(--gold); width: 41%; height: 38%; left: 30%; top: 48%;
      border: .025em solid var(--ink); }
    .face::before, .face::after { content: ""; position: absolute; }
    .face::before { top: 28%; left: 21%; width: 13%; height: 23%; border-radius: 50%; background: var(--ink); box-shadow: .15em 0 var(--ink); }
    .face::after { top: 53%; left: 30%; width: 40%; height: 25%; border-bottom: .033em solid; border-radius: 50%; color: var(--ink); }
    .bucket .mascot-decoration { display: none; }
    :host([data-decoration="holiday-hat"]) .mascot-decoration {
      display: block; left: .11em; top: -.19em; width: .62em; height: .40em;
      border-radius: 75% 45% 18% 20% / 86% 100% 16% 14%;
      background: radial-gradient(ellipse at 55% 25%, #ff7a67, transparent 48%),
        linear-gradient(146deg, #a82935, #e7413c 52%, #972737);
      box-shadow: inset -.055em -.065em 0 #85263655;
      transform: rotate(-20deg); }
    :host([data-decoration="holiday-hat"]) .mascot-decoration::before {
      content: ""; position: absolute; inset: auto -.025em -.025em; height: .125em;
      border-radius: .14em .13em .1em .11em;
      background: linear-gradient(#fff, #fffbeb 58%, #e4ded5);
      box-shadow: inset 0 .017em #fff, 0 .024em .01em #7e30335c; }
    :host([data-decoration="holiday-hat"]) .mascot-decoration::after {
      content: ""; position: absolute; left: -.02em; top: .044em; width: .155em; height: .155em; border-radius: 50%;
      background: radial-gradient(circle at 34% 27%, #fff 26%, #fff9eb 53%, #dedcd7 88%);
      box-shadow: 0 .016em .015em #7e303356; }
    .panel { width: min(308px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto;
      border-radius: 20px; background: var(--paper); border: 2px solid var(--ink);
      box-shadow: 0 4px var(--ink), 0 14px 38px #21162b40; scrollbar-width: thin; }
    .head { position: relative; padding: 5px 68px 11px 44px; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px 10px; min-height: 43px; background: var(--teal); color: var(--paper); text-align: center; }
    .head::after { position: absolute; content: ""; inset: auto 0 -5px; height: 9px; z-index: 1;
      background: repeating-linear-gradient(90deg,#eb4e43 0 50%,#fff2d0 50% 100%) 0 0 / 12.5% 100%;
      mask: radial-gradient(ellipse at 50% 0, black 70%, transparent 73%) 0 0 / 6.25% 100%; }
    h2 { margin: 0; font: 900 30px/1.1 Georgia, serif; letter-spacing: -1.5px; text-shadow: 0 2px #b64633; }
    h2::before, h2::after { content: "✦"; display: inline-block; margin: 0 10px; vertical-align: middle; color: var(--gold); font: 16px system-ui; text-shadow: none; }
    #team { display: block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px;
      color: #ffda83; overflow-wrap: anywhere; }
    .panel-actions { position: absolute; top: 4px; right: 7px; display: flex; gap: 3px; }
    .icon-button { border-radius: 50%; background: #ffffff1c; width: 28px; height: 28px; padding: 0; font: 20px/1 system-ui; }
    .icon-button:hover { background: #ffffff33; }
    #open-settings { position: absolute; top: 4px; left: 8px; font-size: 18px; }
    #pin-view { font-size: 15px; }
    #pin-view[aria-pressed="true"] { background: var(--gold); color: var(--ink); }
    .stage { position: relative; text-align: center; display: flex; justify-content: center; align-items: center;
      gap: 10px; padding: 13px 12px 10px; background:
      linear-gradient(transparent 40%, var(--paper)), repeating-conic-gradient(from 6deg at 50% 49%, #ffe8ac 0deg 12deg, #fff1ca 12deg 24deg); }
    .stage .bucket { font-size: 34px; flex: none; }
    .stage [role="status"] { min-width: 0; }
    :host([data-decoration="holiday-hat"]) .stage {
      isolation: isolate; overflow: hidden;
      background: linear-gradient(transparent 65%, var(--paper)),
        radial-gradient(ellipse at 50% 46%, #fff1c7 0 24%, transparent 64%),
        repeating-conic-gradient(from 6deg at 50% 48%, #d8e9e4 0deg 12deg, #e9f1e6 12deg 24deg); }
    :host([data-decoration="holiday-hat"]) .stage::before,
    :host([data-decoration="holiday-hat"]) .stage::after {
      content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
      mask-image: linear-gradient(#000 10%, #000 46%, transparent 94%); }
    :host([data-decoration="holiday-hat"]) .stage::before {
      background-image: radial-gradient(circle at 15px 10px, #fff 0 2.5px, #9bc2ba80 3px, transparent 3.6px),
        radial-gradient(circle at 54px 32px, #fff 0 1.7px, transparent 2.6px),
        radial-gradient(circle at 83px 64px, #fff 0 3px, #9bc2ba80 3.5px, transparent 4px);
      background-size: 113px 91px; }
    :host([data-decoration="holiday-hat"]) .stage::after {
      background-image: radial-gradient(circle at 25px 23px, #fff 0 3.3px, transparent 4.3px),
        radial-gradient(circle at 91px 72px, #fff 0 2.2px, #a0bdb480 2.7px, transparent 3.2px);
      opacity: .83; background-size: 137px 107px; }
    @media (prefers-reduced-motion: no-preference) {
      :host([data-decoration="holiday-hat"]) .stage::before { animation: snow-drift 14s linear infinite; }
      :host([data-decoration="holiday-hat"]) .stage::after { animation: snow-fall 11s linear infinite; }
    }
    @keyframes snow-drift { to { background-position: 113px 182px; } }
    @keyframes snow-fall { to { background-position: -137px 214px; } }
    #timer-toggle { display: inline-flex; align-items: center; flex: none; padding: 4px 9px; border: 1px solid #064d5044;
      color: var(--teal); font-size: 12px; border-radius: 20px; }
    #timer-toggle:hover { text-decoration: underline; }
    #timer-toggle[aria-pressed="true"] #timer-label { display: none; }
    #timer-toggle[aria-pressed="true"] { background: var(--teal); color: var(--paper); }
    #clock { color: var(--gold); font: 750 16px/1.25 system-ui; font-variant-numeric: tabular-nums; }
    #idle-clock { display: none; border-radius: 20px; padding: 3px 8px; color: var(--paper); background: var(--teal);
      flex: none; font: 700 14px/1.25 system-ui; font-variant-numeric: tabular-nums; }
    #timer-options { background: #f7e9cb; border-radius: 10px; padding: 10px; margin: 0 0 10px; }
    #timer-options label { display: flex; align-items: center; gap: 7px; margin: 0; }
    #timer-options input { margin: 0; width: 72px; }
    #timer-options #timer-default { width: 16px; height: 16px; accent-color: var(--teal); }
    #timer-options label + label { margin-top: 8px; }
    #timer-options label:has(#timer-seconds) { justify-content: space-between; }
    #timer-options #track-time { width: 16px; height: 16px; accent-color: var(--teal); }
    .compact :is(.head, .body, #timer-toggle, .bucket), #panel:not(.compact) #quick-pop { display: none; }
    .compact .stage { padding: 8px; gap: 5px; }
    #compact-count, #returning { display: block; font: 700 12px/1.3 system-ui; color: var(--teal); }
    #panel:not(.compact) #compact-count { display: none; }
    #move-panel { flex: none; cursor: grab; touch-action: none; user-select: none;
      color: var(--teal); font: bold 20px/1 system-ui; padding: 7px 4px; border-radius: 8px; }
    #move-panel:hover { background: #064d5014; }
    #move-panel:active { cursor: grabbing; }
    .stage:has(#move-panel:not([hidden])) { gap: 5px; padding-inline: 7px; }
    .compact #speaker { font-size: 18px; }
    .compact #idle-clock { display: inline-block; }
    .compact #quick-pop { width: auto; padding: 6px 10px; margin: 0 0 3px; flex: none; font-size: 14px; }
    @media (max-width: 440px) {
      .compact .stage { flex-wrap: wrap; }
      .compact .stage [role="status"] { width: 100%; }
    }
    #expand { flex: none; display: grid; place-items: center; color: var(--teal);
      width: 32px; height: 32px; padding: 0; border-radius: 10px; background: #064d5012; }
    #expand:hover { background: #064d5025; }
    #expand[aria-expanded="true"] svg { transform: rotate(180deg); }
    #pin-tip, #finish-tip { background: var(--gold); padding: 6px 10px; text-align: center; font-size: 13px; }
    #finish-tip { font-weight: 700; color: var(--ink); }
    #finish-tip::after { content: ' ↓'; display: inline-block; margin-left: 6px; }
    @keyframes bounce { 50% { transform: translateY(-4px); } }
    @media (prefers-reduced-motion: no-preference) {
      #finish-tip::after { animation: bounce .6s ease-in-out 5; }
    }
    #panel:not(.compact) #compact-actions { display: none; }
    #compact-actions, .reveal-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px; }
    #compact-actions { padding: 4px; background: var(--paper); }
    #compact-actions button, .reveal-actions button { color: var(--teal); font-size: 12px; border-radius: 9px; }
    #compact-actions button:hover, .reveal-actions button:hover { background: #064d5014; }
    .reveal-actions { pointer-events: auto; margin-top: 16px; }
    .reveal-actions button { background: #064d5010; font-size: 14px; padding: 8px 12px; }
    #pin-tip button { text-decoration: underline; }
    .notice { width: min(360px, calc(100vw - 28px)); background: var(--paper); color: var(--ink);
      border: 2px solid var(--ink); border-radius: 18px; padding: 22px; box-shadow: 0 5px var(--ink); overflow-wrap: anywhere; }
    .notice::backdrop { background: #17182d77; }
    .notice h3 { margin: 0; font: bold 24px Georgia, serif; }
    #summary { width: min(480px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
      padding: 0; overscroll-behavior: contain; font-variant-numeric: tabular-nums; }
    #summary header { display: flex; align-items: center; gap: 16px; padding: 20px 24px;
      background: var(--teal); color: var(--paper); border-bottom: 4px solid var(--gold); }
    #summary .bucket { font-size: 42px; }
    #summary h3:focus { outline: none; }
    #summary h3 { font-size: clamp(22px, 6.5vw, 29px); line-height: 1.15; }
    #summary-team { color: var(--gold); font-weight: 800; text-transform: uppercase; letter-spacing: 1.6px; font-size: 11px; }
    .insights { padding: 20px clamp(14px, 4vw, 24px) 0; }
    #metrics { display: flex; align-items: center; background: #f6eacb; border-radius: 12px; padding: 13px 0; }
    #metrics span { flex: 1; text-align: center; font-size: 12px; font-weight: 600; }
    #metrics span + span { border-left: 1px solid #d8c9a4; }
    #metrics strong { display: block; font: bold clamp(19px, 5vw, 25px)/1.25 system-ui; color: var(--teal); }
    #summary h4 { font: bold 20px/1.2 Georgia, serif; margin: 22px 0 12px; }
    .insights { --current-bar: #147b76; --average-bar: #c17a1d; }
    #turn-key { display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: 12px; color: #594f39; margin-bottom: 6px; }
    #turn-key span::before { content: ""; display: inline-block; width: 18px; height: 7px; margin-right: 6px;
      border-radius: 4px; vertical-align: middle; background: var(--current-bar); }
    #turn-key span + span::before { height: 4px; background: var(--average-bar); }
    #speaker-order { list-style: none; padding: 0; margin: 0; counter-reset: speaker; }
    #speaker-order li { position: relative; display: grid; align-items: center; gap: 10px; padding: 7px 0;
      grid-template-columns: 24px minmax(0, 1fr); font-weight: 650; counter-increment: speaker; }
    #speaker-order.timed li { grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1.6fr) 54px; }
    #speaker-order li::before { content: counter(speaker); border-radius: 50%; text-align: center;
      background: #f6eacb; font: 700 12px/24px system-ui; }
    #speaker-order i { display: block; height: 8px; background: #e5dfca; border-radius: 6px; overflow: hidden; }
    #speaker-order i::before { content: ""; display: block; height: 100%; width: var(--length);
      min-width: 2px; background: var(--current-bar); border-radius: inherit; }
    #speaker-order b { color: var(--teal); text-align: right; }
    #speaker-order .unmeasured { grid-column: span 2; text-align: right; font-size: 12px; color: #71654c; }
    #summary p { margin: 12px 0 0; font-size: 13px; color: #64583e; }
    #missed { border-top: 1px solid #dfd3b7; padding-top: 13px; font-weight: 650; }
    .trend { margin-top: 16px; padding: 14px; background: #fffdf6; border: 1px solid #e7d9b6; border-radius: 14px; }
    .trend h5 { margin: 0; font-size: 14px; color: var(--teal); }
    .trend output { display: block; font-size: 13px; font-weight: 650; margin: 6px 0; }
    .trend small, #history-help { display: block; font-size: 12px; color: #655c48; }
    .trend-plot { display: flex; align-items: end; gap: 2px; height: 78px; margin-top: 6px;
      border-bottom: 1px solid #cfc8ae; background: linear-gradient(transparent 49%, #ebe5d4 49% 51%, transparent 51%); }
    .trend-plot button { flex: 1; display: flex; align-items: end; justify-content: center; min-width: 0; padding: 0; height: 100%; }
    .trend-plot button::before { content: ""; width: min(88%, 32px); height: var(--height); min-height: 3px;
      border-radius: 5px 5px 0 0; background: #80bdb4; }
    .trend-plot [aria-pressed="true"]::before { background: var(--teal); }
    .trend-plot button:hover::before { background: #237975; }
    .trend-dates { display: flex; justify-content: space-between; margin: 4px 0; font-size: 11px; color: #64583e; }
    #speaker-order .comparison { padding: 6px 0; display: grid; gap: 4px; cursor: help; }
    #speaker-order .baseline { height: 5px; }
    #speaker-order .baseline::before { background: var(--average-bar); }
    .turn-tip { position: absolute; right: 0; bottom: calc(100% - 4px); z-index: 1; width: max-content;
      max-width: 100%; padding: 8px 12px; background: var(--ink); color: white; border-radius: 9px;
      box-shadow: 0 3px 8px #24203730; font: 600 13px/1.5 system-ui; pointer-events: none; }
    #history-help { margin: 4px 0 10px; }
    #settings-trend { margin-bottom: 12px; }
    #history-label { display: flex; align-items: center; gap: 6px; }
    #keep-history { width: 16px; height: 16px; margin: 0; accent-color: var(--teal); }
    #summary form { padding: 16px 22px 18px; }
    .notice form { text-align: center; }
    #turn-actions { display: flex; justify-content: center; gap: 10px; margin-top: 2px; }
    #turn-actions button { color: var(--teal); font-size: 12px; }
    #stats ul { margin: 0 0 8px; padding-left: 20px; }
    #stats p { color: #695d4c; font-size: 12px; }
    #settings { width: min(850px, calc(100vw - 28px)); max-width: none; max-height: calc(100dvh - 28px);
      padding: 0; overflow: hidden; border: 2px solid var(--ink); border-radius: 20px;
      background: var(--paper); color: var(--ink); box-shadow: 0 8px var(--ink), 0 20px 60px #24203766; }
    #settings[open] { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; }
    #settings::backdrop { background: #17182d77; }
    .settings-header, .settings-header > div { display: flex; align-items: center; gap: 12px; }
    .settings-header { padding: 12px 20px; justify-content: space-between; background: var(--teal); color: var(--paper); }
    .settings-header .bucket { font-size: 44px; flex: none; }
    .settings-header h2 { font-size: 27px; letter-spacing: -.5px; }
    .settings-header h2::before, .settings-header h2::after { content: none; }
    #close-settings { font-size: 23px; width: 34px; border-radius: 50%; background: #ffffff20; }
    .settings-layout { display: grid; grid-template-columns: 184px minmax(0, 1fr); min-height: 0; }
    #settings-nav { background: #f2e5c7; border-right: 1px solid #cfbd9a; padding: 15px 10px; overflow: auto; }
    #settings-nav button { display: block; width: 100%; padding: 9px; margin-bottom: 4px;
      text-align: left; border-radius: 8px; color: var(--teal); }
    #settings-nav button[aria-current="true"] { background: var(--teal); color: var(--paper); }
    .settings-content { padding: 18px 22px; overflow: auto; min-height: min(400px, 51vh); }
    .settings-content h3 { margin: 0 0 10px; font: bold 24px Georgia, serif; color: var(--teal); }
    .settings-content p { margin: 0 0 12px; }
    #settings-setup button { display: block; width: 100%; margin: 12px 0; padding: 15px 18px; text-align: left;
      border-radius: 12px; border: 1px solid #cbbb98; background: #fffdf6; font-size: 17px; color: var(--teal); }
    #settings-setup button::before { content: "→"; float: right; }
    #settings-setup button:hover { border-color: var(--teal); background: #fff1be; filter: none; }
    #settings-setup small { display: block; color: var(--ink); font-size: 14px; font-weight: 400; margin-top: 4px; }
    #guide, #agent { background: #f2e5c7; padding: 12px; border-radius: 10px; margin-bottom: 14px; }
    #guide strong { color: var(--teal); }
    #guide p { margin: 4px 0 0; }
    #settings-project { overflow-wrap: anywhere; }
    #settings-transfer p { overflow-wrap: anywhere; }
    .settings-footer { flex-wrap: wrap; }
    #back { margin-right: auto; }
    .settings-footer { display: flex; align-items: center; justify-content: end; gap: 12px;
      padding: 10px 20px; border-top: 1px dashed #cbbca4; }
    .settings-footer .save { margin: 0; }
    .settings-footer p { margin: 0 auto 0 0; }
    .member-row, .member-head { display: grid; grid-template-columns: minmax(0,.8fr) minmax(0,1.2fr) 29px; gap: 8px; }
    .member-head { font-size: 12px; font-weight: 700; color: var(--teal); margin-bottom: 3px; }
    .member-row input { min-width: 0; }
    .member-row .remove { align-self: start; padding: 4px; }
    #bulk-members { margin: 8px 0; }
    @media (max-width: 610px) {
      .settings-layout { grid-template-columns: minmax(0,1fr); grid-template-rows: auto minmax(0,1fr); }
      #settings-nav { display: flex; gap: 6px; padding: 7px; border-right: 0; border-bottom: 1px solid #cfbd9a; }
      #settings-nav button { width: auto; flex: none; margin: 0; }
      .settings-content { min-height: 0; padding: 12px; }
    }
    #speaker-links { justify-content: center; padding: 0 0 8px; }
    #speaker-links a { padding: 4px 9px; }
    #nudge { position: fixed; bottom: 14%; left: 50%; transform: translateX(-50%); width: max-content;
      max-width: 90vw; z-index: 101; pointer-events: none; }
    #nudge strong { display: block; background: var(--gold); border: 2px solid var(--ink); border-radius: 18px;
      box-shadow: 0 4px var(--ink); padding: 13px 21px; text-align: center; font: bold 22px Georgia,serif; }
    @media (prefers-reduced-motion: no-preference) { #nudge strong { animation: pop .35s both; } }
    .eyebrow { display: block; color: #a6352e; text-transform: uppercase; font-size: 11px; font-weight: 800; letter-spacing: 1.65px; }
    #speaker { display: block; font: bold 23px/1.12 Georgia, serif; letter-spacing: -.4px; overflow-wrap: anywhere; }
    .body { padding: 0 12px 6px; }
    .primary { color: #fff9e7; background: var(--red); border-radius: 12px; border: 2px solid var(--ink);
      box-shadow: 0 3px var(--ink); padding: 10px 12px; width: 100%; font-size: 16px; margin-bottom: 4px; }
    .primary:enabled:active { transform: translateY(2px); box-shadow: 0 1px var(--ink); }
    .primary:disabled { background: var(--teal); opacity: 1; }
    .draw-row { display: flex; gap: 7px; align-items: stretch; }
    .draw-row .primary { flex: 1; padding: 6px; font-size: 15px; margin: 0 0 3px; }
    #manual { width: 49%; min-width: 0; margin: 0; padding: 5px; border: 1px solid #afbea5;
      border-radius: 10px; color: var(--teal); background: #f6f2d8; font-size: 13px; font-weight: 700; }
    .session-tools { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2px; }
    .session-tools button { color: var(--teal); padding: 6px 2px; font-size: 12px; }
    .session-tools button:enabled:hover, #turn-actions button:enabled:hover { text-decoration: underline; }
    #reset { font-weight: 500; }
    #count { font-size: 12px; }
    #round { border: 0; }
    #round summary { display: flex; align-items: center; gap: 7px; font-size: 12px; padding: 7px 2px; }
    #round summary::after { font-size: 15px; }
    #round-list { margin: 0; max-height: min(30vh, 220px); overflow: auto; overscroll-behavior: contain;
      padding: 4px 9px; border-radius: 10px; background: #fffdf6; font-size: 13px; }
    #round-list li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 0; }
    #round-list li + li { border-top: 1px solid #efe4c6; }
    #round-list span { overflow-wrap: anywhere; }
    #round-list small { white-space: nowrap; color: #695d4c; font-size: 12px; }
    #round-list strong { color: var(--teal); }
    #round-list button { color: var(--teal); background: #efe4c6; border-radius: 6px; font-size: 12px; margin-left: 6px; }
    #track { flex: 1; height: 4px; border-radius: 4px; background: #eadcbf; overflow: hidden; margin: 4px 0 2px; }
    #resources { padding: 8px 0 0; border-bottom: 1px dashed #cbbca4; }
    #quick-links { display: grid; grid-template-columns: 1fr 1fr; padding-bottom: 7px; }
    #quick-links a { align-content: center; text-align: center; padding: 5px; font-size: 12px; text-wrap: balance; }
    #toggle-resources::after { content: " +"; }
    #toggle-resources[aria-expanded="true"]::after { content: " −"; }
    #cues summary { padding: 6px 0; font-size: 13px; }
    #cue-list p { overflow-wrap: anywhere; margin: 5px 0 8px; font-size: 13px; }
    #session-choice { text-align: center; padding-bottom: 5px; }
    #session-choice p { margin: 0 0 9px; font-size: 13px; }
    #session-choice button { font-size: 14px; width: auto; padding: 6px 12px; }
    #resume { color: var(--teal); }
    #fill { display: block; height: 100%; background: var(--teal); transition: width .25s; }
    .links { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 12px; }
    .links a { border: 1px solid #c6cab1; border-radius: 8px; padding: 6px 9px; font-size: 13px; font-weight: 650;
      text-decoration: none; color: var(--teal); background: #f6f2d8; overflow-wrap: anywhere; }
    .links a[target="_blank"]::after { content: " ↗"; }
    details { border-top: 1px dashed #cbbca4; }
    summary { list-style: none; color: var(--teal); padding: 10px 0; font-weight: 700; }
    summary::after { content: "+"; float: right; font: 18px/1 system-ui; }
    details[open] summary::after { content: "−"; }
    details p { margin: 0 0 9px; }
    label { display: block; margin: 3px 0 5px; font-weight: 600; font-size: 13px; }
    input, textarea, select { width: 100%; border: 1px solid #af9e83; border-radius: 8px; background: #fffdf6; padding: 8px; margin-bottom: 8px; }
    textarea { resize: vertical; min-height: 68px; display: block; }
    .save { background: var(--teal); color: white; padding: 8px 12px; border-radius: 8px; margin-bottom: 10px; }
    .buttons { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; }
    #pop-action { color: var(--teal); font-weight: 650; }
    #pop-target { background: #f7e9cb; border-radius: 12px; padding: 12px; }
    #pop-target label { margin-top: 0; }
    #pop-target .tab-option { display: flex; gap: 7px; align-items: center; margin: 4px 0 0; }
    #pop-new-tab { width: 16px; height: 16px; accent-color: var(--teal); margin: 0; }
    #pop-help { margin: 12px 0 0; font-size: 13px; }
    .link-row { padding: 9px; margin-bottom: 8px; background: #f7e9cb; border-radius: 10px; }
    .link-row input { margin: 0; }
    .link-row label { margin: 0; flex: 1; min-width: 0; }
    .link-row .tab-option { display: flex; align-items: center; gap: 7px; margin-top: 8px; cursor: pointer; }
    .link-row .link-tab { width: 16px; height: 16px; accent-color: var(--teal); }
    .link-row .buttons { gap: 6px; align-items: center; flex-wrap: nowrap; margin-bottom: 6px; }
    .remove { color: #952b26; font-size: 18px; }
    .tools { display: flex; gap: 6px; margin: 4px 0 10px; flex-wrap: wrap; }
    .tools button, #edit-cues { color: var(--teal); background: #efe4c6; border-radius: 8px; font-size: 13px; }
    #edit-cues { margin-bottom: 10px; }
    #welcome { text-align: center; margin: 0 0 12px; }
    #transfer p { font-size: 13px; overflow-wrap: anywhere; }
    #update-badge { padding: 3px 8px; border-radius: 20px; background: var(--gold); color: var(--ink);
      font: bold 12px/1.4 "Segoe UI", system-ui, sans-serif; }
    #panel-updates { position: sticky; bottom: 0; }
    #panel-updates #update-note { border: 0; border-top: 1px solid #d9a13a; border-radius: 0;
      padding: 0; background: var(--gold); font-size: 13px; }
    #panel-updates #update-link { padding: 7px; color: var(--ink); }
    #panel-updates #update-link:focus-visible { outline-offset: -4px; }
    #panel-updates #update-note small { display: none; }
    #update-note { border: 1px dashed #ad7127; border-radius: 12px; background: #ffe6a5; padding: 10px; text-align: center; }
    #update-link { display: block; font-weight: 750; color: var(--teal); }
    #update-note small { display: block; margin-top: 3px; }
    #about { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; border-top: 1px dashed #cbbca4;
      padding-top: 10px; margin-top: 6px; color: #695d4c; font-size: 12px; }
    #about span { margin-right: auto; }
    #about a { color: var(--teal); font-weight: 650; text-decoration: none; }
    #about a:hover { text-decoration: underline; }
    #check-now { flex-basis: 100%; background: #f6f2d8; border: 1px solid #c6cab1; border-radius: 8px; color: var(--teal); font-size: 13px; }
    #check-status { margin: 0; width: 100%; text-align: center; }
    #check-status:empty { display: none; }
    #review { padding: 10px; background: #f7e9cb; border-radius: 10px; margin-bottom: 8px; }
    #review-text { white-space: pre-line; max-height: 170px; overflow: auto; }
    .error { color: #941919; }
    .reveal { position: fixed; inset: 0; display: grid; place-items: center; overflow: hidden; pointer-events: none;
      background: radial-gradient(ellipse at center,#24182b52,transparent 72%); animation: fade 2.25s both; }
    .reveal-card { position: relative; max-width: min(740px,calc(100vw - 44px)); padding: 26px clamp(22px,5vw,60px) 32px;
      border: 6px solid var(--red); border-radius: 30px; background: var(--paper); text-align: center;
      box-shadow: inset 0 0 0 4px var(--gold),0 0 0 3px var(--ink),0 9px var(--ink),0 20px 60px #21162b66;
      animation: pop .35s both; z-index: 1; }
    .reveal-card .bucket { font-size: 78px; margin: -63px 0 8px; }
    .reveal-card .eyebrow { font-size: 15px; }
    .reveal-name { display: block; margin-top: 8px; font: bold clamp(30px,6vw,74px)/1.05 Georgia,serif; color: var(--teal); overflow-wrap: anywhere; }
    .kernel { position: absolute; top: 50%; left: 50%; width: 18px; height: 18px; border-radius: 50%; background: #ffc662;
      box-shadow: 7px -5px #fff6cf,-5px -4px #f5a851; animation: burst 1s cubic-bezier(.14,.75,.3,1) both; }
    .kernel:nth-child(3n) { border-radius: 1px; width: 10px; background: var(--red); box-shadow: none; }
    @keyframes fade { 0%,80% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes pop { from { transform: scale(.55) rotate(-6deg); opacity: 0; } 70% { transform: scale(1.05); } to { transform: scale(1); opacity: 1; } }
    @keyframes burst { from { transform: scale(.4); opacity: 1; } 65% { opacity: 1; }
      to { transform: translate(var(--x),var(--y)) rotate(var(--turn)); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .reveal, .reveal-card { animation: none; } #fill { transition: none; } }
  `);
  if (playground) {
    styles.insertRule(':host { position: static; display: block; }', styles.cssRules.length);
    styles.insertRule('.panel { max-height: none; width: min(360px, 100%); }', styles.cssRules.length);
    styles.insertRule('.shell { display: block; }', styles.cssRules.length);
    styles.insertRule('#close, [data-section="about"] { display: none; }', styles.cssRules.length);
    styles.insertRule('.reveal { z-index: 100; }', styles.cssRules.length);
  }
  panel.adoptedStyleSheets = [styles];
  panel.innerHTML = `
    <div class="shell">
      <section class="panel" id="panel" aria-label="Standup Popcorn" hidden>
        <div class="head">
          <span id="team"></span><span id="count"></span>
          <button class="icon-button" id="open-settings" type="button" aria-label="Team settings" title="Team settings">⚙</button>
          <div class="panel-actions">
            <button class="icon-button" id="pin-view" type="button" aria-label="Pin Presentation view" aria-pressed="false" title="Pin open"><span aria-hidden="true">📌</span></button>
            <button class="icon-button" id="close" type="button" aria-label="Close Popcorn" title="Close Popcorn">×</button>
          </div>
        </div>
        <div id="pin-tip" hidden>Use 📌 to keep controls open after each pop. <button id="dismiss-tip">Don’t show again</button></div>
        <div id="finish-tip" role="status" hidden>Finish round to see your insights</div>
        <div class="stage">
          ${bucket}
          <div role="status" aria-atomic="true"><small id="returning" hidden>Back to</small><strong id="speaker" dir="auto"></strong><small id="compact-count"></small></div>
          <span id="idle-clock" role="timer" aria-label="Speaker time remaining" hidden></span>
          <button id="timer-toggle" title="Change the speaker timer for this round">
            <span id="clock" role="timer"></span><span id="timer-label"></span>
          </button>
          <button class="primary" id="quick-pop">Pop</button>
          <button id="expand" aria-expanded="false" aria-controls="panel-controls">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
              <path d="M4.5 12.5 10 7l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button id="move-panel" title="Drag to a corner or click to move" aria-label="Move panel to next corner">⠿</button>
        </div>
        <div id="compact-actions" hidden>
          <button data-skip="deferred">Come back later</button>
          <button data-skip="skipped">Skip today</button>
          <button id="quick-undo">↶ Undo pick</button>
        </div>
        <div class="body" id="panel-controls">
          <div id="project-setup" hidden>
            <p>Enable Popcorn for <strong id="project-name"></strong>?</p>
            <button id="enable" class="primary">Use this project</button>
          </div>
          <div id="session-choice" hidden>
            <p id="session-info"></p>
            <button class="primary" id="new-session">Start new session</button>
            <button id="resume">Resume</button>
          </div>
          <div id="meeting" hidden>
            <p id="welcome" hidden>Open Team settings to add speakers or import a setup.</p>
            <div class="draw-row">
              <button class="primary" id="draw">Pop a name</button>
              <select id="manual" aria-label="Call on someone"></select>
            </div>
            <div id="turn-actions">
              <button id="skip-later" type="button">Come back later</button>
              <button id="skip-round" type="button">Skip today</button>
            </div>
            <nav class="links" id="speaker-links" aria-label="Links for the current speaker" hidden></nav>
            <details id="round">
              <summary>Round details<span id="track" aria-hidden="true"><span id="fill"></span></span></summary>
              <ul id="round-list" aria-label="Speaker status"></ul>
            </details>
            <div id="resources" hidden>
              <nav class="links" id="quick-links" aria-label="Team links" hidden></nav>
              <details id="cues">
                <summary>Update cues</summary>
                <div id="cue-list"></div>
                <button id="edit-cues">Edit cues</button>
              </details>
            </div>
            <div class="session-tools">
              <button id="toggle-resources" aria-expanded="false" aria-controls="resources">Links &amp; cues</button>
              <button id="undo">↶ Undo pick</button>
              <button id="reset">New session</button>
            </div>
          </div>
          <p class="error" id="error" role="alert" hidden></p>
        </div>
        <div id="panel-updates">
          <div id="update-note" hidden>
            <a id="update-link" href="https://github.com/aviram-shubeili/standup-popcorn/releases/latest" target="_blank" rel="noopener noreferrer"></a>
            <small>Downloads the ZIP and opens the update guide.</small>
          </div>
        </div>
      </section>
      <button class="launch" id="launch" aria-controls="panel" aria-expanded="false">${bucket} Popcorn <span id="update-badge" hidden>Update</span></button>
    </div>
    <dialog class="notice" id="confirm-undo" aria-labelledby="undo-title">
      <h3 id="undo-title">Undo pick?</h3>
      <p id="undo-detail"></p>
      <form method="dialog"><button autofocus>Keep speaker</button><button class="primary" id="return-speaker">Return to draw</button></form>
    </dialog>
    <dialog class="notice" id="summary" aria-labelledby="summary-title">
      <header>
        ${bucket}
        <div><div id="summary-team"></div><h3 id="summary-title" tabindex="-1" autofocus>Round insights</h3></div>
      </header>
      <div class="insights">
        <div id="metrics">
          <span><strong id="participation"></strong>Spoke</span>
          <span id="elapsed-metric"><strong id="elapsed"></strong>Standup</span>
          <span id="average-metric"><strong id="turn-average"></strong>Avg. turn</span>
          <span id="skip-metric"><strong id="skip-count"></strong>Skipped</span>
        </div>
        <div id="summary-trend" class="trend"></div>
        <p id="history-status"></p>
        <h4 id="turn-question"></h4>
        <div id="turn-key" hidden><span>This round</span><span>7-day average</span></div>
        <ol id="speaker-order" aria-labelledby="turn-question"></ol>
        <p id="missed"></p>
        <p id="time-note"></p>
      </div>
      <form method="dialog"><button class="primary">Done</button></form>
    </dialog>
    <dialog id="settings" aria-labelledby="settings-title">
      <header class="settings-header">
        <div>${bucket}<h2 id="settings-title">Team settings</h2></div>
        <button id="close-settings" type="button" aria-label="Close settings">×</button>
      </header>
      <div class="settings-layout">
        <nav id="settings-nav" aria-label="Settings sections">
          <button type="button" data-section="setup" id="setup-nav">Setup guide</button>
          <button type="button" data-section="members">Team members</button>
          <button type="button" data-section="links">Quick links</button>
          <button type="button" data-section="after-pop">After a pop</button>
          <button type="button" data-section="timing">Timer &amp; stats</button>
          <button type="button" data-section="prompts">Update cues</button>
          <button type="button" data-section="transfer">Import &amp; export</button>
          <button type="button" data-section="about">About &amp; updates</button>
        </nav>
        <div class="settings-content">
          <section id="settings-setup" class="settings-section" hidden>
            <h3>How would you like to set up Popcorn?</h3>
            <p>Settings for <strong id="settings-project"></strong> stay in this browser.</p>
            <button id="first-import">Import team settings<small>Choose a teammate’s JSON file and review it before applying.</small></button>
            <button id="from-agent">Set up with an agent<small>Copy a prompt to create a team file with your assistant.</small></button>
            <button id="tour">Take the setup tour<small>Start with speakers, then choose links, actions, timing and cues.</small></button>
          </section>
          <div id="guide" role="status" hidden><strong id="step"></strong><p id="hint"></p></div>
          <form id="team-form" novalidate>
            <section id="settings-members" class="settings-section">
              <h3>Team members</h3>
              <label for="team-name">Team name</label>
              <input id="team-name" maxlength="80" placeholder="Optional">
              <label for="panel-default">Panel view</label>
              <select id="panel-default"><option value="compact">Compact after each pop</option><option value="pinned">Pinned open</option></select>
              <p>Use the name you want to announce. Add the Azure DevOps email to open that person’s assigned work.</p>
              <div class="member-head" aria-hidden="true"><span>Speaker name</span><span>Azure DevOps email (optional)</span></div>
              <div id="members"></div>
              <div class="tools"><button type="button" id="add-member">+ Add member</button></div>
              <details id="bulk-members">
                <summary>Paste a list of names</summary>
                <label for="names">One name per line</label>
                <textarea id="names" rows="4" maxlength="4000" placeholder="Paste your team list"></textarea>
                <button type="button" id="add-names">Add names</button>
              </details>
              <p class="error" id="members-error" role="alert" hidden></p>
            </section>
            <section id="settings-links" class="settings-section" hidden>
              <h3>Quick links</h3>
              <p>Use speaker filtering on Azure DevOps backlog links that support Assigned To.</p>
              <div id="team-links"></div>
              <div class="tools">
                <button type="button" id="add-link">+ Add link</button>
                <button type="button" id="current-link">+ Use this page</button>
              </div>
              <p class="error" id="links-error" role="alert" hidden></p>
            </section>
            <section id="settings-after-pop" class="settings-section" hidden>
              <h3>After a pop</h3>
              <p>Choose what happens after the celebration, whether you pop a name or call on someone.</p>
              <label for="pop-action">Action</label>
              <select id="pop-action">
                <option value="none">Stay on this page</option>
                <option value="speaker">Open the speaker’s work</option>
                <option value="link">Open the same link for everyone</option>
              </select>
              <div id="pop-target" hidden>
                <label for="pop-link">Destination</label>
                <select id="pop-link"></select>
                <label id="pop-custom">URL<input id="pop-url" type="url" placeholder="https://…"></label>
                <label class="tab-option"><input id="pop-new-tab" type="checkbox">Open in a new tab ↗</label>
                <p id="pop-help"></p>
              </div>
              <p class="error" id="pop-error" role="alert" hidden></p>
            </section>
            <section id="settings-timing" class="settings-section" hidden>
              <h3>Timer &amp; stats</h3>
              <div id="timer-options">
                <label><input id="timer-default" type="checkbox">Show timer by default</label>
                <label>Seconds per speaker<input id="timer-seconds" type="number" min="5" max="3600"></label>
                <label><input id="track-time" type="checkbox">Keep 7 days of speaking-time stats</label>
              </div>
              <label id="history-label"><input id="keep-history" type="checkbox" aria-describedby="history-help"> Save the last 12 standups</label>
              <small id="history-help">Dates, durations and speaker counts stay in this browser for this project. Uncheck and save to erase round history. Named turn times are separate.</small>
              <div id="settings-trend" class="trend" hidden></div>
              <details id="stats" hidden>
                <summary>Speaking time · Last 7 days</summary>
                <p>Average time from drawing a name to moving on. Turns over 15 minutes are ignored. Stored in this browser.</p>
                <ul id="stats-list"></ul>
              </details>
              <p class="error" id="timer-error" role="alert" hidden>Enter a whole number from 5 to 3600.</p>
            </section>
            <section id="settings-prompts" class="settings-section" hidden>
              <h3>Update cues</h3>
              <label for="cue-text">One prompt per line</label>
              <textarea id="cue-text" rows="6"></textarea>
              <div class="tools"><button type="button" id="default-cues">Use defaults</button></div>
            </section>
          </form>
          <section id="settings-about" class="settings-section" hidden>
            <h3>About &amp; updates</h3>
            <div id="settings-updates"></div>
            <footer id="about" aria-label="About Standup Popcorn" hidden>
              <span id="installed-version"></span>
              <a href="https://aviram-shubeili.github.io/standup-popcorn/" target="_blank" rel="noopener noreferrer">Website ↗</a>
              <a href="https://github.com/aviram-shubeili/standup-popcorn" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <button id="check-now" type="button">Check for updates</button>
              <p id="check-status" role="status"></p>
            </footer>
          </section>
          <section id="settings-transfer" class="settings-section" hidden>
            <div id="agent" hidden>
              <h3>Set up with an agent</h3>
              <p>Copy this prompt into an assistant you trust with team data. It contains only examples. Answer its questions, then choose the JSON file it creates below.</p>
              <button id="copy" class="save">Copy prompt</button>
              <span role="status" id="copy-status"></span>
              <details><summary>Read the prompt</summary><textarea aria-label="Setup prompt" id="prompt" readonly rows="6"></textarea></details>
            </div>
            <h3 id="transfer-title">Import &amp; export</h3>
            <p id="export-info">The exported file includes saved names, Azure DevOps emails, links, and preferences. Review it before sharing.</p>
            <div class="tools">
              <button id="export">Export JSON</button>
              <button id="import">Import JSON</button>
              <input id="file" type="file" accept=".json,application/json" hidden>
            </div>
            <div id="review" hidden>
              <p id="review-text"></p>
              <p id="replace-warning">Replace this browser’s setup and start a fresh round? Unsaved edits will be lost.</p>
              <button id="apply" class="save">Replace setup</button>
              <button id="cancel-import">Discard file</button>
            </div>
            <p id="transfer-status" role="status"></p>
          </section>
        </div>
      </div>
      <footer class="settings-footer">
        <p class="error" id="settings-error" role="alert" hidden></p>
        <button id="back" hidden>← Back</button>
        <button id="cancel-settings" type="button">Cancel</button>
        <button class="save" id="save-team" type="submit" form="team-form">Save team settings</button>
      </footer>
    </dialog>
    <div id="nudge" role="status" hidden><strong>🍿 Leave some popcorn for others!</strong></div>
    <div id="reveal-layer"></div>
    <template id="reveal-template">
      <div class="reveal">
        <div class="reveal-card">
          ${bucket}
          <span class="eyebrow">✦ Up next ✦</span>
          <strong class="reveal-name"></strong>
          <div class="reveal-actions">
            <button data-skip="deferred">Come back later</button>
            <button data-skip="skipped">Skip today</button>
          </div>
        </div>
      </div>
    </template>`;
  if (playground) document.getElementById('demo').append(host);
  else {
    function attach() {
      if (document.querySelector('standup-popcorn')) return standDown();
      document.documentElement.append(host);
      // Older builds do not check for us. Yield once if one mounts later.
      const observer = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes].some(node => node.localName === 'standup-popcorn'))) standDown();
      });
      observer.observe(document.documentElement, { childList: true });
      lifetime.signal.addEventListener('abort', () => observer.disconnect());
    }
    if (document.documentElement) attach();
    else document.addEventListener('DOMContentLoaded', attach, { once: true, signal: lifetime.signal });
  }

  const find = id => panel.getElementById(id);
  let state = playground ? demoState : defaultState;
  let enabled = playground;
  find('project-name').textContent = project;
  let busy = true;
  let editingTeam = false;
  let confirmingReset = false;
  const meetingPanel = find('panel');
  const corners = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
  const handle = find('move-panel');
  handle.hidden = playground;
  let drag, dragged = false;
  function placePanel(corner = corners[0]) {
    host.style.inset = [
      corner.startsWith('top') ? '16px' : 'auto',
      corner.endsWith('right') ? '16px' : 'auto',
      corner.startsWith('bottom') ? '16px' : 'auto',
      corner.endsWith('left') ? '16px' : 'auto',
    ].join(' ');
  }
  function saveCorner(corner) {
    update(latest => ({ ...latest, corner }));
  }
  handle.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary || busy) return;
    const rect = host.getBoundingClientRect();
    dragged = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, rect };
    handle.setPointerCapture(event.pointerId);
  };
  handle.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const { left, top, width, height } = drag.rect;
    const x = Math.max(0, Math.min(innerWidth - width, left + dx));
    const y = Math.max(0, Math.min(innerHeight - height, top + dy));
    host.style.inset = y + 'px auto auto ' + x + 'px';
  };
  handle.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    dragged = drag.moved;
    drag = null;
    if (!dragged) return;
    const vertical = event.clientY < innerHeight / 2 ? 'top' : 'bottom';
    const horizontal = event.clientX < innerWidth / 2 ? 'left' : 'right';
    saveCorner(vertical + '-' + horizontal);
  };
  handle.onlostpointercapture = () => {
    if (drag) placePanel(state.corner);
    drag = null;
  };
  handle.onclick = event => {
    if (event.detail && dragged) return;
    saveCorner(corners[(corners.indexOf(state.corner ?? corners[0]) + 1) % corners.length]);
  };

  let controlsOpen = false;
  find('expand').onclick = () => {
    controlsOpen = !controlsOpen;
    if (!controlsOpen) showResources(false);
    render();
    if (controlsOpen) find('pin-view').focus();
  };
  find('dismiss-tip').onclick = () => update(latest => ({ ...latest, tipDismissed: true }));

  function withTeamSettings(stored) {
    if (!stored) return defaultState;
    // Versions before 0.14 only recorded dates with the timer or stats enabled.
    const started = stored.turnStarted || stored.speakingSince;
    const sessionDay = stored.sessionDay ?? (started ? localDay(new Date(started)) : null);
    return { ...stored, sessionDay, team: { ...defaultTeam, ...stored.team } };
  }

  const timerEnabled = round => round.showTimer ?? round.team.timer.enabled;
  let tick, dismiss, activeDeadline;
  function stopClock() {
    clearTimeout(tick);
    clearTimeout(dismiss);
    find('finish-tip').hidden = true;
    find('nudge').hidden = true;
    activeDeadline = null;
  }
  lifetime.signal.addEventListener('abort', stopClock);

  function renderClock(current, hidden) {
    const visible = !hidden && enabled && state.expanded && state.names.length > 0;
    const on = visible && timerEnabled(state);
    const toggle = find('timer-toggle');
    toggle.disabled = busy;
    toggle.setAttribute('aria-pressed', String(on));
    toggle.title = on ? 'Hide timer' : 'Show timer';
    toggle.setAttribute('aria-label', toggle.title);
    find('timer-label').textContent = toggle.title;
    const clock = find('clock');
    const idleClock = find('idle-clock');
    const deadline = on && current && state.turnStarted
      ? state.turnStarted + state.team.timer.seconds * 1000 : null;
    const expired = deadline && deadline <= Date.now();
    toggle.hidden = !visible || !!expired || (on && !!state.betweenTurns);
    clock.hidden = !on || toggle.hidden;
    idleClock.hidden = !deadline || !!expired;
    if (activeDeadline !== deadline) stopClock();
    find('finish-tip').hidden = !deadline || deadline > Date.now() || !!remaining().length;
    if (!on || (deadline && deadline === activeDeadline)) return;
    activeDeadline = deadline;
    function refresh(initial) {
      const left = deadline ? Math.max(0, deadline - Date.now()) : state.team.timer.seconds * 1000;
      if (deadline && !left) {
        toggle.hidden = clock.hidden = idleClock.hidden = true;
        if (!remaining().length) {
          find('finish-tip').hidden = false;
        } else if (!initial && !document.hidden && Date.now() - deadline < 3000) {
          find('nudge').hidden = false;
          dismiss = setTimeout(() => { find('nudge').hidden = true; }, 4000);
        }
        return;
      }
      const seconds = Math.ceil(left / 1000);
      clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
      idleClock.textContent = clock.textContent;
      if (deadline) tick = setTimeout(() => refresh(false), left % 1000 || 1000);
    }
    refresh(true);
  }

  function currentSpeaker(round) {
    return round.betweenTurns ? undefined : round.picked.at(-1);
  }

  function remaining(round = state) {
    const available = round.names.filter(name => !round.picked.includes(name) && !round.skipped?.includes(name));
    const deferred = (round.deferred ?? []).filter(name => available.includes(name));
    return [...available.filter(name => !deferred.includes(name)), ...deferred];
  }

  const statsWindow = 7 * 24 * 60 * 60 * 1000;
  function recentTurns(round, now = Date.now()) {
    return (round.speakingTimes ?? []).filter(turn => turn.at > now - statsWindow);
  }

  function finishTurn(round, now) {
    const history = recentTurns(round, now);
    const name = currentSpeaker(round);
    const ms = now - round.speakingSince;
    if (round.team.trackTime && name && round.speakingSince && ms > 0 && ms <= 15 * 60 * 1000) {
      history.push({ name, ms, at: now });
    }
    return history;
  }

  function renderStats() {
    if (find('settings').open) renderTrend(find('settings-trend'), state.roundHistory ?? []);
    find('stats').hidden = !state.team.trackTime;
    if (!state.team.trackTime) return;
    const turns = recentTurns(state);
    const rows = state.names.flatMap(name => {
      const samples = turns.filter(turn => turn.name === name);
      if (!samples.length) return [];
      const average = Math.round(samples.reduce((sum, turn) => sum + turn.ms, 0) / samples.length / 1000);
      return [name + ' · ' + average + 's avg · ' + samples.length + (samples.length === 1 ? ' turn' : ' turns')];
    });
    find('stats-list').replaceChildren(...(rows.length ? rows : ['No completed turns yet.']).map(text => {
      const row = document.createElement('li');
      row.textContent = text;
      return row;
    }));
  }

  function externalLink(address) {
    const url = teamUrl(address);
    return !!url && url.origin !== 'https://dev.azure.com';
  }

  function showPopTarget() {
    const action = find('pop-action').value;
    find('pop-target').hidden = action === 'none';
    find('pop-custom').hidden = !!find('pop-link').value;
    find('pop-help').textContent = (action === 'speaker'
      ? 'Use an Azure DevOps backlog that supports Assigned To. For speakers without an Azure email, Popcorn stays on this page.'
      : 'This opens the saved URL without adding any speaker information.') +
      (playground ? ' Automatic navigation only runs in the extension.' : '');
  }

  function populatePopLinks(selected) {
    const options = [...find('team-links').children].map(row => {
      const label = row.querySelector('.link-label').value.trim();
      const option = new Option(label || 'Untitled link', row.dataset.id);
      option.disabled = find('pop-action').value === 'speaker' &&
        teamUrl(row.querySelector('.link-url').value)?.origin !== 'https://dev.azure.com';
      return option;
    });
    find('pop-link').replaceChildren(...options, new Option('Custom URL…', ''));
    find('pop-link').value = selected;
    showPopTarget();
  }

  function selectPopLink() {
    const row = [...find('team-links').children].find(item => item.dataset.id === find('pop-link').value);
    find('pop-new-tab').checked = row ? row.querySelector('.link-tab').checked : externalLink(find('pop-url').value);
    showPopTarget();
  }

  function linkRow({ id = crypto.randomUUID(), label = '', url = '', newTab = externalLink(url), forSpeaker = false } = {}) {
    const row = document.createElement('div');
    row.className = 'link-row';
    row.dataset.id = id;
    row.innerHTML = `
      <div class="buttons">
        <label>Link name<input class="link-label" placeholder="Sprint backlog"></label>
        <button type="button" class="remove" aria-label="Remove link">×</button>
      </div>
      <label>URL<input class="link-url" type="url" placeholder="https://…"></label>
      <label class="tab-option"><input class="link-tab" type="checkbox">Open in a new tab ↗</label>
      <label class="tab-option"><input class="link-speaker" type="checkbox">Show a link filtered to the speaker</label>`;
    row.querySelector('.link-label').value = label;
    const address = row.querySelector('.link-url');
    const tab = row.querySelector('.link-tab');
    const speaker = row.querySelector('.link-speaker');
    address.value = url;
    tab.checked = newTab;
    speaker.checked = forSpeaker;
    let auto = newTab === externalLink(url);
    tab.addEventListener('change', () => { auto = false; });
    address.addEventListener('input', () => {
      if (auto) tab.checked = externalLink(address.value);
    });
    row.querySelector('.remove').addEventListener('click', () => {
      editingTeam = true;
      if (find('pop-link').value === row.dataset.id) {
        find('pop-action').value = 'none';
        find('pop-link').value = '';
      }
      row.remove();
      find('links-error').hidden = true;
      find('add-link').focus();
    });
    return row;
  }

  function destination(link, speaker) {
    const url = teamUrl(link.url);
    if (!url) return null;
    if (link.forSpeaker) {
      const assignee = state.team.assignees.find(([name]) => name === speaker)?.[1];
      if (url.origin !== 'https://dev.azure.com' || !assignee || assignee.toLowerCase() === '@me') return null;
      url.searchParams.set('System.AssignedTo', assignee);
    }
    return url.href;
  }

  function popDestination(config, links) {
    if (!config) return null;
    const address = config.linkId ? links.find(link => link.id === config.linkId)?.url : config.url;
    const url = typeof address === 'string' && teamUrl(address);
    if (!url || typeof config.newTab !== 'boolean') return null;
    if (config.action === 'speaker' && url.origin !== 'https://dev.azure.com') return null;
    if (config.action !== 'speaker' && config.action !== 'link') return null;
    return { url: url.href, forSpeaker: config.action === 'speaker', newTab: config.newTab };
  }

  function prepareAfterPop(speaker) {
    if (playground || !state.team.afterPop) return;
    const target = popDestination(state.team.afterPop, state.team.links);
    const url = target && destination(target, speaker);
    if (!url || (!target.newTab && url === location.href)) return;
    const originPage = location.href;
    return () => {
      if (location.href !== originPage) return;
      const active = popDestination(state.team.afterPop, state.team.links);
      if (active && active.newTab === target.newTab && destination(active, speaker) === url) {
        quickLink('', url, target.newTab).click();
      }
    };
  }

  function quickLink(label, url, newTab) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    if (newTab) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = 'Opens in a new tab';
      link.setAttribute('aria-label', label + ' (opens in a new tab)');
    }
    return link;
  }

  function memberRow(name = '', assignee = '') {
    const row = document.createElement('div');
    row.className = 'member-row';
    row.innerHTML = '<input class="member-name" dir="auto" aria-label="Speaker name" placeholder="Speaker name" maxlength="4000">' +
      '<input class="member-email" dir="ltr" aria-label="Azure DevOps email" placeholder="Email or filtered URL" spellcheck="false" maxlength="4000">' +
      '<button type="button" class="remove" aria-label="Remove member">×</button>';
    row.querySelector('.member-name').value = name;
    row.querySelector('.member-email').value = assignee;
    row.querySelector('.remove').addEventListener('click', () => {
      editingTeam = true;
      const next = row.nextElementSibling ?? row.previousElementSibling;
      row.remove();
      (next?.querySelector('.member-name') ?? find('add-member')).focus();
    });
    return row;
  }

  function memberRows() {
    return [...find('members').children];
  }

  find('prompt').value = `Help me set up Standup Popcorn for Azure DevOps. Ask one short question at a time, skipping anything already answered. Only speaker names are required. Never invent people, addresses or destinations. Don't request credentials or include tokens.

1. Ask for speakers and an optional team name. Offer optional Azure DevOps emails now or when needed for filtering.
2. Invite me to paste quick links together, such as sprint backlogs, boards, saved query results, dashboards or external notes. Suggest short labels. Default newTab to false for https://dev.azure.com and true elsewhere unless I prefer otherwise.
3. Review Azure DevOps links before saving. Preserve encoding, unrelated filters, query IDs and fragments.
   - For a backlog like /_sprints/backlog/Team/Project/Area/PI/Sprint, offer to keep the pinned sprint or try /_sprints/backlog/Team for the current sprint. Show the proposed URL and recommend checking it opens the intended sprint. Only shorten a clear iteration path with my agreement. Ask before removing any planning or iteration filters.
   - Treat the URL parameter name as case-sensitive. Use exactly System.AssignedTo. Preserve the original capitalization of each email when decoding and storing it. If a typed address differs in case from a working filtered link, ask which to use.
   - If System.AssignedTo is present, offer to remove it for a shared view. Keep deliberate personal links intact. A single decoded email can be mapped to a speaker if I confirm who it belongs to. Never use @Me as a speaker identity.
4. Ask “Which of these links, if any, should also show a link filtered to the speaker?” List eligible labels only. Consider https://dev.azure.com backlogs, boards, taskboards and query results that support the System.AssignedTo URL filter. If unsure, ask for a sample filtered URL. Skip dashboards, individual items, external sites and unsupported views. Set forSpeaker true only for selected links. Remove existing System.AssignedTo values from their shared base URLs. Popcorn adds the speaker's address at runtime. Keep one link per view, not one per person.
5. Offer to keep, edit or remove the example update cues. Ask about showing the timer by default (timer.enabled, whole seconds from 5 to 3600). Separately offer seven days of speaking-time stats in this browser (trackTime, off unless requested).
6. Finish with a separate question even if no shortcuts were selected. “After a pop or a manual pick, should Popcorn stay here, open the speaker’s work, or open the same link for everyone?” Default to staying (afterPop null). For either open action, ask which single saved link or custom HTTPS URL, then ask this tab or a new tab. Suggest the destination's tab setting. Speaker mode requires a compatible Azure DevOps URL as above, even for a custom destination. It works independently of forSpeaker. Without a mapped email, that speaker gets no filtered shortcut or automatic speaker navigation.

Confirm a summary including cleaned URLs, mappings, shortcuts and the after-pop choice before creating standup-popcorn.json. Use valid UTF-8 JSON. This example shows an opted-in speaker action, not a default:
${JSON.stringify({
    format: 'standup-popcorn', version: 1,
    team: {
      name: 'Example',
      links: [
        { id: 'sprint', label: 'Sprint', url: 'https://dev.azure.com/example/project/_sprints/backlog/Team', newTab: false, forSpeaker: true },
        { id: 'notes', label: 'Notes', url: 'https://example.org/notes', newTab: true, forSpeaker: false },
      ],
      timer: defaultTimer, trackTime: false, assignees: [['Alex', 'alex@example.org'], ['Sam', 'sam@example.org']],
      afterPop: { action: 'speaker', linkId: 'sprint', newTab: false },
    },
    names: ['Alex', 'Sam'], cues: defaultCues,
  }, null, 2)}
Replace all example data. Give each link a unique nonblank string id. For afterPop use null or an object with action "speaker" or "link" (same for everyone), boolean newTab and exactly one of linkId (matching a saved id) or url (custom). Use assignees as [exact speaker name, supplied email] pairs, at most one per speaker, or []. Limit mappings to 4000 characters rendered as name = email on separate lines.
Use an empty string for no team name (maximum 80 characters), [] for no links or no cues. Use nonblank single-line strings, unique speaker names ignoring case (at least one, 4000 characters total including line breaks), and HTTPS URLs without login details. If possible save in Downloads without overwriting an existing file, otherwise offer a download or give me the JSON to save. Tell me where it is and ask me to return to Popcorn, choose the file, review and apply it. No refresh needed.`;
  find('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(find('prompt').value);
      find('copy-status').textContent = 'Copied. Paste the prompt into your agent.';
    } catch {
      find('prompt').parentElement.open = true;
      find('prompt').select();
      find('copy-status').textContent = 'Copy the selected prompt with Ctrl+C or ⌘C.';
    }
  };

  const tour = [
    ['members', 'Add at least one speaker. You can save at the end or cancel to discard edits.'],
    ['links', 'Optional · Add a shortcut to your board or dashboard. “Use this page” keeps your filters.'],
    ['after-pop', 'Optional · Stay here or automatically open a link when a speaker is picked.'],
    ['timing', 'Optional · Set a time limit or keep speaking stats locally.'],
    ['prompts', 'Keep or edit the questions shown under Update cues. Save to finish.'],
  ];
  let tourStep = -1;
  find('settings-project').textContent = project;
  if (playground) find('settings-setup').querySelector('p').textContent = 'Try the guide with sample data. Refresh the page to reset the playground.';

  function showSettingsSection(section, mode = '') {
    tourStep = mode === 'tour' ? tour.findIndex(([id]) => id === section) : -1;
    find('guide').hidden = tourStep < 0;
    find('back').hidden = !mode;
    find('agent').hidden = mode !== 'agent';
    const importing = mode === 'agent' || mode === 'file';
    find('transfer-title').textContent = importing ? 'Import team settings' : 'Import & export';
    find('export-info').hidden = importing;
    find('export').hidden = importing;
    find('import').textContent = importing ? 'Choose JSON file' : 'Import JSON';
    if (section !== 'transfer') clearImport();
    if (tourStep >= 0) {
      find('step').textContent = `Step ${tourStep + 1} of ${tour.length}`;
      find('hint').textContent = tour[tourStep][1];
    }
    find('save-team').textContent = tour[tourStep + 1] && tourStep >= 0 ? 'Next →'
      : !state.names.length ? 'Start my standup' : playground ? 'Save changes' : 'Save team settings';
    find('settings-setup').parentElement.scrollTop = 0;
    for (const button of find('settings-nav').querySelectorAll('button')) {
      const active = button.dataset.section === section;
      button.setAttribute('aria-current', String(active));
      find('settings-' + button.dataset.section).hidden = !active;
    }
    if (section === 'after-pop') populatePopLinks(find('pop-link').value);
    find('save-team').hidden = section === 'setup' || section === 'transfer' || section === 'about';
    find(section === 'about' ? 'settings-updates' : 'panel-updates').append(find('update-note'));
  }

  function openSettings(section = !playground && !state.names.length ? 'setup' : 'members') {
    showSettingsSection(section);
    const dialog = find('settings');
    if (!dialog.open) {
      dialog.showModal();
      renderTrend(find('settings-trend'), state.roundHistory ?? []);
      if (!state.names.length && section === 'members') find('members').querySelector('.member-name')?.focus();
    }
  }

  function settingError(section, id, message, field) {
    showSettingsSection(section, tourStep >= 0 ? 'tour' : '');
    const error = find(id);
    error.textContent = message;
    error.hidden = false;
    field?.focus();
  }

  function assigneeValue(input) {
    let value = input.trim();
    if (/^https?:\/\//i.test(value)) {
      const url = teamUrl(value);
      if (url?.origin !== 'https://dev.azure.com') return '';
      const values = url.searchParams.getAll('System.AssignedTo');
      if (values.length !== 1) return '';
      value = values[0].trim();
    }
    const email = value.match(/<([^<>]+)>$/)?.[1].trim() ?? value;
    return /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email) ? email : '';
  }

  function renderRound(available, current) {
    if (!find('round').open) return;
    const rows = [];
    function add(name, status, skipped = false) {
      const row = document.createElement('li');
      const speaker = document.createElement('span');
      speaker.textContent = name;
      speaker.dir = 'auto';
      const label = document.createElement(name === current ? 'strong' : 'small');
      label.textContent = status;
      if (skipped) {
        const restore = document.createElement('button');
        restore.textContent = 'Add back';
        restore.setAttribute('aria-label', 'Add back ' + name + ' to the draw');
        restore.disabled = busy;
        restore.onclick = async () => {
          if (await update(latest => !latest.skipped?.includes(name) ? latest : ({
            ...latest,
            skipped: latest.skipped.filter(person => person !== name),
            deferred: latest.deferred?.filter(person => person !== name),
            lastSkip: latest.lastSkip?.speaker === name ? null : latest.lastSkip,
          }))) find('round').querySelector('summary').focus({ preventScroll: true });
        };
        label.append(restore);
      }
      row.append(speaker, label);
      rows.push(row);
    }
    state.picked.forEach((name, index) => {
      add(name, name === current ? 'Speaking' : 'Spoke');
      rows.at(-1).querySelector('span').prepend((index + 1) + '. ');
    });
    for (const name of available) add(name, state.deferred?.includes(name) ? 'Later' : 'Waiting');
    for (const name of state.skipped ?? []) add(name, 'Skipped', true);
    find('round-list').replaceChildren(...rows);
  }

  find('round').addEventListener('toggle', () => renderRound(remaining(), currentSpeaker(state)));

  function renderDrawControls() {
    const locked = busy || !!find('reveal-layer').firstElementChild;
    find('quick-pop').disabled = find('draw').disabled = locked;
    find('manual').disabled = locked || find('manual').hidden;
  }

  function render() {
    if (!playground && !drag) placePanel(state.corner);
    const available = remaining();
    const current = currentSpeaker(state);
    const pinned = !!state.panelPinned;
    const hasProgress = !!(state.picked.length || state.skipped?.length || state.deferred?.length);
    const previous = hasProgress && state.sessionDay !== today && (available.length > 0 || !!current);
    if (!hasProgress || !state.expanded || previous) confirmingReset = false;
    const choosing = previous || confirmingReset;
    if (!state.expanded || pinned) controlsOpen = false;
    const collapsible = !choosing && !pinned && state.names.length > 0;
    const compact = collapsible && !controlsOpen;
    meetingPanel.classList.toggle('compact', compact);
    find('expand').hidden = !collapsible;
    find('expand').title = compact ? 'Show controls' : 'Hide controls';
    find('expand').setAttribute('aria-label', find('expand').title);
    find('expand').setAttribute('aria-expanded', String(!compact));
    find('pin-tip').hidden = !collapsible || compact || state.tipDismissed;
    find('quick-pop').textContent = available.length ? 'Pop' : current ? 'Finish round' : 'New session';
    find('pin-view').hidden = !state.names.length;
    find('pin-view').setAttribute('aria-pressed', String(pinned));
    find('pin-view').title = pinned ? 'Unpin panel' : 'Pin open';
    find('pin-view').disabled = busy;
    const noDrawsLeft = state.names.length > 0 && !available.length;
    const tip = find('finish-tip');
    const target = panel.querySelector(compact ? '.stage' : '.draw-row');
    if (tip.nextElementSibling !== target) target.before(tip);
    renderClock(current, choosing || (noDrawsLeft && !current));
    if (choosing || !state.expanded || !state.names.length) find('round').open = false;
    find('project-setup').hidden = enabled;
    find('open-settings').hidden = !enabled;
    find('meeting').hidden = !enabled || choosing;
    find('session-choice').hidden = !choosing;
    find('new-session').disabled = find('resume').disabled = busy;
    find('resume').textContent = previous ? 'Resume' : 'Cancel';
    find('enable').disabled = busy;
    meetingPanel.hidden = !state.expanded;
    if (!state.expanded) showResources(false);
    find('launch').setAttribute('aria-expanded', String(state.expanded));
    let speakerLabel = state.names.length ? 'Ready to pop' : 'Add your team';
    if (state.names.length && !available.length && !current) speakerLabel = 'All done!';
    if (state.lastSkip?.kind === 'deferred') speakerLabel = state.lastSkip.speaker + ' will come back later';
    if (state.lastSkip?.kind === 'skipped') speakerLabel = 'Skipped ' + state.lastSkip.speaker + ' for today';
    const question = previous ? 'New standup?' : 'Start over?';
    find('speaker').textContent = !enabled ? 'Set up Popcorn' : choosing ? question : current || speakerLabel;
    const reveal = find('reveal-layer').firstElementChild;
    if (reveal && (choosing || !state.expanded || reveal.dataset.speaker !== current)) reveal.remove();
    const total = state.names.length;
    find('welcome').hidden = !!total;
    find('apply').disabled = busy;
    find('export').disabled = busy;
    find('cue-list').replaceChildren(...(state.cues ?? defaultCues).map(cue => {
      const prompt = document.createElement('p');
      prompt.textContent = cue;
      return prompt;
    }));
    const skipped = state.skipped?.length ?? 0;
    const count = available.length ? `${available.length} of ${total} left to draw` : current ? 'Last speaker' : 'Round complete';
    const progress = skipped ? count + ' · ' + skipped + ' skipped' : count;
    find('count').textContent = progress;
    find('compact-count').textContent = state.picked.length + '/' + total + (skipped ? ' · ' + skipped + ' skipped' : '');
    find('returning').hidden = choosing || !current || !state.deferred?.includes(current);
    find('round').hidden = !total;
    renderRound(available, current);
    find('count').hidden = !total;
    if (choosing) {
      find('session-info').textContent = previous ? progress
        : 'Everyone goes back in the draw. Your team settings and saved stats stay the same.';
      if (previous) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        find('count').textContent = state.sessionDay === localDay(yesterday) ? 'Yesterday' : state.sessionDay || 'Saved session';
      }
    }
    find('fill').style.width = total ? `${100 * (state.picked.length + skipped) / total}%` : '0%';
    find('manual').hidden = !available.length;
    find('draw').hidden = !total;
    find('draw').textContent = !noDrawsLeft ? 'Pop a name' : current ? 'Finish round' : 'New session';
    find('turn-actions').hidden = !current;
    find('skip-later').hidden = !available.length;
    find('skip-later').disabled = busy;
    find('skip-round').disabled = busy;
    find('reset').hidden = !hasProgress || noDrawsLeft;
    find('undo').hidden = !current && !state.lastSkip;
    find('undo').disabled = busy;
    find('undo').textContent = state.lastSkip ? '↶ Undo skip' : '↶ Undo pick';
    find('compact-actions').hidden = find('undo').hidden;
    find('quick-undo').textContent = find('undo').textContent;
    find('quick-undo').disabled = busy;
    for (const button of panel.querySelectorAll('[data-skip]')) {
      button.hidden = !current || (button.dataset.skip === 'deferred' && !available.length);
      button.disabled = busy;
    }
    find('reset').disabled = busy;
    find('launch').disabled = busy;
    find('close').disabled = busy;
    renderDrawControls();
    find('manual').replaceChildren(
      new Option('Call on someone', ''),
      ...available.map(name => new Option(name, name))
    );
    find('team').textContent = state.team.name || 'Popcorn';
    find('save-team').disabled = busy;
    if (!editingTeam) {
      find('panel-default').value = pinned ? 'pinned' : 'compact';
      find('team-name').value = state.team.name;
      find('timer-default').checked = state.team.timer.enabled;
      find('timer-seconds').value = state.team.timer.seconds;
      find('track-time').checked = state.team.trackTime;
      find('keep-history').checked = state.keepHistory !== false;
      const assignees = new Map(state.team.assignees);
      find('members').replaceChildren(...(state.names.length
        ? state.names.map(name => memberRow(name, assignees.get(name)))
        : [memberRow()]));
      find('cue-text').value = (state.cues ?? defaultCues).join('\n');
      find('team-links').replaceChildren(...state.team.links.map(linkRow));
      const action = state.team.afterPop;
      find('pop-action').value = action?.action ?? 'none';
      find('pop-url').value = action?.url ?? '';
      find('pop-new-tab').checked = action?.newTab ?? false;
      populatePopLinks(action?.linkId ?? '');
    }
    const quickLinks = find('quick-links');
    quickLinks.hidden = !state.team.links.length;
    find('toggle-resources').textContent = quickLinks.hidden ? 'Update cues' : 'Links & cues';
    quickLinks.replaceChildren(...state.team.links.map(({ label, url, newTab = externalLink(url) }) => quickLink(label, url, newTab)));
    const speakerLinks = state.team.links.flatMap(link => {
      if (!current || !link.forSpeaker) return [];
      const url = destination(link, current);
      return url ? [quickLink(link.label + ' · ' + current, url, link.newTab)] : [];
    });
    find('speaker-links').hidden = !speakerLinks.length;
    find('speaker-links').replaceChildren(...speakerLinks);
    renderStats();
  }

  function showError(message) {
    find('error').textContent = message;
    find('error').hidden = !message;
    find('settings-error').textContent = message;
    find('settings-error').hidden = !message;
  }

  async function update(change) {
    if (busy) return false;
    busy = true;
    render();
    try {
      if (playground || !enabled) {
        state = change(state);
        return true;
      }
      const stored = await chrome.storage.local.get(storageKey);
      state = withTeamSettings(stored[storageKey]);
      const next = change(state);
      await chrome.storage.local.set({ [storageKey]: next });
      state = next;
      showError('');
      return true;
    } catch {
      showError('Popcorn could not save. Try again.');
      return false;
    } finally {
      busy = false;
      render();
    }
  }

  function revealSpeaker(name) {
    const reveal = find('reveal-template').content.firstElementChild.cloneNode(true);
    reveal.dataset.speaker = name;
    reveal.querySelector('[data-skip="deferred"]').hidden = !remaining().length;
    reveal.querySelector('.reveal-name').textContent = name;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const kernelCount = 22;
      for (let index = 0; index < kernelCount; index++) {
        const angle = index * 2 * Math.PI / kernelCount;
        const distance = 20 + (index % 4) * 5;
        const kernel = document.createElement('i');
        kernel.className = 'kernel';
        kernel.style.setProperty('--x', `${Math.cos(angle) * distance}vw`);
        kernel.style.setProperty('--y', `${Math.sin(angle) * distance}vh`);
        kernel.style.setProperty('--turn', `${index * 52}deg`);
        reveal.append(kernel);
      }
    }
    if (state.deferred?.includes(name)) reveal.querySelector('.eyebrow').textContent = '✦ Back to ✦';
    find('reveal-layer').replaceChildren(reveal);
    renderDrawControls();
    // Only the tab that made the pick should navigate, once the reveal finishes.
    const afterPop = prepareAfterPop(name);
    const actions = reveal.querySelector('.reveal-actions');
    actions.onpointerenter = actions.onfocusin = () => { reveal.style.animation = 'none'; };
    function dismissReveal() {
      if (!reveal.isConnected) return;
      if (actions.matches(':hover, :focus-within')) {
        actions.onpointerleave = actions.onfocusout = () => setTimeout(dismissReveal, 200);
        return;
      }
      reveal.remove();
      renderDrawControls();
      if (!busy && !document.hidden && !find('settings').open && !find('confirm-undo').open && currentSpeaker(state) === name) afterPop?.();
    }
    setTimeout(dismissReveal, 2250);
  }

  async function pick(name) {
    let selected = '';
    if (await update(latest => {
      const available = remaining(latest);
      const fresh = available.filter(person => !latest.deferred?.includes(person));
      selected = name || (fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : available[0]);
      if (!available.includes(selected)) {
        selected = '';
        return latest;
      }
      const now = Date.now();
      return {
        ...latest, roundStarted: latest.roundStarted ?? now, sessionDay: localDay(), picked: [...latest.picked, selected], betweenTurns: false, lastSkip: null,
        turnStarted: timerEnabled(latest) ? now : null,
        speakingTimes: finishTurn(latest, now), speakingSince: latest.team.trackTime ? now : null,
      };
    }) && selected && state.picked.at(-1) === selected) {
      if (controlsOpen) {
        controlsOpen = false;
        showResources(false);
        render();
      }
      revealSpeaker(selected);
    }
  }

  async function toggle() {
    if (!await update(latest => ({ ...latest, expanded: !latest.expanded }))) return;
    if (state.expanded) {
      if (enabled && !state.names.length) openSettings();
      else (meetingPanel.classList.contains('compact') ? find('expand') : find('close')).focus();
    } else {
      find('launch').focus();
    }
  }

  find('launch').addEventListener('click', toggle);
  find('close').addEventListener('click', toggle);
  panel.addEventListener('keydown', event => {
    if (find('summary').open || find('confirm-undo').open) return;
    if (event.key === 'Escape' && confirmingReset && !find('settings').open) {
      event.stopPropagation();
      find('resume').click();
    } else if (!playground && event.key === 'Escape' && state.expanded && !find('settings').open) {
      event.stopPropagation();
      toggle();
    }
  });
  async function startRound() {
    showResources(false);
    find('round').open = false;
    if (await update(latest => ({
      ...latest, roundStarted: null, sessionDay: null, picked: [], skipped: [], deferred: [], betweenTurns: false, lastSkip: null,
      showTimer: null, turnStarted: null, speakingTimes: recentTurns(latest), speakingSince: null,
    }))) find('draw').focus();
  }
  find('timer-toggle').addEventListener('click', () => update(latest => {
    const showTimer = !timerEnabled(latest);
    return { ...latest, showTimer, turnStarted: showTimer && currentSpeaker(latest) ? Date.now() : null };
  }));
  find('pin-view').addEventListener('click', async () => {
    if (await update(latest => ({ ...latest, panelPinned: !latest.panelPinned }))) (state.panelPinned ? find('pin-view') : find('expand')).focus();
  });

  function turnLength(ms) {
    if (ms < 1000) return '<1s';
    const seconds = Math.round(ms / 1000);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  // A resumed round can include an overnight gap. Keep it out of the duration series.
  function elapsedRound(round, now) {
    const start = round.roundStarted;
    return start && start < now && localDay(new Date(start)) === localDay(new Date(now)) ? now - start : null;
  }

  function finishHistory(round, ms) {
    if (round.keepHistory === false) return [];
    const history = round.roundHistory ?? [];
    if (!ms) return history;
    // Adding a skipped member back can reopen an already finished round.
    const others = history.filter(item => item.start !== round.roundStarted);
    return [...others.slice(-11), { start: round.roundStarted, ms, count: round.picked.length }];
  }

  function renderTrend(container, history) {
    container.hidden = !history.length;
    container.replaceChildren();
    if (!history.length) return;
    const heading = document.createElement('h5');
    heading.textContent = 'How long are our standups?';
    const output = document.createElement('output');
    const plot = document.createElement('div');
    plot.className = 'trend-plot';
    const dates = document.createElement('div');
    dates.className = 'trend-dates';
    const caption = document.createElement('small');
    const date = entry => new Date(entry.start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const maximum = Math.max(...history.map(item => item.ms));
    const latest = history.at(-1);
    const previous = history.slice(0, -1).map(item => item.ms).sort((a, b) => a - b);
    if (previous.length >= 3) {
      const middle = Math.floor(previous.length / 2);
      const median = previous.length % 2 ? previous[middle] : (previous[middle - 1] + previous[middle]) / 2;
      const diff = latest.ms - median;
      const change = Math.abs(diff) < 1000 ? 'within a second of' : turnLength(Math.abs(diff)) + (diff > 0 ? ' longer than' : ' shorter than');
      caption.textContent = 'Latest round was ' + change + ' the median of the previous ' + previous.length + ' rounds (' + turnLength(median) + ').';
    } else {
      caption.textContent = 'A comparison with the previous median appears after four finished rounds.';
    }
    for (const entry of history) {
      const bar = document.createElement('button');
      bar.type = 'button';
      bar.style.setProperty('--height', (entry.ms / maximum * 100) + '%');
      const time = new Date(entry.start).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      const label = date(entry) + ', ' + time + ' · ' + turnLength(entry.ms) + ' · ' + entry.count + (entry.count === 1 ? ' speaker' : ' speakers');
      bar.setAttribute('aria-pressed', 'false');
      bar.title = label;
      bar.setAttribute('aria-label', label);
      bar.onclick = bar.onfocus = () => {
        for (const item of plot.children) item.setAttribute('aria-pressed', String(item === bar));
        output.textContent = label;
      };
      plot.append(bar);
    }
    output.textContent = plot.lastElementChild.title;
    plot.lastElementChild.setAttribute('aria-pressed', 'true');
    if (history.length > 1) {
      for (const entry of [history[0], latest]) {
        const stamp = document.createElement('span');
        stamp.textContent = date(entry);
        dates.append(stamp);
      }
      container.append(heading, plot, dates, output, caption);
    } else {
      container.append(heading, output, caption);
    }
  }

  function turnBar(ms, longest) {
    const bar = document.createElement('i');
    bar.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--length', (100 * ms / longest) + '%');
    return bar;
  }

  function compareTurns(row, name, current, prior, longest) {
    const bars = document.createElement('button');
    bars.type = 'button';
    bars.className = 'comparison';
    bars.setAttribute('aria-label', name + ' this round, ' + turnLength(current));
    const average = turnBar(prior.mean, longest);
    average.className = 'baseline';
    bars.append(turnBar(current, longest), average);

    const tip = document.createElement('span');
    tip.id = 'turn-tip-' + crypto.randomUUID();
    tip.className = 'turn-tip';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = '7-day average ' + turnLength(prior.mean) + ' · ' + prior.count + ' prior turns';
    bars.setAttribute('aria-describedby', tip.id);
    tip.hidden = true;
    bars.onpointerenter = bars.onfocus = bars.onclick = () => { tip.hidden = false; };
    bars.onpointerleave = () => { if (!bars.matches(':focus-visible')) tip.hidden = true; };
    bars.onblur = () => { tip.hidden = true; };
    bars.onkeydown = event => {
      if (event.key === 'Escape' && !tip.hidden) {
        event.preventDefault();
        event.stopPropagation();
        tip.hidden = true;
      }
    };
    row.append(bars, tip);
  }

  function showSummary(round, elapsed) {
    const times = new Map();
    if (round.team.trackTime && round.roundStarted) {
      for (const turn of round.speakingTimes) {
        if (turn.at >= round.roundStarted && round.picked.includes(turn.name)) times.set(turn.name, turn.ms);
      }
    }
    const durations = [...times.values()];
    const total = durations.reduce((sum, ms) => sum + ms, 0);
    const averages = new Map();
    let longest = Math.max(0, ...durations);
    for (const name of times.keys()) {
      const prior = round.speakingTimes.filter(turn => turn.name === name && turn.at < round.roundStarted);
      if (prior.length < 2) continue;
      const mean = prior.reduce((sum, turn) => sum + turn.ms, 0) / prior.length;
      averages.set(name, { mean, count: prior.length });
      longest = Math.max(longest, mean);
    }
    find('turn-key').hidden = !averages.size;
    const skipped = round.skipped ?? [];
    renderTrend(find('summary-trend'), round.roundHistory ?? []);
    find('history-status').textContent = round.keepHistory === false
      ? 'Round history is off. You can enable it in Team settings → Timer & stats.'
      : !elapsed
        ? 'This round had no same-day start and is excluded from the trend.'
        : 'First pick to Finish round, including pauses. Change history in Team settings → Timer & stats.';
    find('summary-team').textContent = round.team.name || 'Standup Popcorn';
    find('participation').textContent = round.picked.length + ' of ' + round.names.length;
    find('elapsed-metric').hidden = !elapsed;
    if (elapsed) find('elapsed').textContent = turnLength(elapsed);
    find('average-metric').hidden = !times.size;
    find('skip-metric').hidden = !!times.size;
    find('skip-count').textContent = skipped.length;
    if (times.size) {
      find('turn-average').textContent = turnLength(total / times.size);
    }
    find('turn-question').textContent = times.size ? 'How long did each teammate speak?' : 'Who spoke, and in what order?';
    const list = find('speaker-order');
    list.classList.toggle('timed', !!times.size);
    list.replaceChildren(...round.picked.map(name => {
      const row = document.createElement('li');
      const label = document.createElement('span');
      label.dir = 'auto';
      label.textContent = name;
      row.append(label);
      if (times.has(name)) {
        const current = times.get(name);
        if (averages.has(name)) compareTurns(row, name, current, averages.get(name), longest);
        else row.append(turnBar(current, longest));
        const duration = document.createElement('b');
        duration.textContent = turnLength(current);
        row.append(duration);
      } else if (times.size) {
        const missing = document.createElement('span');
        missing.className = 'unmeasured';
        missing.textContent = 'Not timed';
        row.append(missing);
      }
      return row;
    }));
    find('missed').hidden = !skipped.length;
    find('missed').textContent = 'Skipped today: ' + skipped.join(', ');
    const note = find('time-note');
    if (!round.team.trackTime) {
      note.textContent = 'Want turn times next round? Enable speaking-time stats in Team settings → Timer & stats.';
    } else {
      const coverage = times.size < round.picked.length
        ? times.size + ' of ' + round.picked.length + ' turns recorded. Turns over 15 minutes are excluded. ' : '';
      const recorded = total ? turnLength(total) + ' in timed turns. ' : '';
      note.textContent = recorded + coverage + 'Turns run from pick to next pick or Finish round. No audio is recorded.';
    }
    find('summary').showModal();
  }

  async function draw(event) {
    if (event.detail > 1 || find('reveal-layer').firstElementChild) return;
    if (remaining().length) return pick();
    const speaker = currentSpeaker(state);
    if (!speaker) return startRound();
    let finished, elapsed;
    if (await update(latest => {
      if (remaining(latest).length || currentSpeaker(latest) !== speaker) return latest;
      const now = Date.now();
      elapsed = elapsedRound(latest, now);
      finished = {
        ...latest, betweenTurns: true, speakingTimes: finishTurn(latest, now),
        roundHistory: finishHistory(latest, elapsed),
        turnStarted: null, speakingSince: null,
      };
      return finished;
    }) && finished) showSummary(finished, elapsed);
  }
  find('draw').onclick = find('quick-pop').onclick = draw;
  find('manual').addEventListener('change', event => {
    if (event.target.value) pick(event.target.value);
  });
  find('quick-undo').onclick = () => find('undo').click();
  panel.addEventListener('click', event => {
    if (event.target.dataset.skip) skipSpeaker(event.target.dataset.skip);
  });
  async function skipSpeaker(kind) {
    const expected = currentSpeaker(state);
    if (await update(latest => {
      const speaker = currentSpeaker(latest);
      if (!speaker || speaker !== expected || (kind === 'deferred' && !remaining(latest).length)) return latest;
      return {
        ...latest, picked: latest.picked.slice(0, -1), betweenTurns: true,
        [kind]: [...(latest[kind] ?? []).filter(name => name !== speaker), speaker], lastSkip: { kind, speaker },
        turnStarted: null, speakingSince: null,
      };
    })) (meetingPanel.classList.contains('compact') ? find('quick-pop') : find('draw')).focus();
  }
  find('skip-later').addEventListener('click', () => skipSpeaker('deferred'));
  find('skip-round').addEventListener('click', () => skipSpeaker('skipped'));
  find('undo').onclick = () => {
    if (state.lastSkip) return undo();
    const speaker = currentSpeaker(state);
    if (!speaker) return;
    find('undo-detail').textContent = speaker + ' will go back in the draw and may be picked again.';
    find('return-speaker').onclick = () => undo(speaker);
    find('confirm-undo').showModal();
  };
  function undo(speaker) {
    return update(latest => {
      if (speaker && currentSpeaker(latest) !== speaker) return latest;
      const skip = latest.lastSkip;
      if (skip) {
        const now = Date.now();
        return {
          ...latest, picked: [...latest.picked, skip.speaker], betweenTurns: false, lastSkip: null,
          [skip.kind]: latest[skip.kind].filter(name => name !== skip.speaker),
          turnStarted: timerEnabled(latest) ? now : null, speakingSince: latest.team.trackTime ? now : null,
        };
      }
      if (!speaker) return latest;
      return {
        ...latest, picked: latest.picked.slice(0, -1), betweenTurns: true,
        speakingSince: null, turnStarted: null,
      };
    });
  }
  find('reset').addEventListener('click', () => {
    confirmingReset = true;
    render();
    find('resume').focus();
  });
  find('new-session').addEventListener('click', startRound);
  find('resume').addEventListener('click', async () => {
    if (confirmingReset) {
      confirmingReset = false;
      render();
      find('reset').focus();
      return;
    }
    if (await update(latest => {
      if (latest.sessionDay === localDay()) return latest;
      const now = Date.now();
      const active = currentSpeaker(latest);
      return {
        ...latest, sessionDay: localDay(),
        turnStarted: active && timerEnabled(latest) ? now : null,
        speakingSince: active && latest.team.trackTime ? now : null,
      };
    })) find('draw').focus();
  });
  find('open-settings').addEventListener('click', () => openSettings());
  find('first-import').addEventListener('click', () => {
    showSettingsSection('transfer', 'file');
    find('file').click();
  });
  find('from-agent').onclick = () => {
    find('copy-status').textContent = '';
    showSettingsSection('transfer', 'agent');
    find('copy').focus();
  };
  function goToStep(index) {
    if (index < 0) {
      clearImport();
      showSettingsSection('setup');
      find('tour').focus();
      return;
    }
    const section = tour[index][0];
    showSettingsSection(section, 'tour');
    const heading = find('settings-' + section).querySelector('h3');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  find('tour').onclick = () => goToStep(0);
  find('back').onclick = () => goToStep(tourStep - 1);
  function showResources(open) {
    find('resources').hidden = !open;
    if (!open || !state.team.links.length) find('cues').open = open;
    find('toggle-resources').setAttribute('aria-expanded', String(open));
  }
  find('toggle-resources').addEventListener('click', event => {
    const open = find('resources').hidden;
    showResources(open);
    if (open && event.detail === 0) find('resources').querySelector('a, summary').focus();
  });
  find('edit-cues').addEventListener('click', () => openSettings('prompts'));
  find('settings-nav').addEventListener('click', event => {
    const button = event.target.closest('button[data-section]');
    if (button) showSettingsSection(button.dataset.section);
  });
  for (const id of ['close-settings', 'cancel-settings']) {
    find(id).addEventListener('click', () => find('settings').close());
  }
  find('settings').addEventListener('close', () => {
    tourStep = -1;
    find('panel-updates').append(find('update-note'));
    editingTeam = false;
    find('names').value = '';
    find('bulk-members').open = false;
    for (const id of ['members-error', 'links-error', 'pop-error', 'timer-error', 'settings-error']) find(id).hidden = true;
    clearImport();
    render();
  });
  find('default-cues').addEventListener('click', () => {
    editingTeam = true;
    find('cue-text').value = defaultCues.join('\n');
  });
  find('add-member').addEventListener('click', () => {
    editingTeam = true;
    const row = memberRow();
    find('members').append(row);
    row.querySelector('.member-name').focus();
  });
  find('add-names').addEventListener('click', () => {
    editingTeam = true;
    const existing = new Set(memberRows().map(row => row.querySelector('.member-name').value.trim().toLowerCase()));
    for (const line of find('names').value.split('\n')) {
      const name = line.trim();
      if (!name || existing.has(name.toLowerCase())) continue;
      find('members').append(memberRow(name));
      existing.add(name.toLowerCase());
    }
    find('names').value = '';
    find('bulk-members').open = false;
    find('add-member').focus();
  });
  function addLink(link) {
    editingTeam = true;
    const row = linkRow(link);
    find('team-links').append(row);
    row.querySelector('.link-label').select();
  }
  find('add-link').addEventListener('click', () => addLink());
  find('pop-action').addEventListener('change', () => {
    const speaker = find('pop-action').value === 'speaker';
    const rows = [...find('team-links').children].filter(row => !speaker ||
      teamUrl(row.querySelector('.link-url').value)?.origin === 'https://dev.azure.com');
    const preferred = speaker && rows.find(row => row.querySelector('.link-speaker').checked);
    populatePopLinks((preferred || rows[0])?.dataset.id ?? '');
    selectPopLink();
  });
  find('pop-link').addEventListener('change', selectPopLink);
  find('pop-url').addEventListener('input', () => {
    find('pop-new-tab').checked = externalLink(find('pop-url').value);
  });
  find('current-link').addEventListener('click', () => addLink({ label: document.title.trim() || project, url: location.href }));
  find('team-form').addEventListener('input', () => {
    editingTeam = true;
    find('links-error').hidden = true;
    find('members-error').hidden = true;
    find('timer-error').hidden = true;
    find('pop-error').hidden = true;
  });
  find('team-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (tourStep === 0 && find('names').value.trim()) find('add-names').click();
    const names = [];
    const seen = new Set();
    const assignees = [];
    const existingAssignees = new Map(state.team.assignees);
    for (const row of memberRows()) {
      const nameInput = row.querySelector('.member-name');
      const emailInput = row.querySelector('.member-email');
      const name = nameInput.value.trim();
      const address = emailInput.value.trim();
      if (!name && !address) continue;
      if (!name || seen.has(name.toLowerCase())) {
        settingError('members', 'members-error', 'Give each speaker a different name.', nameInput);
        return;
      }
      names.push(name);
      seen.add(name.toLowerCase());
      if (!address) continue;
      const assignee = assigneeValue(address) || (existingAssignees.get(name) === address ? address : '');
      if (!assignee || assignee.toLowerCase() === '@me') {
        settingError('members', 'members-error', 'Enter an Azure DevOps email or a link filtered to a named person.', emailInput);
        return;
      }
      assignees.push([name, assignee]);
    }
    if (!names.length && (tourStep >= 0 || !state.names.length)) {
      settingError('members', 'members-error', 'Add at least one speaker before saving.', find('add-member'));
      return;
    }
    if (names.join('\n').length > 4000 || !validAssignees(assignees, names)) {
      settingError('members', 'members-error', 'The team names or assignee values are too long.', find('add-member'));
      return;
    }
    if (tourStep === 0) return goToStep(1);
    const name = find('team-name').value.trim();
    const links = [];
    for (const row of find('team-links').children) {
      const label = row.querySelector('.link-label').value.trim();
      const address = row.querySelector('.link-url').value.trim();
      if (!label && !address) continue;
      const url = teamUrl(address);
      if (!label || !url) {
        settingError('links', 'links-error', !label ? 'Enter a link name.' : 'Enter an HTTPS URL without login details.',
          row.querySelector(!label ? '.link-label' : '.link-url'));
        return;
      }
      const forSpeaker = row.querySelector('.link-speaker').checked;
      if (forSpeaker && url.origin !== 'https://dev.azure.com') {
        settingError('links', 'links-error', 'Speaker filters require a dev.azure.com link.', row.querySelector('.link-url'));
        return;
      }
      links.push({ id: row.dataset.id, label, url: url.href, newTab: row.querySelector('.link-tab').checked, forSpeaker });
    }
    if (tourStep === 1) return goToStep(2);
    const action = find('pop-action').value;
    const linkId = find('pop-link').value;
    const afterPop = action === 'none' ? null : {
      action, newTab: find('pop-new-tab').checked,
      ...(linkId ? { linkId } : { url: find('pop-url').value.trim() }),
    };
    if (afterPop && !popDestination(afterPop, links)) {
      settingError('after-pop', 'pop-error', action === 'speaker'
        ? 'Choose an Azure DevOps link or enter a dev.azure.com backlog URL.'
        : 'Choose a link or enter an HTTPS URL without login details.', find(linkId ? 'pop-link' : 'pop-url'));
      return;
    }
    if (tourStep === 2) return goToStep(3);
    const trackTime = find('track-time').checked;
    const keepHistory = find('keep-history').checked;
    const timer = { enabled: find('timer-default').checked, seconds: find('timer-seconds').valueAsNumber };
    if (!Number.isInteger(timer.seconds) || timer.seconds < 5 || timer.seconds > 3600) {
      settingError('timing', 'timer-error', 'Enter a whole number from 5 to 3600.', find('timer-seconds'));
      return;
    }
    if (tourStep === 3) return goToStep(4);
    const cues = find('cue-text').value.split('\n').map(line => line.trim()).filter(Boolean);
    if (await update(latest => {
      const picked = latest.picked.filter(person => names.includes(person));
      const changed = timer.enabled !== latest.team.timer.enabled;
      const showTimer = changed ? null : latest.showTimer;
      const betweenTurns = latest.betweenTurns || picked.at(-1) !== latest.picked.at(-1);
      const restart = changed || timer.seconds !== latest.team.timer.seconds;
      const turnStarted = betweenTurns || !picked.length || !(showTimer ?? timer.enabled) ? null
        : restart ? Date.now() : latest.turnStarted;
      const lastSkip = names.includes(latest.lastSkip?.speaker) ? latest.lastSkip : null;
      return {
        ...latest, names, picked, lastSkip, cues, keepHistory,
        roundHistory: keepHistory ? latest.roundHistory ?? [] : [],
        panelPinned: find('panel-default').value === 'pinned',
        betweenTurns, team: { name, links, timer, trackTime, assignees, afterPop }, showTimer, turnStarted,
        skipped: (latest.skipped ?? []).filter(person => names.includes(person)),
        deferred: (latest.deferred ?? []).filter(person => names.includes(person)),
        speakingTimes: trackTime ? recentTurns(latest) : [],
        speakingSince: trackTime && picked.at(-1) === currentSpeaker(latest) ? latest.speakingSince : null,
      };
    })) {
      controlsOpen = false;
      editingTeam = false;
      find('links-error').hidden = true;
      find('settings').close();
      render();
      (names.length ? find('draw') : find('open-settings')).focus();
    }
  });
  function teamUrl(address) {
    const url = URL.parse(address);
    return url?.protocol === 'https:' && !url.username && !url.password ? url : null;
  }

  function validAssignees(assignees, names) {
    return Array.isArray(assignees) && assignees.every(entry =>
      Array.isArray(entry) && entry.length === 2 && names.includes(entry[0]) &&
      typeof entry[1] === 'string' && entry[1].trim() && !/[\r\n]/.test(entry[1])
    ) && new Set(assignees.map(([name]) => name)).size === assignees.length &&
      assignees.map(entry => entry.join(' = ')).join('\n').length <= 4000;
  }

  function parseSetup(text) {
    const data = JSON.parse(text);
    if (data?.format !== 'standup-popcorn' || data.version !== 1) {
      throw new Error('Choose a Standup Popcorn version 1 setup file.');
    }
    const { team, names, cues } = data;
    const nonempty = value => typeof value === 'string' && value.trim().length > 0;
    if (typeof team?.name !== 'string' || team.name.length > 80 || !Array.isArray(team.links)) {
      throw new Error('Invalid team settings.');
    }
    if (!Array.isArray(names) || !names.every(nonempty) || names.join('\n').length > 4000 ||
        names.some(name => /[\r\n]/.test(name)) ||
        new Set(names.map(name => name.trim().toLowerCase())).size !== names.length) {
      throw new Error('Check the roster for duplicate or invalid names.');
    }
    if (!Array.isArray(cues) || !cues.every(nonempty)) throw new Error('Invalid update cues.');
    const links = team.links.map(link => {
      const url = typeof link?.url === 'string' && teamUrl(link.url);
      if (!nonempty(link?.label) || !url) throw new Error('Each link needs a name and an HTTPS URL.');
      if (link.newTab !== undefined && typeof link.newTab !== 'boolean') throw new Error('Invalid link tab setting.');
      if (link.forSpeaker !== undefined && (typeof link.forSpeaker !== 'boolean' ||
          (link.forSpeaker && url.origin !== 'https://dev.azure.com'))) throw new Error('Invalid speaker link.');
      if (link.id !== undefined && !nonempty(link.id)) throw new Error('Invalid link ID.');
      return { id: link.id ?? crypto.randomUUID(), label: link.label.trim(), url: url.href,
        newTab: link.newTab ?? externalLink(url.href), forSpeaker: link.forSpeaker ?? false };
    });
    if (new Set(links.map(link => link.id)).size !== links.length) throw new Error('Duplicate link ID.');
    let afterPop = null;
    if (team.afterPop != null) {
      const { action, linkId, url, newTab } = team.afterPop;
      if ((linkId !== undefined && !nonempty(linkId)) || (linkId && url !== undefined) || !popDestination(team.afterPop, links)) {
        throw new Error('Check the action and destination under After a pop.');
      }
      afterPop = { action, newTab, ...(linkId ? { linkId } : { url }) };
    }
    const timer = team.timer === undefined ? defaultTimer : team.timer;
    if (typeof timer?.enabled !== 'boolean' || !Number.isInteger(timer.seconds) ||
        timer.seconds < 5 || timer.seconds > 3600) {
      throw new Error('Check the timer setting. Use 5 to 3600 whole seconds.');
    }
    const roster = names.map(name => name.trim());
    const assignees = team.assignees ?? [];
    const trackTime = team.trackTime ?? false;
    if (!validAssignees(assignees, roster) || typeof trackTime !== 'boolean') throw new Error('Invalid team preferences.');
    return {
      team: { name: team.name.trim(), links, afterPop, timer: { enabled: timer.enabled, seconds: timer.seconds }, trackTime,
        assignees: assignees.map(([name, value]) => [name, value.trim()]) },
      names: roster, cues, panelPinned: typeof team.panelPinned === 'boolean' ? team.panelPinned : undefined,
    };
  }

  let pendingSetup;
  function clearImport() {
    pendingSetup = null;
    find('review').hidden = true;
    find('review-text').textContent = '';
    find('transfer-status').textContent = '';
  }

  find('export').addEventListener('click', () => {
    const setup = {
      format: 'standup-popcorn', version: 1,
      team: { ...state.team, panelPinned: !!state.panelPinned }, names: state.names, cues: state.cues ?? defaultCues,
    };
    const file = new Blob([JSON.stringify(setup, null, 2)], { type: 'application/json' });
    const download = document.createElement('a');
    download.href = URL.createObjectURL(file);
    const name = state.team.name.replace(/[<>:"/\\|?*\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/g, '-')
      .replace(/^[ .-]+|[ .-]+$/g, '');
    const reserved = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name);
    download.download = (reserved ? '_' + name : name || 'standup-popcorn') + '.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(download.href), 30000);
  });
  find('import').addEventListener('click', () => find('file').click());
  find('cancel-import').addEventListener('click', clearImport);
  find('file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    clearImport();
    find('import').disabled = true;
    try {
      pendingSetup = parseSetup(await file.text());
      const { team, names, cues } = pendingSetup;
      const automatic = popDestination(team.afterPop, team.links);
      find('review-text').textContent = [
        team.name || 'Unnamed team',
        ...(automatic ? ['After a pop · ' + (automatic.forSpeaker ? 'Speaker’s work' : 'Same link') +
          (automatic.newTab ? ' in a new tab' : ' in this tab') + ' — ' + automatic.url] : []),
        `${names.length} speakers · ${team.links.length} links · ${cues.length} cues`,
        team.timer.enabled ? `Timer: ${team.timer.seconds}s per speaker` : 'Timer off by default',
        names.join(', '),
        ...team.assignees.map(([name, email]) => name + ' — ' + email),
        (pendingSetup.panelPinned ?? state.panelPinned) ? 'Pinned open' : 'Compact view',
        team.trackTime ? 'Speaking stats on' : 'Speaking stats off',
        ...team.links.map(link => `${link.label} — ${link.url}`),
        ...cues,
      ].join('\n');
      const replacing = !!(state.names.length || state.team.name || state.team.links.length || state.cues || editingTeam);
      find('replace-warning').hidden = !replacing;
      find('apply').textContent = replacing ? 'Replace setup' : 'Apply setup';
      find('review').hidden = false;
      find('cancel-import').focus();
    } catch (error) {
      find('transfer-status').textContent = error instanceof SyntaxError ? 'Invalid JSON file.' : error.message;
    } finally {
      find('import').disabled = false;
    }
  });
  find('apply').addEventListener('click', async () => {
    const setup = pendingSetup;
    if (!setup || !await update(latest => ({
      keepHistory: latest.keepHistory !== false, roundHistory: latest.roundHistory ?? [],
      ...setup, corner: latest.corner, expanded: true, picked: [], panelPinned: setup.panelPinned ?? latest.panelPinned, tipDismissed: !!latest.tipDismissed,
      speakingTimes: setup.team.trackTime ? recentTurns(latest).filter(turn => setup.names.includes(turn.name)) : [],
    }))) return;
    controlsOpen = false;
    editingTeam = false;
    find('settings').close();
    find('links-error').hidden = true;
    showResources(false);
    for (const details of panel.querySelectorAll('details')) details.open = false;
    clearImport();
    render();
    (state.names.length ? find('draw') : find('open-settings')).focus();
    find('panel').scrollTop = 0;
  });
  refreshCalendar();
  if (playground) {
    busy = false;
    render();
    return;
  }

  const installedVersion = chrome.runtime.getManifest().version;
  find('installed-version').textContent = 'Popcorn v' + installedVersion;
  find('about').hidden = false;
  find('enable').addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    render();
    try {
      const saved = await chrome.storage.local.get([storageKey, 'standupPopcorn', 'migratedProject']);
      const previous = saved.migratedProject ? null : saved.standupPopcorn;
      const initial = withTeamSettings(saved[storageKey] ?? previous);
      const next = { ...initial, expanded: true };
      const changes = { [storageKey]: next };
      if (previous && !saved[storageKey]) changes.migratedProject = storageKey;
      await chrome.storage.local.set(changes);
      state = next;
      enabled = true;
      showError('');
    } catch {
      showError('Could not enable this project. Please try again.');
    } finally {
      busy = false;
      render();
      if (enabled && !state.names.length) openSettings();
      else if (enabled) find('draw').focus();
    }
  });

  function onStorageChange(changes, area) {
    if (area !== 'local' || !changes[storageKey] || busy) return;
    enabled = !!changes[storageKey].newValue;
    state = withTeamSettings(changes[storageKey].newValue);
    render();
  }
  chrome.storage.onChanged.addListener(onStorageChange);
  lifetime.signal.addEventListener('abort', () => chrome.storage.onChanged.removeListener(onStorageChange));
  find('update-link').addEventListener('click', async function openGuide(event) {
    if (!event.isTrusted || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    try {
      if (await chrome.runtime.sendMessage('open-update')) return;
    } catch {
      // The extension may have been reloaded since this board opened.
    }
    find('update-link').removeEventListener('click', openGuide);
    find('update-note').querySelector('small').textContent = 'Open the release page to download the ZIP.';
    find('update-link').textContent = 'View latest release ↗';
    find('update-link').removeAttribute('title');
  });
  async function checkUpdates(manual) {
    const button = find('check-now');
    const status = find('check-status');
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = manual ? 'Checking GitHub…' : '';
    try {
      const version = await chrome.runtime.sendMessage(manual ? 'check-now' : 'check-update');
      if (version !== null && typeof version !== 'string') throw new Error('Check failed');
      find('update-note').hidden = !version;
      find('update-badge').hidden = !version;
      if (manual) status.textContent = version
        ? `v${installedVersion} → v${version} available above.`
        : `✓ Popcorn v${installedVersion} is up to date.`;
      if (!version) return;
      const link = find('update-link');
      link.textContent = '↓ Download Popcorn v' + version;
      link.title = 'Update available. Download the ZIP and open the update guide.';
    } catch {
      if (manual) status.textContent = 'Couldn’t check GitHub. Try again later.';
    } finally {
      button.disabled = false;
    }
  }
  function checkVisibleProject() {
    if (enabled && !document.hidden) checkUpdates(false);
  }
  document.addEventListener('visibilitychange', checkVisibleProject, { signal: lifetime.signal });
  find('launch').addEventListener('click', () => checkUpdates(false));
  find('check-now').addEventListener('click', () => checkUpdates(true));
  render();
  chrome.storage.local.get(storageKey).then(stored => {
    enabled = !!stored[storageKey];
    state = withTeamSettings(stored[storageKey]);
    checkVisibleProject();
  }).catch(() => showError('Popcorn storage is unavailable. Reload this page.')).finally(() => {
    busy = false;
    render();
  });
})();
