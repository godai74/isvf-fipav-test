const ENDPOINTS = {
  calendario: 'https://data.fipavonline.it/api/v2/calendar/0/64481',
  classifica: 'https://data.fipavonline.it/api/v2/tables/64481'
};

export default async () => {
  const results = {};
  for (const [name, url] of Object.entries(ENDPOINTS)) {
    const started = Date.now();
    try {
      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000),
        redirect: 'follow'
      });
      const contentType = response.headers.get('content-type') || '';
      let jsonValid = false;
      let items = null;
      if (response.ok && contentType.includes('json')) {
        const payload = await response.json();
        jsonValid = true;
        const data = payload?.data ?? payload;
        const list = name === 'calendario' ? data?.matches : data?.teams;
        items = Array.isArray(list) ? list.length : null;
      }
      results[name] = {
        reachable: response.ok,
        httpStatus: response.status,
        contentType,
        jsonValid,
        items,
        durationMs: Date.now() - started
      };
    } catch (error) {
      results[name] = {
        reachable: false,
        errorType: error?.name || 'Error',
        errorMessage: String(error?.message || 'Errore sconosciuto').slice(0, 180),
        durationMs: Date.now() - started
      };
    }
  }
  return new Response(JSON.stringify({
    test: 'FIPAV Netlify server-side',
    checkedAt: new Date().toISOString(),
    results
  }, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
};

export const config = { path: '/api/fipav-test' };
