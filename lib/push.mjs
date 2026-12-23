import crypto from 'node:crypto';
import { kort } from './kort.mjs';

/** Stuur wv/extra naar de portal: POST /api/ingest/{entity}, HMAC-SHA256 over methode, pad, tijd, request-id en body. */
export async function push(env, entity, payload, { tries = 3, wait = 5000 } = {}) {
  const body = JSON.stringify(payload);
  const url = `${env.PORTAL_URL.replace(/\/$/, '')}/api/ingest/${entity}`;
  for (let attempt = 1; ; attempt++) {
    // Elke poging een nieuwe tijd en request-id: de portal accepteert een request-id maar één keer.
    const ts = Math.floor(Date.now() / 1000);
    const rid = crypto.randomBytes(18).toString('base64url');
    const sig = crypto.createHmac('sha256', env.INGEST_SECRET).update(`POST\n/api/ingest/${entity}\n${ts}\n${rid}\n${body}`).digest('hex');
    let res;
    let text;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Timestamp': String(ts), 'X-Request-Id': rid, 'X-Signature': sig, 'User-Agent': 'smeetsit-scraper' },
        body,
      });
      text = await res.text(); // ook het lezen van het antwoord kan op het netwerk stuklopen
    } catch (e) {
      // Netwerkfout: opnieuw proberen. De ingest slaat ongewijzigde data niet dubbel op, dus herhalen is veilig.
      if (attempt >= tries) throw new Error(`Ingest ${entity}: ${kort(e)} (na ${attempt} pogingen)`);
      await new Promise((r) => setTimeout(r, wait * attempt));
      continue;
    }
    if (res.status >= 500 && attempt < tries) {
      await new Promise((r) => setTimeout(r, wait * attempt));
      continue;
    }
    if (!res.ok) throw new Error(`Ingest ${entity}: HTTP ${res.status} ${text.slice(0, 500)}`);
    return JSON.parse(text);
  }
}
