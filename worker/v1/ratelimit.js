/* 요청 횟수 제한.
   1) env.V1_RL(Workers Rate Limiting 바인딩)이 있으면 그것을 먼저 쓴다(데이터센터별, 10초·60초 창만 가능. 설정은 wrangler.jsonc 주석 참고).
   2) 없으면 이 isolate 메모리에서 센다(같은 서버 인스턴스 안에서만: 대략적인 제한). DB·KV에 쓰지 않는다(쓰기 비용·개인정보).
   IP는 해시만 메모리에 잠깐 둔다. 저장하지 않는다 */
export const LIMITS = Object.freeze({
  create: [10, 3600],   // IP당 시간당 새 플레이어 10명
  write: [60, 600],     // 플레이어당 10분에 쓰기 60번(덱·결과·닉네임)
  read: [240, 600],     // 플레이어(또는 IP)당 10분에 읽기 240번
  admin: [120, 60],
  cloud_put: [6, 60],   // 클라우드 저장 올리기: 플레이어당 분당 6번(하루 200번은 D1 cloud_usage가 센다)
  cloud_get: [30, 60],  // 클라우드 저장 받기: 플레이어당 분당 30번
  link: [10, 3600],     // 기기 연결 코드·복구 코드 입력: IP당 시간당 10번
  code: [10, 3600],     // 기기 연결 코드·복구 코드 만들기: 플레이어당 시간당 10번
  google_nonce: [10, 3600], // Google challenges per player and IP
  google_login: [30, 3600], // Google proof verification per player and IP
  roster_get: [240, 600],   // roster hub list/file/cover reads per IP
  roster_put: [5, 600],     // roster hub upload tries per device (the daily 5 per player is counted in D1)
  roster_dlc: [1, 86400],   // one counted download per IP per item per day
  roster_comment: [20, 600], // posting or editing a roster discussion
  roster_report: [10, 3600], // roster hub reports per player
  tele: [60, 86400],         // play insight batches per hashed device per day (in memory only)
  tele_ip: [300, 3600],      // play insight batches per IP per hour (hashed key in memory only)
});
const mem = new Map();
export function _resetRL() { mem.clear(); }
export async function limited(env, kind, key, now) {
  const [max, win] = LIMITS[kind] || [60, 60];
  if (env.V1_RL && typeof env.V1_RL.limit === 'function') {
    try { const r = await env.V1_RL.limit({ key: kind + ':' + key }); if (r && r.success === false) return true; } catch (e) {}
  }
  const slot = Math.floor(now / 1000 / win), k = kind + ':' + key + ':' + slot;
  const n = (mem.get(k) || 0) + 1; mem.set(k, n);
  if (mem.size > 20000) { for (const kk of mem.keys()) { if (!kk.endsWith(':' + slot)) mem.delete(kk); } if (mem.size > 20000) mem.clear(); }
  return n > max;
}
export async function ipKey(req, env) {
  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (!ip) return 'noip';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((env.RL_SALT || 'fronttime-v1') + '|' + ip));
  return [...new Uint8Array(d).slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
}
