const viewport = document.getElementById('viewport');
const urlInput = document.getElementById('url-input');
const tabsContainer = document.getElementById('tabs-container');
const gxPanel = document.getElementById('gx-panel');

// Контент встроенных страниц
function renderPage(page) {
  if (page === 'github') {
    urlInput.value = 'github.com/dynamic-red/browser';
    viewport.innerHTML = `
      <div class="github-box">
        <img src="avatar.svg" alt="Dynamic RED Logo">
        <h2>Dynamic RED Repository</h2>
        <p style="color:var(--text-muted); margin-top:8px;">
          Ваш кастомный браузер в стиле Opera GX с живыми темами, GX Control и SVG-аватаркой.
        </p>
        <button class="btn-accent" onclick="alert('Загрузите файлы index.html, style.css, script.js и avatar.svg в ваш репозиторий на GitHub!')">
          Инструкция по загрузке
        </button>
      </div>
    `;
  } else {
    urlInput.value = 'dynamic://speed-dial';
    viewport.innerHTML = `
      <div class="hero">
        <h1>DYNAMIC <span>RED</span></h1>
        <p>Gaming Browser • Cyber Edition</p>
      </div>
      <div class="speed-grid">
        <a class="tile" href="https://github.com" target="_blank"><span class="icon">🐙</span>GitHub</a>
        <a class="tile" href="https://youtube.com" target="_blank"><span class="icon">▶️</span>YouTube</a>
        <a class="tile" href="https://twitch.tv" target="_blank"><span class="icon">🟣</span>Twitch</a>
        <a class="tile" href="https://discord.com" target="_blank"><span class="icon">💬</span>Discord</a>
      </div>
    `;
  }
}

renderPage('speed-dial');

// Переключение вкладок
tabsContainer.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (!tab) return;
  if (e.target.classList.contains('close-tab')) {
    if (tabsContainer.children.length > 1) tab.remove();
    return;
  }
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  renderPage(tab.dataset.tab);
});

// Новая вкладка
document.getElementById('new-tab-btn').addEventListener('click', () => {
  const t = document.createElement('div');
  t.className = 'tab';
  t.dataset.tab = 'speed-dial';
  t.innerHTML = `<span>⚡ Новая вкладка</span><button class="close-tab">×</button>`;
  tabsContainer.appendChild(t);
  t.click();
});

// GX Control панель
document.getElementById('toggle-gx').addEventListener('click', (e) => {
  gxPanel.classList.toggle('open');
  e.currentTarget.classList.toggle('active');
});

document.getElementById('open-github-btn').addEventListener('click', () => renderPage('github'));

// Смена тем
document.querySelectorAll('.theme-dot').forEach(dot => {
  dot.addEventListener('click', () => {
    document.body.dataset.theme = dot.dataset.setTheme;
  });
});

// Симуляция живых графиков GX Control
setInterval(() => {
  const cpu = Math.floor(20 + Math.random() * 45);
  const ram = (3.2 + Math.random() * 2.5).toFixed(1);
  const net = (5 + Math.random() * 25).toFixed(1);
  document.getElementById('cpu-val').textContent = cpu + '%';
  document.getElementById('cpu-bar').style.width = cpu + '%';
  document.getElementById('ram-val').textContent = ram + ' GB';
  document.getElementById('ram-bar').style.width = (ram / 16 * 100) + '%';
  document.getElementById('net-val').textContent = net + ' MB/s';
  document.getElementById('net-bar').style.width = Math.min(net * 3, 100) + '%';
}, 1500);

// Анимация частиц на фоне
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let fxEnabled = true;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const particles = Array.from({ length: 50 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  r: Math.random() * 2 + 1,
  dx: (Math.random() - 0.5) * 0.6,
  dy: (Math.random() - 0.5) * 0.6
}));

document.getElementById('toggle-fx').addEventListener('click', () => fxEnabled = !fxEnabled);

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (fxEnabled) {
    const color = getComputedStyle(document.body).getPropertyValue('--accent').trim();
    ctx.fillStyle = color;
    particles.forEach(p => {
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
