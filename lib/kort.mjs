// Alleen de eerste regel van een foutmelding: Playwright zet daaronder de verzoekheaders, met de sleutel van SnelStart.
// Deze repo is openbaar en dus ook het logboek van elke run.
export const kort = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 300);
