const NUSAJEJAK = 'https://nusajejak.stei.site/api';
const FRESH_MS = 5 * 60_000;
const STALE_MS = 60 * 60_000;

const destinations = { 'demo-ubud': 'ubud' };

async function fetchJson(fetcher, url, headers = {}) {
  const response = await fetcher(url, {
    headers: { Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(3000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function cached(load, now) {
  let saved;
  let inFlight;
  return async function read() {
    if (saved && now() - saved.time < FRESH_MS) return saved;
    inFlight ??= (async () => {
      try {
        saved = { value: await load(), time: now(), stale: false };
        return saved;
      } catch {
        if (saved && now() - saved.time <= STALE_MS) return { ...saved, stale: true };
        return null;
      } finally {
        inFlight = null;
      }
    })();
    return inFlight;
  };
}

function selectEvent(events, partnerId, now) {
  return events
    .filter((event) => event?.destinationId === partnerId && event.status === 'PUBLISHED'
      && typeof event.id === 'string' && typeof event.title === 'string' && event.title.trim()
      && Date.parse(event.startAt) < Date.parse(event.endAt) && Date.parse(event.endAt) > now)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))[0];
}

function partnerLink(value) {
  try {
    const url = new URL(value);
    const allowed = ['nusajejak.stei.site', 'nusa-jejak-tubes-pawm-tst.vercel.app'];
    if (url.protocol === 'https:' && allowed.includes(url.host) && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    // The link is optional until NusaJejak confirms its public page.
  }
  return null;
}

export function createVisitService({
  fetcher = fetch,
  now = Date.now,
  nusaVisitUrl = process.env.NUSA_VISIT_URL,
} = {}) {
  const readers = new Map(Object.values(destinations).map((partnerId) => [
    partnerId,
    cached(async () => {
      const result = await fetchJson(fetcher, `${NUSAJEJAK}/destinations/${partnerId}`);
      if (result?.id !== partnerId || !Array.isArray(result.events)) {
        throw new Error('Invalid NusaJejak destination');
      }
      return result;
    }, now),
  ]));
  const url = partnerLink(nusaVisitUrl);

  return async function getVisit(slug) {
    if (!Object.hasOwn(destinations, slug)) return null;
    const partnerId = destinations[slug];
    const destination = await readers.get(partnerId)();
    if (!destination) return { status: 'unavailable', event: null };
    const event = selectEvent(destination.value.events, partnerId, now());
    if (!event) return { status: 'empty', event: null };

    return {
      status: 'available',
      event: {
        title: event.title,
        startAt: event.startAt,
        endAt: event.endAt,
        sample: destination.value.isSample === true || event.isSample === true,
        registrationOpen: destination.stale ? null : event.registrationOpen ?? null,
        spotsLeft: !destination.stale && Number.isInteger(event.spotsLeft) && event.spotsLeft >= 0
          ? event.spotsLeft : null,
        url,
        fetchedAt: new Date(destination.time).toISOString(),
        stale: destination.stale,
      },
    };
  };
}
