export type RideId = 'hoverboard' | 'bike';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type MissionKind = 'coins' | 'dist' | 'jumps' | 'slides' | 'powers';
export interface MissionState { k: MissionKind; target: number; progress: number }
const MISSION_KINDS: MissionKind[] = ['coins', 'dist', 'jumps', 'slides', 'powers'];

export interface SaveData {
  best: number;
  coins: number;
  char?: string;
  charV?: number;
  tokens: number;
  ownedRides: RideId[];
  equippedRide: RideId | null;
  soundEnabled: boolean;
  musicEnabled: boolean;
  quality: GraphicsQuality;
  tutorialSeen: boolean;
  missionDate: string;
  missionProgress: number;
  missionClaimed: boolean;
  missions: MissionState[]; // maujooda set ke 3 missions
  missionSet: number; // kitne sets poore hue (multiplier isi se)
  unlockedChars: string[];
  loginDate: string; // aakhri baar inaam kis din liya
  loginDay: number; // agla inaam kaun se din ka (0-6)
}
const KEY = 'karachi-dash-3d-save';
const DEFAULTS: SaveData = {
  best: 0, coins: 0, tokens: 0, ownedRides: [], equippedRide: null,
  soundEnabled: true, musicEnabled: true, quality: 'medium',
  tutorialSeen: false, missionDate: '', missionProgress: 0, missionClaimed: false,
  missions: [], missionSet: 0, unlockedChars: ['zayn'], loginDate: '', loginDay: 0,
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const rawOwned: unknown[] = Array.isArray(d.ownedRides) ? d.ownedRides : [];
      const owned: RideId[] = rawOwned.filter((v): v is RideId => v === 'hoverboard' || v === 'bike');
      const equipped = d.equippedRide === 'hoverboard' || d.equippedRide === 'bike' ? d.equippedRide : null;
      const quality = d.quality === 'low' || d.quality === 'high' ? d.quality : 'medium';
      return {
        best: Number(d.best) || 0,
        coins: Number(d.coins) || 0,
        char: typeof d.char === 'string' ? d.char : undefined,
        charV: typeof d.charV === 'number' ? d.charV : undefined,
        tokens: Math.max(0, Number(d.tokens) || 0),
        ownedRides: [...new Set<RideId>(owned)],
        equippedRide: equipped && owned.includes(equipped) ? equipped : null,
        soundEnabled: d.soundEnabled !== false,
        musicEnabled: d.musicEnabled !== false,
        quality,
        tutorialSeen: d.tutorialSeen === true,
        missionDate: typeof d.missionDate === 'string' ? d.missionDate : '',
        missionProgress: Math.max(0, Number(d.missionProgress) || 0),
        missionClaimed: d.missionClaimed === true,
        missions: Array.isArray(d.missions)
          ? d.missions
              .filter((m: any) => m && MISSION_KINDS.includes(m.k) && Number(m.target) > 0)
              .slice(0, 3)
              .map((m: any) => ({ k: m.k as MissionKind, target: Number(m.target), progress: Math.max(0, Number(m.progress) || 0) }))
          : [],
        missionSet: Math.max(0, Math.floor(Number(d.missionSet) || 0)),
        unlockedChars: Array.isArray(d.unlockedChars) ? [...new Set<string>(['zayn', ...d.unlockedChars.filter((v: unknown) => typeof v === 'string')])] : ['zayn'],
        loginDate: typeof d.loginDate === 'string' ? d.loginDate : '',
        loginDay: Math.max(0, Math.min(6, Math.floor(Number(d.loginDay) || 0))),
      };
    }
  } catch { /* ignore corrupt/old saves */ }
  return { ...DEFAULTS, ownedRides: [...DEFAULTS.ownedRides], missions: [], unlockedChars: ['zayn'] };
}

export function writeSave(d: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage may be unavailable */ }
}
