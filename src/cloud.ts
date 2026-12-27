type Presence = { playerId: string; displayName: string; x: number; z: number; floor: number; level: number; xp: number };
declare global { interface Window { GAME_API_URL?: string } }

const endpoint = (window.GAME_API_URL || '').trim();
const configured = /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(endpoint);
const storedId = localStorage.getItem('smk_sim_player_id');
const playerId = storedId || (crypto.randomUUID?.() ?? `p-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
localStorage.setItem('smk_sim_player_id', playerId);
const savedName = localStorage.getItem('smk_sim_player_name');
const displayName = savedName || `Tamu-${playerId.slice(0, 5).toUpperCase()}`;

export function getPlayerName() { return displayName; }
export function isCloudConfigured() { return configured; }

// GAS ContentService redirects responses; no-cors text/plain is used for fire-and-forget writes.
// The browser cannot read the POST response. Public online count is read separately via JSONP.
export function sendPresence(data: Omit<Presence, 'playerId' | 'displayName'>) {
  if (!configured) return;
  const payload: Presence & { action: string } = { action: 'heartbeat', playerId, displayName, ...data };
  void fetch(endpoint, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload), keepalive: true
  }).catch(() => undefined);
}

export function readOnlineCount(onCount: (count: number) => void) {
  if (!configured) return;
  const callback = `smkGameCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const script = document.createElement('script');
  const timer = window.setTimeout(() => cleanup(), 9000);
  const cleanup = () => { window.clearTimeout(timer); delete (window as any)[callback]; script.remove(); };
  (window as any)[callback] = (result: { online?: number }) => {
    onCount(Number(result?.online || 0)); cleanup();
  };
  script.src = `${endpoint}?action=online&callback=${callback}&t=${Date.now()}`;
  script.onerror = cleanup;
  document.head.appendChild(script);
}
