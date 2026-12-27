// ───────────── Cloud: alles zusammen (Laden, Speichern, Live-Updates) ─────────────
// Vorher alle 20 Sekunden die ganze Datenbank abgefragt. Jetzt hält die App eine Live-Verbindung:
// Änderungen von Kollegen sind sofort da, und in Ruhe fließen keine Daten.
// Klappt die Live-Verbindung nicht (z. B. Firmen-WLAN blockiert sie), wird wie bisher regelmäßig abgefragt.
import { useState, useEffect, useRef } from 'react';
import { CloudPayload } from '../types';
import { applyTombstones, mergePayloads } from '../hilfen/zusammenfuehren';
import { formatEndpointUrl } from '../hilfen/allgemein';
import { isFirebaseUrl, hasAdminSession, stripAdminOnly, forceTokenRefresh } from '../hilfen/anmeldung';
import { normalizePayload, cloneData, getRemote, patchRemote, buildPatch } from './remote';
import { Paket, merkeGespeichert, paketAnwenden, schonDa, unterschied } from './aenderungen';
import { openLive, LiveHandle, LiveFail } from './live';

/** Notschalter (und für Tests): localStorage „hinkel_no_live“ = „1“ schaltet die Live-Verbindung ab */
/** So lange darf die App im Hintergrund sein, bevor die Live-Verbindung getrennt wird (Test: localStorage lt_hintergrund_ms) */
const HINTERGRUND_MS = (() => { try { return Number(localStorage.getItem('lt_hintergrund_ms')) || 90000; } catch { return 90000; } })();
const liveDisabled = () => { try { return localStorage.getItem('hinkel_no_live') === '1'; } catch { return false; } };

const OFFEN = 'hinkel_offen';
const werBinIch = () => { try { return (localStorage.getItem('hinkel_username') || '').trim().toLowerCase(); } catch { return ''; } };

export function useCloud(cloudUrl: string, emptyCloud: CloudPayload, isFast: () => boolean) {
  const [cloudData, setCloudData] = useState<CloudPayload>(() => {
    try {
      const cached = localStorage.getItem('hinkel_cloud_backup');
      return cached ? { ...emptyCloud, ...JSON.parse(cached) } : emptyCloud;
    } catch { return emptyCloud; }
  });

  const cloudDataRef = useRef<CloudPayload>(cloudData);
  useEffect(() => { cloudDataRef.current = cloudData; }, [cloudData]);

  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [liveOn, setLiveOn] = useState(false);
  const syncQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const isFastRef = useRef(isFast);
  isFastRef.current = isFast;

  // Alle Cloud-Zugriffe laufen nacheinander. So überholen sich Abrufen und Speichern nicht.
  function enqueueSync<T>(task: () => Promise<T>): Promise<T> {
    const run = syncQueueRef.current.then(task, task);
    syncQueueRef.current = run.catch(() => undefined);
    return run;
  }

  // Offene Änderungen (Version 301): stehen sofort auf dem Gerät und bleiben dort, bis die Cloud sie bestätigt hat.
  // Auch wenn die App gleich danach geschlossen wird, geht nichts verloren.
  const offenRef = useRef<Paket[]>(null as unknown as Paket[]);
  if (!offenRef.current) { let l: any = []; try { l = JSON.parse(localStorage.getItem(OFFEN) || '[]'); } catch {} offenRef.current = Array.isArray(l) ? l.filter((x) => x && Array.isArray(x.c)) : []; }
  const setOffen = (l: Paket[]) => {
    offenRef.current = l;
    try { if (l.length) localStorage.setItem(OFFEN, JSON.stringify(l)); else localStorage.removeItem(OFFEN); } catch {}
  };
  const schlangeRef = useRef(''); if (!schlangeRef.current) schlangeRef.current = Math.random().toString(36).slice(2, 10);
  const nummerRef = useRef(0);

  // Zähler für laufendes Speichern und Merker für fehlgeschlagenes Speichern (offline)
  const pendingWritesRef = useRef(0);
  const unsyncedRef = useRef<boolean>((() => { try { return localStorage.getItem('hinkel_unsynced') === '1' || offenRef.current.length > 0; } catch { return false; } })());
  const setUnsynced = (v: boolean) => {
    unsyncedRef.current = v;
    try { if (v) localStorage.setItem('hinkel_unsynced', '1'); else localStorage.removeItem('hinkel_unsynced'); } catch {}
  };

  const persistLocally = (payload: CloudPayload) => {
    cloudDataRef.current = payload;
    setCloudData(payload);
    try { localStorage.setItem('hinkel_cloud_backup', JSON.stringify(payload)); } catch {}
  };

  // Live-Stand, der während des Speicherns ankam (wird danach übernommen, siehe settleLive)
  const lastLiveRef = useRef<any>(null);
  const liveDirtyRef = useRef(false);

  const liveRef = useRef<LiveHandle | null>(null);
  const letzteRef = useRef<Paket | null>(null); // zuletzt gespeichertes Paket mit Merker
  const liveAbRef = useRef(0);                  // vorher ist der Live-Stand vielleicht noch zu alt

  /** Aktueller Cloud-Stand. Steht die Live-Verbindung, muss nicht jedes Mal alles neu geladen werden. */
  const holeStand = async (targetUrl: string): Promise<CloudPayload | null> => {
    if (liveRef.current?.frisch() && lastLiveRef.current && Date.now() > liveAbRef.current) {
      const live = normalizePayload(JSON.parse(JSON.stringify(lastLiveRef.current)));
      if (!letzteRef.current || schonDa(live, letzteRef.current)) return live;
    }
    return getRemote(targetUrl);
  };

  /** Offene Änderungen auf den Cloud-Stand anwenden und speichern. neu = gerade gemachte Änderung (rechnet mit dem frischen Stand). */
  const nachspeichern = async (targetUrl: string, remote: CloudPayload, neu?: { x: Paket; updater: (c: CloudPayload) => CloudPayload }): Promise<boolean> => {
    const basis = cloneData(remote);
    const ende = neu ? offenRef.current.indexOf(neu.x) + 1 : offenRef.current.length;
    const dran = offenRef.current.slice(0, ende);
    const fertig = (weg: Paket[], stand: CloudPayload) => {
      setOffen(offenRef.current.filter((x) => !weg.includes(x)));
      const zeigen = cloneData(stand);
      offenRef.current.forEach((x) => paketAnwenden(zeigen, x, undefined));
      persistLocally(applyTombstones(zeigen));
      setUnsynced(false);
    };
    const mitMerker = (x: Paket) => x.c.length > 0 && !!x.wer && (x.c.some((c) => c.t === 'plus' || (c.p[0] === 'progress' && c.p[1] === x.wer)));
    const baue = (liste: Paket[]) => {
      let next = cloneData(basis);
      liste.forEach((x) => {
        if (schonDa(basis, x)) return;
        if (neu && x === neu.x) {
          const vor = cloneData(next);
          try { next = neu.updater(next); x.c = unterschied(vor, next); } catch { next = vor; paketAnwenden(next, x, basis.tombstones); }
          setOffen(offenRef.current); // genau das merken, was gleich geschrieben wird
        } else paketAnwenden(next, x, basis.tombstones);
        if ((basis.tombstones?.users?.[x.wer] || 0) <= x.ts) merkeGespeichert(next, x);
      });
      return applyTombstones(next);
    };
    const next = baue(dran);
    const r = await patchRemote(targetUrl, basis, next);
    if (r === 'ok') {
      const letzte = [...dran].reverse().find(mitMerker);
      if (letzte && schonDa(next, letzte)) letzteRef.current = letzte;
      if (dran.some((x) => !mitMerker(x))) liveAbRef.current = Date.now() + 3000;
      fertig(dran, next);
      return true;
    }
    // Eine kaputte Änderung darf nicht alles andere für immer aufhalten: einzeln versuchen, Abgelehntes weglassen
    if (r === 'ungueltig' && dran.length) {
      neu = undefined;
      const frisch = await getRemote(targetUrl); if (!frisch) return false;
      let stand = frisch;
      for (const x of dran) {
        const alt = cloneData(stand), n = cloneData(stand);
        if (!schonDa(stand, x)) { paketAnwenden(n, x, stand.tombstones); merkeGespeichert(n, x); }
        const e = await patchRemote(targetUrl, alt, n);
        if (e === 'fehler') return false;
        if (e === 'ok') stand = n;
        fertig([x], stand);
      }
      liveAbRef.current = Date.now() + 3000;
      return true;
    }
    return false;
  };

  // Abrufen: Die Cloud ist die Wahrheit. So kommen gelöschte Einträge (Nutzer, Bestenliste, Artikel …) nicht wieder zurück.
  // Nur was auf diesem Gerät noch offen ist, wird darauf angewendet und hochgeladen.
  const fetchCloudData = (customUrl?: string): Promise<CloudPayload | null> => {
    const targetUrl = formatEndpointUrl(customUrl !== undefined ? customUrl : cloudUrl);
    if (!targetUrl) { setCloudConnected(false); return Promise.resolve(null); }
    return enqueueSync(async () => {
      if (pendingWritesRef.current > 0) return cloudDataRef.current; // gleich wird sowieso gespeichert
      try {
        const remote = await getRemote(targetUrl);
        if (!remote) throw new Error('Nicht erreichbar');
        if (offenRef.current.length) {
          if (!(await nachspeichern(targetUrl, remote))) { setUnsynced(true); throw new Error('Nicht gespeichert'); }
        } else if (unsyncedRef.current) {
          // mit einer älteren Version offline gewesen: nur die eigenen Daten nachreichen
          const next = mergePayloads(cloudDataRef.current, cloneData(remote), werBinIch());
          if ((await patchRemote(targetUrl, remote, next)) === 'ok') setUnsynced(false);
          persistLocally(next);
        } else persistLocally(remote);
        setCloudConnected(true);
        return cloudDataRef.current;
      } catch {
        setCloudConnected(false);
        return null;
      }
    });
  };

  // Nach dem Speichern: Kam währenddessen etwas live an und steckt die eigene Änderung schon darin,
  // wird dieser Stand übernommen. Sonst kommt die eigene Änderung gleich als Live-Meldung zurück.
  const settleLive = () => {
    if (!liveDirtyRef.current || !lastLiveRef.current) return;
    liveDirtyRef.current = false;
    if (unsyncedRef.current) return;
    const live = normalizePayload(JSON.parse(JSON.stringify(lastLiveRef.current)));
    const diff = buildPatch(live, cloudDataRef.current);
    const left = hasAdminSession() ? diff : stripAdminOnly(diff);
    if (Object.keys(left).length === 0) persistLocally(live);
  };

  // Speichern: Die Änderung wird sofort lokal angezeigt und danach auf den frischen Cloud-Stand angewendet.
  // So gehen weder Änderungen von Kollegen verloren noch kommen Löschungen zurück.
  const mutateCloudData = (updater: (current: CloudPayload) => CloudPayload) => {
    const vorher = cloudDataRef.current;
    const nachher = updater(cloneData(vorher));
    const targetUrl = formatEndpointUrl(cloudUrl);
    if (!targetUrl) { persistLocally(nachher); return; }
    nummerRef.current = Math.max(nummerRef.current + 1, Date.now());
    const x: Paket = { q: schlangeRef.current, s: nummerRef.current, ts: Date.now(), wer: werBinIch(), c: unterschied(vorher, nachher) };
    setOffen([...offenRef.current, x]);
    persistLocally(nachher);
    pendingWritesRef.current += 1;
    enqueueSync(async () => {
      if (!offenRef.current.includes(x)) { pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1); if (pendingWritesRef.current === 0) settleLive(); return; }
      setIsSyncing(true);
      let ok = false;
      try {
        const remote = await holeStand(targetUrl);
        ok = !!remote && await nachspeichern(targetUrl, remote, { x, updater });
      } catch {}
      if (!ok) setUnsynced(true);
      setCloudConnected(ok);
      pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
      setIsSyncing(false);
      if (pendingWritesRef.current === 0) settleLive();
    });
  };

  // Neuer Live-Stand von Firebase
  const applyLive = (raw: any) => {
    lastLiveRef.current = raw;
    if (pendingWritesRef.current > 0) { liveDirtyRef.current = true; return; } // nach dem Speichern übernehmen
    if (unsyncedRef.current) { fetchCloudData(); return; } // offline Gespeichertes erst zusammenführen und hochladen
    persistLocally(normalizePayload(raw));
    setCloudConnected(true);
  };
  const applyLiveRef = useRef(applyLive);
  applyLiveRef.current = applyLive;
  const fetchRef = useRef(fetchCloudData);
  fetchRef.current = fetchCloudData;

  useEffect(() => {
    if (!cloudUrl) return;
    const target = formatEndpointUrl(cloudUrl);
    const fetchNow = () => fetchRef.current();
    const canLive = !!target && isFirebaseUrl(target) && typeof EventSource !== 'undefined' && !liveDisabled();
    let disposed = false;
    let live: LiveHandle | null = null;
    let liveOk = false;       // Live-Verbindung hat Daten geliefert
    let connecting = false;
    let gen = 0;              // Nummer der aktuellen Verbindung (alte Meldungen ignorieren)
    let failures = 0;
    let lastAuthRetry = 0;
    let retryTimer = 0, openTimer = 0;
    let lastPoll = Date.now();

    const markLive = (on: boolean) => {
      liveOk = on; setLiveOn(on);
      try { document.documentElement.dataset.cloudLive = on ? '1' : '0'; } catch {}
    };
    const closeLive = () => {
      gen++;
      window.clearTimeout(openTimer);
      if (live) live.close();
      live = null; liveRef.current = null; connecting = false;
      markLive(false);
    };
    const fail = (why: LiveFail) => {
      closeLive();
      if (disposed) return;
      window.clearTimeout(retryTimer);
      // Anmeldung abgelaufen (nach einer Stunde): frischen Schlüssel holen und gleich neu verbinden
      if (why === 'auth' && Date.now() - lastAuthRetry > 15000) {
        lastAuthRetry = Date.now();
        forceTokenRefresh();
        connect();
        return;
      }
      // Sofort wie bisher laden, damit nichts fehlt, und die Live-Verbindung später nochmal versuchen
      lastPoll = Date.now(); fetchNow();
      failures++;
      const wait = why === 'cancel' ? 60000 : Math.min(60000, 5000 * 2 ** Math.min(failures - 1, 4));
      retryTimer = window.setTimeout(connect, wait);
    };
    async function connect() {
      if (!canLive || disposed || live || connecting || document.hidden) return;
      connecting = true;
      const my = ++gen;
      const h = await openLive(target, {
        onData: (raw) => {
          if (my !== gen) return;
          if (!liveOk) { markLive(true); failures = 0; window.clearTimeout(openTimer); }
          applyLiveRef.current(raw);
        },
        onFail: (why) => { if (my === gen) fail(why); },
      });
      if (my !== gen || disposed || document.hidden) { if (h) h.close(); if (my === gen) connecting = false; return; }
      connecting = false;
      if (!h) { fail('error'); return; }
      live = h; liveRef.current = h;
      // Kommt nicht schnell genug etwas an: wie bisher abrufen, damit die Daten sofort da sind
      openTimer = window.setTimeout(() => { if (!liveOk && my === gen) { lastPoll = Date.now(); fetchNow(); } }, 4000);
    }

    if (canLive) connect();
    else fetchNow();

    // Ersatzweg ohne Live-Verbindung: nur abfragen, solange die App sichtbar ist (spart Datenvolumen und Akku).
    // Alle 20 Sekunden, im Quiz Battle alle 5 Sekunden, und sofort beim Zurückkehren in die App.
    const interval = window.setInterval(() => {
      if (document.hidden || liveOk) return;
      const fast = isFastRef.current();
      if (Date.now() - lastPoll < (fast ? 5000 : 20000)) return;
      lastPoll = Date.now(); fetchNow();
    }, 2500);
    // Version 272: App im Hintergrund: Verbindung erst nach 90 Sekunden trennen (Akku). Wer nur kurz in eine
    // andere App wechselt, behält die Verbindung, dann muss nicht der ganze Stand des Teams neu geladen werden.
    let hiddenTimer = 0;
    const onVisible = () => {
      if (document.hidden) {
        if (canLive && !hiddenTimer) hiddenTimer = window.setTimeout(() => { hiddenTimer = 0; if (document.hidden) { closeLive(); window.clearTimeout(retryTimer); } }, HINTERGRUND_MS);
        return;
      }
      window.clearTimeout(hiddenTimer); hiddenTimer = 0;
      if (canLive) { if (!live && !connecting) { failures = 0; connect(); } }
      else { lastPoll = Date.now(); fetchNow(); }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    // Sobald das Gerät wieder Netz hat: sofort abgleichen, offline Gespeichertes wird dabei nachgeschickt
    const onOnline = () => {
      if (!canLive || unsyncedRef.current) fetchNow();
      if (canLive && !live && !connecting) { window.clearTimeout(retryTimer); failures = 0; connect(); }
    };
    window.addEventListener('online', onOnline);
    return () => {
      disposed = true;
      window.clearTimeout(hiddenTimer);
      closeLive();
      window.clearTimeout(retryTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onOnline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudUrl]);

  return { cloudData, cloudDataRef, isSyncing, cloudConnected, setCloudConnected, liveOn, unsyncedRef, fetchCloudData, mutateCloudData };
}
