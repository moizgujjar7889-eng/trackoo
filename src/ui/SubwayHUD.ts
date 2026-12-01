/* src/ui/subway-ui.css */
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap');

.kd-overlay {
  position: fixed;
  inset: 0;
  font-family: 'Fredoka', sans-serif;
  pointer-events: none;
  user-select: none;
  z-index: 20;
}

.kd-interactive {
  pointer-events: auto;
}

/* Loading Bar */
.kd-loader {
  position: fixed;
  inset: 0;
  background: linear-gradient(160deg, #0d1b2a 0%, #1b263b 50%, #e07a5f 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  z-index: 50;
}

.kd-progress-track {
  width: min(320px, 80vw);
  height: 18px;
  background: rgba(0, 0, 0, 0.45);
  border-radius: 999px;
  border: 3px solid #ffd166;
  overflow: hidden;
  margin-top: 14px;
}

.kd-progress-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, #06d6a0, #ffd166);
  transition: width 0.2s ease-out;
}

/* Top HUD */
.kd-topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 14px 16px;
}

.kd-pill {
  background: rgba(15, 23, 42, 0.78);
  border: 2.5px solid #ffd166;
  border-radius: 16px;
  padding: 6px 14px;
  color: #fff;
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  gap: 8px;
}

.kd-btn-3d {
  background: linear-gradient(180deg, #06d6a0 0%, #059669 100%);
  border: 3px solid #fff;
  border-radius: 18px;
  color: #fff;
  font-family: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  padding: 12px 28px;
  box-shadow: 0 6px 0 #065f46, 0 10px 20px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  transition: transform 0.08s;
}

.kd-btn-3d:active {
  transform: translateY(4px);
  box-shadow: 0 2px 0 #065f46;
}

/* Home Menu */
.kd-home {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px;
  background: radial-gradient(circle at center, transparent 35%, rgba(0, 0, 0, 0.55) 100%);
}

.kd-title {
  text-align: center;
  font-size: clamp(2.1rem, 7vw, 3.6rem);
  color: #ffd166;
  text-shadow: 0 5px 0 #d97706, 0 8px 18px rgba(0, 0, 0, 0.6);
  margin-top: 24px;
}

/* Ability Action Buttons */
.kd-abilities {
  position: fixed;
  bottom: 22px;
  right: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kd-ability-btn {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 3px solid #fff;
  background: linear-gradient(180deg, #3b82f6, #1d4ed8);
  color: #fff;
  font-weight: 700;
  font-size: 0.78rem;
  box-shadow: 0 5px 0 #1e3a8a;
  cursor: pointer;
}

.kd-ability-btn.cycle {
  background: linear-gradient(180deg, #f97316, #c2410c);
  box-shadow: 0 5px 0 #7c2d12;
    }
