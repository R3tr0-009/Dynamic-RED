const hasRequire = typeof require === 'function';
let ipcRenderer = null;

if (hasRequire) {
  try {
    ({ ipcRenderer } = require('electron'));
  } catch (_err) {
    ipcRenderer = null;
  }
}

const THEMES = [
  { id: 'red', name: 'Dynamic Red', swatch: '#ff003c' },
  { id: 'jdm', name: 'JDM Racing', swatch: 'linear-gradient(135deg,#ff3b1f 50%,#ffd000 50%)' },
  { id: 'purple', name: 'Cyber Purple', swatch: '#b026ff' },
  { id: 'cyan', name: 'Neon Cyan', swatch: '#00f0ff' },
  { id: 'amber', name: 'Solar Amber', swatch: '#ff9d00' },
  { id: 'blue', name: 'Midnight Blue', swatch: '#2f80ff' },
  { id: 'green', name: 'Toxic Green', swatch: '#00e676' },
  { id: 'sakura', name: 'Sakura Pink', swatch: '#ff5ca8' }
];

const JDM_ARTICLES = [
  {
    meta: 'ТОКИО ПРЕСС • 1994 • ДРИФТ',
    title: 'Кэйити Цутия — человек, превративший занос в искусство',
    text: 'Вырезка из архива: «Drift King» доказал на горных перевалах Тогэ, что контроль скольжения и идеальная работа рулём важнее грубой мощности. Его стиль вдохновил целое поколение уличных гонщиков.',
    specs: ['AE86 Trueno', '1.6L 4A-GE', 'Задний привод', 'Touge Legend']
  },
  {
    meta: 'WANGAN REPORT • 1997 • СКОРОСТЬ',
    title: 'Toyota Supra A80: железное сердце 2JZ-GTE',
    text: 'Хроника тюнинг-газеты: чугунный блок рядной «шестёрки» 2JZ-GTE выдерживает колоссальные нагрузки. На стоковом низе энтузиасты легко перешагивают 600–800 л.с., а подготовленные проекты уходят далеко за 1 000 л.с.',
    specs: ['2JZ-GTE Twin-Turbo', '3.0L I6', '6-ст. Getrag V160', 'RWD']
  },
  {
    meta: 'AUTO EXPRESS • 1999 • GODZILLA',
    title: 'Nissan Skyline GT-R R34: точность на каждой дуге',
    text: 'Из утренней колонки: легендарный RB26DETT в паре с полным приводом ATTESA E-TS PRO и многофункциональным дисплеем телеметрии сделал R34 эталоном японской инженерной школы.',
    specs: ['RB26DETT', '2.6L Twin-Turbo', 'ATTESA E-TS PRO', 'AWD']
  },
  {
    meta: 'ROTARY TIMES • 1998 • МАСТЕРСКАЯ',
    title: 'Mazda RX-7 FD3S: магия роторного двигателя 13B',
    text: 'Заметка механика: почти идеальная развесовка 50:50 и компактный би-роторный мотор позволяют RX-7 резать повороты как лезвие. Но за высокий оборотистый характер нужно платить вниманием к маслу и охлаждению.',
    specs: ['13B-REW', 'Twin-Turbo Rotary', '1 260 кг', '50:50 баланс']
  },
  {
    meta: 'SHUTO CHRONICLE • 2001 • КУЛЬТУРА',
    title: 'Акира Накай и философия ручной подгонки',
    text: 'Отрывок из интервью: вместо компьютерных симуляций — мел, болгарка и глаз мастера. Каждая машина собирается с характером владельца и звучит так, чтобы её узнавали за квартал.',
    specs: ['Custom Widebody', 'Handcrafted', 'Night Runner', 'Icon']
  },
  {
    meta: 'TRACK DAY • 1995 • ПИЛОТЫ',
    title: 'Кадзуёси Хосино — «Самый быстрый человек Японии»',
    text: 'Спортивная заметка: многократный чемпион японских кольцевых серий и пилот легендарных Skyline GT-R Group A, чья агрессивная траектория стала учебником для гонщиков по всему миру.',
    specs: ['Group A GT-R', 'Fuji Speedway', 'Suzuka', 'Legend']
  }
];

const DEFAULT_SETTINGS = {
  theme: 'red',
  searchStyle: 'pill',
  widgets: {
    clock: true,
    weather: true,
    notes: true,
    player: true,
    jdmNews: true
  },
  noteText: 'Идеи для тюнинга: Supra A80 / Skyline R34 / RX-7'
};

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('dynamic_red_settings') || '{}');
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      widgets: { ...DEFAULT_SETTINGS.widgets, ...(saved.widgets || {}) }
    };
  } catch (_e) {
    return { ...DEFAULT_SETTINGS, widgets: { ...DEFAULT_SETTINGS.widgets } };
  }
}

let settings = loadSettings();

function saveSettings() {
  localStorage.setItem('dynamic_red_settings', JSON.stringify(settings));
}

function applySettings() {
  document.body.dataset.theme = settings.theme;
  document.body.dataset.searchStyle = settings.searchStyle;

  document.querySelectorAll('.theme-chip').forEach((c) => {
    c.classList.toggle('active', c.dataset.theme === settings.theme);
  });
  document.querySelectorAll('#search-style-options .opt-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.style === settings.searchStyle);
  });
  document.querySelectorAll('input[data-widget]').forEach((chk) => {
    chk.checked = !!settings.widgets[chk.dataset.widget];
  });

  tabs.forEach((t) => {
    if (t.url === 'dynamic://speed-dial' || t.url === 'dynamic://jdm') {
      renderTabPane(t, t.url);
    }
  });
}

// Заполняем сетку из 8 тем в панели настроек
const themesGrid = document.getElementById('themes-grid');
if (themesGrid) {
  THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.className = 'theme-chip';
    btn.dataset.theme = t.id;
    btn.innerHTML = `<span class="theme-swatch" style="background:${t.swatch}"></span><span>${t.name}</span>`;
    btn.addEventListener('click', () => {
      settings.theme = t.id;
      saveSettings();
      applySettings();
    });
    themesGrid.appendChild(btn);
  });
}

document.querySelectorAll('#search-style-options .opt-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    settings.searchStyle = btn.dataset.style;
    saveSettings();
    applySettings();
  });
});

document.querySelectorAll('input[data-widget]').forEach((chk) => {
  chk.addEventListener('change', () => {
    settings.widgets[chk.dataset.widget] = chk.checked;
    saveSettings();
    applySettings();
  });
});

document.querySelectorAll('.theme-dot').forEach((dot) => {
  dot.addEventListener('click', () => {
    settings.theme = dot.dataset.setTheme;
    saveSettings();
    applySettings();
  });
});

const viewport = document.getElementById('viewport');
const urlInput = document.getElementById('url-input');
const tabsContainer = document.getElementById('tabs-container');
const gxPanel = document.getElementById('gx-panel');
const settingsPanel = document.getElementById('settings-panel');

let tabs = [];
let activeTabId = null;
let counter = 0;

function normalizeUrl(raw) {
  const val = (raw || '').trim();
  if (!val) return 'dynamic://speed-dial';
  if (val.startsWith('dynamic://')) return val;
  if (/^https?:\/\//i.test(val)) return val;
  if (val.includes('.') && !val.includes(' ')) return 'https://' + val;
  return 'https://www.google.com/search?q=' + encodeURIComponent(val);
}

function buildJdmSectionHtml() {
  return `
    <section class="jdm-newspaper">
      <div class="newspaper-header">
        <div>
          <h2>🏎️ JDM Racing Press</h2>
          <span style="font-size:11px; color:var(--text-muted);">Архив газетных вырезок, гонщики и легендарные машины</span>
        </div>
        <span class="newspaper-badge">SPECIAL EDITION</span>
      </div>
      <div class="jdm-articles-grid">
        ${JDM_ARTICLES.map((a) => `
          <article class="article-card">
            <div class="article-meta">${a.meta}</div>
            <h3>${a.title}</h3>
            <p>${a.text}</p>
            <div class="spec-pills">
              ${a.specs.map((s) => `<span class="spec-pill">${s}</span>`).join('')}
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

function createSpeedDialElement(tab, onlyJdm = false) {
  const wrap = document.createElement('div');
  wrap.className = 'tab-pane speed-wrap';

  if (onlyJdm) {
    wrap.innerHTML = buildJdmSectionHtml();
    return wrap;
  }

  const now = new Date();
  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });

  const widgetsHtml = [];
  if (settings.widgets.clock) {
    widgetsHtml.push(`
      <div class="widget-card">
        <h4>🕒 Часы</h4>
        <div class="clock-time" data-clock-time>${timeStr}</div>
        <div class="clock-date" data-clock-date>${dateStr}</div>
      </div>
    `);
  }
  if (settings.widgets.weather) {
    widgetsHtml.push(`
      <div class="widget-card">
        <h4>🌤️ Погода / Трек</h4>
        <div style="font-size:20px; font-weight:700;">Сухой асфальт • +18°C</div>
        <div style="font-size:12px; color:var(--text-muted);">Идеальное сцепление для заезда</div>
      </div>
    `);
  }
  if (settings.widgets.player) {
    widgetsHtml.push(`
      <div class="widget-card">
        <h4>🎧 Night Drive Audio</h4>
        <div style="font-size:13px;" data-track-name>Synthwave / Eurobeat Mix</div>
        <div class="player-controls">
          <button class="player-btn" data-player-toggle>▶ Старт</button>
          <span style="font-size:11px; color:var(--text-muted);" data-player-state>Пауза</span>
        </div>
      </div>
    `);
  }
  if (settings.widgets.notes) {
    widgetsHtml.push(`
      <div class="widget-card">
        <h4>📝 Быстрые заметки</h4>
        <textarea class="notes-box" data-notes-box placeholder="Запиши мысль...">${settings.noteText || ''}</textarea>
      </div>
    `);
  }

  wrap.innerHTML = `
    <div class="hero">
      <h1>DYNAMIC <span>${settings.theme === 'jdm' ? 'JDM' : 'RED'}</span></h1>
      <p>${settings.theme === 'jdm' ? 'Midnight Racing Edition • Touge & Wangan' : 'Gaming Browser • Cyber Edition'}</p>
    </div>

    <div class="center-search search-style-target">
      <span>🔎</span>
      <input type="text" data-center-search placeholder="Поиск в интернете или URL (например, youtube.com)...">
      <button data-center-go>GO</button>
    </div>

    <div class="speed-grid">
      <div class="tile" data-url="https://www.youtube.com"><span class="icon">▶️</span>YouTube</div>
      <div class="tile" data-url="https://github.com/R3tr0-009/Dynamic-RED"><span class="icon">🐙</span>GitHub</div>
      <div class="tile" data-url="https://www.twitch.tv"><span class="icon">🟣</span>Twitch</div>
      <div class="tile" data-url="https://discord.com/app"><span class="icon">💬</span>Discord</div>
      <div class="tile" data-url="dynamic://jdm"><span class="icon">🏎️</span>JDM Пресса</div>
    </div>

    ${widgetsHtml.length ? `<div class="widgets-grid">${widgetsHtml.join('')}</div>` : ''}
    ${settings.widgets.jdmNews ? buildJdmSectionHtml() : ''}
  `;

  wrap.querySelectorAll('.tile').forEach((tile) => {
    tile.addEventListener('click', () => navigateTab(tab.id, tile.dataset.url));
  });

  const cInput = wrap.querySelector('[data-center-search]');
  const cBtn = wrap.querySelector('[data-center-go]');
  if (cInput && cBtn) {
    const go = () => {
      if (cInput.value.trim()) navigateTab(tab.id, cInput.value);
    };
    cBtn.addEventListener('click', go);
    cInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') go();
    });
  }

  const notesBox = wrap.querySelector('[data-notes-box]');
  if (notesBox) {
    notesBox.addEventListener('input', () => {
      settings.noteText = notesBox.value;
      saveSettings();
    });
  }

  const pBtn = wrap.querySelector('[data-player-toggle]');
  const pState = wrap.querySelector('[data-player-state]');
  if (pBtn && pState) {
    let playing = false;
    pBtn.addEventListener('click', () => {
      playing = !playing;
      pBtn.textContent = playing ? '⏸ Пауза' : '▶ Старт';
      pState.textContent = playing ? 'Играет...' : 'Пауза';
    });
  }

  return wrap;
}

function createTab(url = 'dynamic://speed-dial', title = '⚡ Speed Dial') {
  const id = 'tab-' + (++counter);
  const tabEl = document.createElement('div');
  tabEl.className = 'tab';
  tabEl.innerHTML = `<span>${title}</span><button class="close-tab" title="Закрыть">×</button>`;

  const tab = { id, url, title, tabEl, paneEl: null, isWebview: false };
  tabs.push(tab);
  tabsContainer.appendChild(tabEl);

  tabEl.addEventListener('click', (e) => {
    if (e.target.classList.contains('close-tab')) {
      closeTab(id);
      return;
    }
    activateTab(id);
  });

  renderTabPane(tab, url);
  activateTab(id);
  return tab;
}

function renderTabPane(tab, url) {
  if (tab.paneEl) tab.paneEl.remove();

  if (url === 'dynamic://speed-dial') {
    tab.isWebview = false;
    tab.url = url;
    tab.title = '⚡ Speed Dial';
    tab.tabEl.querySelector('span').textContent = tab.title;
    tab.paneEl = createSpeedDialElement(tab, false);
  } else if (url === 'dynamic://jdm') {
    tab.isWebview = false;
    tab.url = url;
    tab.title = '🏎️ JDM Racing Press';
    tab.tabEl.querySelector('span').textContent = tab.title;
    tab.paneEl = createSpeedDialElement(tab, true);
  } else if (ipcRenderer) {
    tab.isWebview = true;
    tab.url = url;
    const wv = document.createElement('webview');
    wv.className = 'tab-pane';
    wv.setAttribute('src', url);
    wv.setAttribute('allowpopups', '');

    wv.addEventListener('page-title-updated', (e) => {
      tab.title = e.title || url;
      tab.tabEl.querySelector('span').textContent = tab.title;
    });
    wv.addEventListener('did-navigate', (e) => {
      tab.url = e.url;
      if (activeTabId === tab.id) urlInput.value = e.url;
    });
    wv.addEventListener('did-navigate-in-page', (e) => {
      tab.url = e.url;
      if (activeTabId === tab.id) urlInput.value = e.url;
    });

    tab.paneEl = wv;
  } else {
    tab.isWebview = false;
    tab.url = url;
    tab.title = url;
    tab.tabEl.querySelector('span').textContent = tab.title;
    const iframe = document.createElement('iframe');
    iframe.className = 'tab-pane';
    iframe.src = url;
    tab.paneEl = iframe;
  }

  viewport.appendChild(tab.paneEl);
  if (activeTabId === tab.id) tab.paneEl.classList.add('active');
}

function navigateTab(id, rawUrl) {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return;
  const url = normalizeUrl(rawUrl);
  if (url.startsWith('dynamic://')) {
    renderTabPane(tab, url);
  } else if (tab.isWebview && tab.paneEl && typeof tab.paneEl.loadURL === 'function') {
    tab.url = url;
    tab.paneEl.loadURL(url);
  } else {
    renderTabPane(tab, url);
  }
  if (activeTabId === id) urlInput.value = url;
}

function activateTab(id) {
  activeTabId = id;
  tabs.forEach((t) => {
    const isActive = t.id === id;
    t.tabEl.classList.toggle('active', isActive);
    if (t.paneEl) t.paneEl.classList.toggle('active', isActive);
    if (isActive) urlInput.value = t.url;
  });
}

function closeTab(id) {
  if (tabs.length === 1) {
    navigateTab(id, 'dynamic://speed-dial');
    return;
  }
  const idx = tabs.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const [removed] = tabs.splice(idx, 1);
  removed.tabEl.remove();
  if (removed.paneEl) removed.paneEl.remove();
  if (activeTabId === id) {
    const next = tabs[Math.max(0, idx - 1)];
    activateTab(next.id);
  }
}

document.getElementById('new-tab-btn').addEventListener('click', () => createTab());
document.getElementById('open-github-btn').addEventListener('click', () =>
  createTab('https://github.com/R3tr0-009/Dynamic-RED', '🐙 GitHub')
);
document.getElementById('open-jdm-btn').addEventListener('click', () =>
  createTab('dynamic://jdm', '🏎️ JDM Racing Press')
);

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && activeTabId) navigateTab(activeTabId, urlInput.value);
});

document.getElementById('btn-back').addEventListener('click', () => {
  const tab = tabs.find((t) => t.id === activeTabId);
  if (tab && tab.isWebview && tab.paneEl.canGoBack()) tab.paneEl.goBack();
});
document.getElementById('btn-forward').addEventListener('click', () => {
  const tab = tabs.find((t) => t.id === activeTabId);
  if (tab && tab.isWebview && tab.paneEl.canGoForward()) tab.paneEl.goForward();
});
document.getElementById('btn-reload').addEventListener('click', () => {
  const tab = tabs.find((t) => t.id === activeTabId);
  if (!tab) return;
  if (tab.isWebview) tab.paneEl.reload();
  else renderTabPane(tab, tab.url);
});

if (ipcRenderer) {
  ipcRenderer.on('open-in-new-tab', (_event, url) => createTab(url, '🌐 Загрузка...'));
}

const winMin = document.getElementById('win-min');
const winMax = document.getElementById('win-max');
const winClose = document.getElementById('win-close');
if (winMin) winMin.addEventListener('click', () => ipcRenderer && ipcRenderer.send('win-action', 'minimize'));
if (winMax) winMax.addEventListener('click', () => ipcRenderer && ipcRenderer.send('win-action', 'maximize'));
if (winClose) winClose.addEventListener('click', () => ipcRenderer && ipcRenderer.send('win-action', 'close'));

const toggleGxBtn = document.getElementById('toggle-gx');
const toggleSettingsBtn = document.getElementById('toggle-settings');

toggleGxBtn.addEventListener('click', () => {
  const open = gxPanel.classList.toggle('open');
  toggleGxBtn.classList.toggle('active', open);
  if (open) {
    settingsPanel.classList.remove('open');
    toggleSettingsBtn.classList.remove('active');
  }
});

toggleSettingsBtn.addEventListener('click', () => {
  const open = settingsPanel.classList.toggle('open');
  toggleSettingsBtn.classList.toggle('active', open);
  if (open) {
    gxPanel.classList.remove('open');
    toggleGxBtn.classList.remove('active');
  }
});

// Живые часы и GX-графики
setInterval(() => {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  document.querySelectorAll('[data-clock-time]').forEach((el) => (el.textContent = timeStr));
  document.querySelectorAll('[data-clock-date]').forEach((el) => (el.textContent = dateStr));

  const cpu = Math.floor(20 + Math.random() * 45);
  const ram = (3.2 + Math.random() * 2.5).toFixed(1);
  const net = (5 + Math.random() * 25).toFixed(1);
  const cpuVal = document.getElementById('cpu-val');
  const cpuBar = document.getElementById('cpu-bar');
  const ramVal = document.getElementById('ram-val');
  const ramBar = document.getElementById('ram-bar');
  const netVal = document.getElementById('net-val');
  const netBar = document.getElementById('net-bar');
  if (cpuVal) cpuVal.textContent = cpu + '%';
  if (cpuBar) cpuBar.style.width = cpu + '%';
  if (ramVal) ramVal.textContent = ram + ' GB';
  if (ramBar) ramBar.style.width = (ram / 16 * 100) + '%';
  if (netVal) netVal.textContent = net + ' MB/s';
  if (netBar) netBar.style.width = Math.min(net * 3, 100) + '%';
}, 1500);

// Частицы на фоне
const canvas = document.getElementById('bg-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let fxEnabled = true;
let particles = [];

function resize() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

if (canvas && ctx) {
  resize();
  window.addEventListener('resize', resize);
  particles = Array.from({ length: 50 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 2 + 1,
    dx: (Math.random() - 0.5) * 0.6,
    dy: (Math.random() - 0.5) * 0.6
  }));

  const toggleFx = document.getElementById('toggle-fx');
  if (toggleFx) toggleFx.addEventListener('click', () => (fxEnabled = !fxEnabled));

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (fxEnabled) {
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--accent').trim();
      particles.forEach((p) => {
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    requestAnimationFrame(animate);
  }
  animate();
}

applySettings();
createTab('dynamic://speed-dial', '⚡ Speed Dial');
