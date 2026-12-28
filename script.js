const hasRequire = typeof require === 'function';
let ipcRenderer = null;

if (hasRequire) {
  try {
    ({ ipcRenderer } = require('electron'));
  } catch (_err) {
    ipcRenderer = null;
  }
}

const viewport = document.getElementById('viewport');
const urlInput = document.getElementById('url-input');
const tabsContainer = document.getElementById('tabs-container');
const gxPanel = document.getElementById('gx-panel');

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

function createSpeedDialElement(tab) {
  const wrap = document.createElement('div');
  wrap.className = 'tab-pane speed-wrap';
  wrap.innerHTML = `
    <div class="hero">
      <h1>DYNAMIC <span>RED</span></h1>
      <p>Gaming Browser • Cyber Edition</p>
    </div>
    <div class="speed-grid">
      <div class="tile" data-url="https://www.youtube.com"><span class="icon">▶️</span>YouTube</div>
      <div class="tile" data-url="https://github.com/R3tr0-009/Dynamic-RED"><span class="icon">🐙</span>GitHub</div>
      <div class="tile" data-url="https://www.twitch.tv"><span class="icon">🟣</span>Twitch</div>
      <div class="tile" data-url="https://discord.com/app"><span class="icon">💬</span>Discord</div>
    </div>
  `;
  wrap.querySelectorAll('.tile').forEach((tile) => {
    tile.addEventListener('click', () => navigateTab(tab.id, tile.dataset.url));
  });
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
    tab.paneEl = createSpeedDialElement(tab);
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
  if (url === 'dynamic://speed-dial') {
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

document.getElementById('toggle-gx').addEventListener('click', (e) => {
  gxPanel.classList.toggle('open');
  e.currentTarget.classList.toggle('active');
});

document.querySelectorAll('.theme-dot').forEach((dot) => {
  dot.addEventListener('click', () => {
    document.body.dataset.theme = dot.dataset.setTheme;
  });
});

setInterval(() => {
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

createTab('dynamic://speed-dial', '⚡ Speed Dial');
