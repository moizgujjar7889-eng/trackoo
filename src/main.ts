import './ui/subway-ui.css';
import { KarachiDashGame } from './game/KarachiDashGame';

const app = document.getElementById('app') || document.body;

app.innerHTML = `
  <div id="game-canvas-host" style="position:fixed;inset:0;width:100vw;height:100vh;"></div>

  <!-- Loader -->
  <div id="kd-loader" class="kd-loader">
    <div style="font-size:2rem;font-weight:700;">KARACHI DASH 3D</div>
    <div id="kd-load-label" style="margin-top:6px;opacity:0.9;">Initializing...</div>
    <div class="kd-progress-track">
      <div id="kd-load-fill" class="kd-progress-fill"></div>
    </div>
  </div>

  <!-- HUD Overlay -->
  <div id="kd-hud" class="kd-overlay" style="display:none;">
    <div class="kd-topbar">
      <div style="display:flex;gap:10px;">
        <div class="kd-pill">SCORE <strong id="hud-score">0</strong></div>
        <div class="kd-pill">COINS <strong id="hud-coins">0</strong></div>
      </div>
      <button id="btn-pause" class="kd-pill kd-interactive" style="cursor:pointer;">II PAUSE</button>
    </div>

    <div class="kd-abilities kd-interactive">
      <button id="btn-cycle" class="kd-ability-btn cycle">CYCLE<br/><span id="cycle-status">READY</span></button>
      <button id="btn-hover" class="kd-ability-btn">BOARD<br/><span id="hover-status">READY</span></button>
    </div>
  </div>

  <!-- Home Screen -->
  <div id="kd-home" class="kd-home kd-overlay" style="display:none;">
    <div class="kd-title">KARACHI DASH 3D</div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-bottom:44px;" class="kd-interactive">
      <button id="btn-play" class="kd-btn-3d">▶ TAP TO PLAY</button>
    </div>
  </div>

  <!-- Game Over Modal -->
  <div id="kd-gameover" class="kd-loader" style="display:none;background:rgba(15,23,42,0.88);">
    <div style="font-size:2.2rem;font-weight:700;color:#ffd166;">RUN OVER!</div>
    <div style="margin:14px 0;font-size:1.15rem;">
      Score: <strong id="go-score">0</strong> • Coins: <strong id="go-coins">0</strong> • Dist: <strong id="go-dist">0</strong>m
    </div>
    <button id="btn-retry" class="kd-btn-3d kd-interactive">↻ PLAY AGAIN</button>
  </div>
`;

const host = document.getElementById('game-canvas-host')!;
const loaderEl = document.getElementById('kd-loader')!;
const loadFill = document.getElementById('kd-load-fill') as HTMLElement;
const loadLabel = document.getElementById('kd-load-label')!;
const homeEl = document.getElementById('kd-home')!;
const hudEl = document.getElementById('kd-hud')!;
const gameOverEl = document.getElementById('kd-gameover')!;

const game = new KarachiDashGame(host, {
  onLoadProgress: (pct, label) => {
    loadFill.style.width = `${pct}%`;
    loadLabel.textContent = label;
  },
  onReady: () => {
    loaderEl.style.display = 'none';
    homeEl.style.display = 'flex';
  },
  onStatsUpdate: (stats) => {
    document.getElementById('hud-score')!.textContent = String(stats.score);
    document.getElementById('hud-coins')!.textContent = String(stats.coins);

    const cycleEl = document.getElementById('cycle-status')!;
    const hoverEl = document.getElementById('hover-status')!;

    if (stats.activeVehicle === 'cycle') {
      cycleEl.textContent = `${stats.vehicleTimer}s`;
      hoverEl.textContent = stats.cooldown > 0 ? `${stats.cooldown}s` : 'READY';
    } else if (stats.activeVehicle === 'hoverboard') {
      hoverEl.textContent = `${stats.vehicleTimer}s`;
      cycleEl.textContent = stats.cooldown > 0 ? `${stats.cooldown}s` : 'READY';
    } else {
      const cdText = stats.cooldown > 0 ? `${stats.cooldown}s` : 'READY';
      cycleEl.textContent = cdText;
      hoverEl.textContent = cdText;
    }
  },
  onGameOver: (finalScore, coins, distance) => {
    hudEl.style.display = 'none';
    document.getElementById('go-score')!.textContent = String(finalScore);
    document.getElementById('go-coins')!.textContent = String(coins);
    document.getElementById('go-dist')!.textContent = String(distance);
    gameOverEl.style.display = 'flex';
  },
});

document.getElementById('btn-play')!.addEventListener('click', () => {
  homeEl.style.display = 'none';
  gameOverEl.style.display = 'none';
  hudEl.style.display = 'block';
  game.startGame();
});

document.getElementById('btn-retry')!.addEventListener('click', () => {
  gameOverEl.style.display = 'none';
  hudEl.style.display = 'block';
  game.startGame();
});

document.getElementById('btn-pause')!.addEventListener('click', () => {
  game.togglePause();
});

document.getElementById('btn-cycle')!.addEventListener('click', () => {
  game.activateVehicle('cycle');
});

document.getElementById('btn-hover')!.addEventListener('click', () => {
  game.activateVehicle('hoverboard');
});

game.init();
