export type RideId = 'hoverboard' | 'bike';
export type GraphicsQuality = 'low' | 'medium' | 'high';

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
}
const KEY = 'karachi-dash-3d-save';
const DEFAULTS: SaveData = {
  best: 0, coins: 0, tokens: 0, ownedRides: [], equippedRide: null,
  soundEnabled: true, musicEnabled: true, quality: 'medium',
  tutorialSeen: false, missionDate: '', missionProgress: 0, missionClaimed: false,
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
      };
    }
  } catch { /* ignore corrupt/old saves */ }
  return { ...DEFAULTS, ownedRides: [...DEFAULTS.ownedRides] };
}

export function writeSave(d: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage may be unavailable */ }
}
