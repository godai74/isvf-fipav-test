// ISVF Match Center - Netlify Function, API dati (sola lettura)
// Endpoint: /.netlify/functions/fipav-data
const SOURCES = {
  calendar: 'https://data.fipavonline.it/api/v2/calendar/0/64481',
  tables: 'https://data.fipavonline.it/api/v2/tables/64481'
};

function unwrap(json, kind) {
  const candidates = Array.isArray(json) ? json : [json];
  for (const entry of candidates) {
    const data = entry?.data ?? entry;
    const value = kind === 'calendar' ? data?.matches : data?.teams;
    if (Array.isArray(value)) return value;
  }
  throw new Error('Formato JSON FIPAV non riconosciuto per ' + kind);
}

async function retrieve(kind) {
  const response = await fetch(SOURCES[kind], {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error('FIPAV HTTP ' + response.status);
  const json = await response.json();
  return unwrap(json, kind);
}

export default async function handler() {
  const [calendar, tables] = await Promise.allSettled([
    retrieve('calendar'), retrieve('tables')
  ]);
  const result = {
    girone: '64481',
    fetchedAt: new Date().toISOString(),
    calendar: calendar.status === 'fulfilled' ? calendar.value : null,
    tables: tables.status === 'fulfilled' ? tables.value : null,
    errors: {}
  };
  if (calendar.status === 'rejected') result.errors.calendar = calendar.reason.message;
  if (tables.status === 'rejected') result.errors.tables = tables.reason.message;
  const success = result.calendar !== null || result.tables !== null;
  return new Response(JSON.stringify(result), {
    status: success ? 200 : 502,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=60',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
