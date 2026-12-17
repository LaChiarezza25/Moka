import React, { useState } from 'react';
import Papa from 'papaparse';
import { today, iso, date, cents, money, initial, merge, settled, statusKey } from './model.js';
export function readCache(scope) {
  return JSON.parse(localStorage.getItem('moka-v1-' + scope) || 'null') || initial();
}
export function writeCache(scope, data) {
  try {
    localStorage.setItem('moka-v1-' + scope, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
const bytes = (s) => new TextEncoder().encode(s);
const b64 = (data) => {
  const b = new Uint8Array(data);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
};
const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
// Prefix compressed cloud archives to keep earlier encrypted files readable.
async function seal(data, key, compress = false) {
  const iv = random(12);
  let payload = bytes(JSON.stringify(data));
  let prefix = '';
  if (compress && typeof CompressionStream === 'function' && typeof DecompressionStream === 'function') {
    const stream = new Blob([payload]).stream().pipeThrough(new CompressionStream('gzip'));
    payload = await new Response(stream).arrayBuffer();
    prefix = 'gz:';
  }
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, payload);
  return prefix + b64(iv) + '.' + b64(encrypted);
}
async function unseal(blob, key) {
  const compressed = blob.startsWith('gz:');
  const [iv, body] = (compressed ? blob.slice(3) : blob).split('.');
  let data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(iv) }, key, raw(body));
  if (compressed) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    data = await new Response(stream).arrayBuffer();
  }
  return JSON.parse(new TextDecoder().decode(data));
}
async function password(s, p) {
  const pw = await crypto.subtle.importKey('raw', bytes(p), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: raw(s), iterations: 600000 },
    pw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
export async function backup(db, p, scope) {
  const salt = b64(random(16)),
    body = await seal({ db, scope }, await password(salt, p));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([salt + ':' + body], { type: 'application/octet-stream' }));
  link.download = 'Moka-' + scope + '-' + today() + '.moka';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export async function restore(file, p, scope) {
  const [salt, blob] = (await file.text()).split(':');
  const data = await unseal(blob, await password(salt, p));
  if (data.scope !== scope) throw Error('space');
  return data.db;
}
async function cloudRequest(p, body = {}) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(p.url)) throw Error('url');
  const result = await fetch(p.url, {
    method: 'POST',
    credentials: 'omit',
    body: JSON.stringify({ auth: p.auth, ...body }),
    signal: AbortSignal.timeout(25000),
  });
  if (!result.ok) throw Error('offline');
  const json = await result.json();
  if (json.error) throw Error(json.error);
  return json;
}
export async function exchange(p, local) {
  const key = await crypto.subtle.importKey('raw', raw(p.key), 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
  const { rev, blob } = await cloudRequest(p);
  if (!rev || (!blob && rev !== '0')) throw Error();
  const remote = blob ? await unseal(blob, key) : {};
  const combined = merge(local, remote);
  if (Object.keys(combined).some((k) => JSON.stringify(combined[k]) !== JSON.stringify(remote[k]))) {
    const put = await seal(combined, key, true);
    if (put.length > 195000) throw Error('size');
    const response = await cloudRequest(p, { rev, put });
    if (!response.ok) throw Error();
  }
  return combined;
}
export function CloudPanel({ scope, prefs, configure, refresh, syncState, toast, close }) {
  const [source, setSource] = useState('');
  const [keys, setKeys] = useState(null),
    [url, setUrl] = useState(''),
    [invite, setInvite] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false);
  const copy = async (s) => {
    try {
      await navigator.clipboard.writeText(s);
      toast('Copiato');
      warn('Copiato negli appunti.');
    } catch {
      prompt('Copia il testo', s);
    }
  };
  async function setup() {
    try {
      const name = 'moka-setup-' + scope;
      const info = JSON.parse(localStorage.getItem(name) || 'null') || {
        key: b64(random(32)),
        auth: b64(random(32)),
        scope,
      };
      localStorage.setItem(name, JSON.stringify(info));
      const hash = b64(await crypto.subtle.digest('SHA-256', bytes(info.auth)));
      const script = (await (await fetch('./cloud.txt')).text()).replace('HASH_DA_CONFIGURARE', hash);
      setKeys(info);
      setSource(script);
      await copy(script);
    } catch {
      warn('Connessione non disponibile. Riprova online.');
    }
  }
  async function connect() {
    wait(true);
    try {
      const p = invite ? JSON.parse(atob(invite.trim())) : { ...keys, url: url.trim() };
      if (p.scope !== scope || !p.auth || raw(p.key).length !== 32) throw Error();
      const check = await cloudRequest(p);
      if (!check.rev) throw Error();
      if (check.blob)
        await unseal(
          check.blob,
          await crypto.subtle.importKey('raw', raw(p.key), 'AES-GCM', false, ['decrypt']),
        );
      if (
        !confirm(
          'Unire tutti i dati di questo spazio con il cloud selezionato? Chi ha il codice può leggerli e modificarli.',
        )
      )
        return;
      localStorage.setItem('moka-sync-' + scope, JSON.stringify(p));
      localStorage.removeItem('moka-setup-' + scope);
      configure(p);
      close();
    } catch {
      warn('Controlla indirizzo, codice, spazio selezionato e permessi dello script.');
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      {prefs ? (
        <>
          <b>{syncState}</b>
          <button className="soft" onClick={() => refresh((t) => t + 1)}>
            Sincronizza ora
          </button>
          <p>
            Il codice dà accesso completo allo spazio. Custodiscilo come una password e passalo solo in
            privato a chi deve partecipare. Sull’altro telefono scegli lo stesso spazio e incolla il
            codice in Collega il cloud.
          </p>
          <button className="solid" onClick={() => copy(btoa(JSON.stringify(prefs)))}>
            Copia codice di accesso
          </button>
          <button
            className="danger"
            onClick={() => {
              if (
                confirm(
                  'Scollegare solo questo dispositivo? Le copie locali restano. Per revocare ogni accesso disattiva lo script su Google.',
                )
              ) {
                configure(null);
                localStorage.removeItem('moka-sync-' + scope);
                close();
              }
            }}
          >
            Scollega dispositivo
          </button>
        </>
      ) : (
        <>
          <p>
            Per condividere solo le spese di casa, attiva prima Famiglia su entrambi i telefoni. Il
            cloud facoltativo usa Google Apps Script con i limiti dell’account gratuito. I dati sono
            cifrati sul telefono.
          </p>
          <label>
            Ho già un codice
            <textarea
              autoComplete="off"
              placeholder="Incolla il codice di accesso"
              value={invite}
              onChange={(e) => setInvite(e.target.value)}
            />
          </label>
          {!invite && (
            <details>
              <summary>Crea un nuovo cloud</summary>
              <p>Una sola volta, meglio dal computer. Usa un progetto diverso per ogni spazio.</p>
              <button className="soft" onClick={setup}>
                1. Copia lo script personale
              </button>
              {source && (
                <label>
                  Script da verificare
                  <textarea readOnly value={source} onFocus={(e) => e.target.select()} />
                </label>
              )}
              <p>
                2. Apri{' '}
                <a href="https://script.google.com/home" target="_blank" rel="noreferrer">
                  Google Apps Script
                </a>
                , crea un nuovo progetto, sostituisci tutto con lo script copiato e salva.
              </p>
              <p>
                3. Scegli Esegui il deployment, Nuovo deployment, App web. Esegui come te e consenti
                accesso a Chiunque. Lo script controlla il codice segreto. Autorizza solo il tuo
                progetto e copia l’URL che finisce in /exec.
              </p>
              <input
                placeholder="URL dell’app web"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </details>
          )}
          <button className="solid" disabled={busy || (!invite && (!url || !keys))} onClick={connect}>
            Collega e sincronizza
          </button>
        </>
      )}
      {error && <small>{error}</small>}
      <small>
        Quando l’app è aperta, sincronizza dopo le modifiche e ogni minuto. Sulla stessa voce prevale
        l’ultima modifica. Limite di circa 140 KB per spazio dopo la compressione sui browser compatibili. Se superi il limite i nuovi dati restano
        locali. Conserva anche copie cifrate.
      </small>
    </div>
  );
}
function bankDate(s) {
  const parts = s.trim().split(/[.\/-]/);
  if (parts[0]?.length === 4) parts.reverse();
  if (parts.length !== 3 || !/^\d{4}$/.test(parts[2])) return '';
  const d = parts
    .reverse()
    .map((p) => p.padStart(2, '0'))
    .join('-');
  return d === iso(date(d)) ? d : '';
}
export function Bank({ accounts, cats, db, save }) {
  const [data, set] = useState([]),
    [head, cols] = useState([]),
    [mapping, map] = useState([]),
    [acc, select] = useState(accounts[0].id),
    [skip, exclude] = useState([]),
    [error, say] = useState('');
  async function parse(file) {
    if (!file) return;
    const parsed = Papa.parse((await file.text()).replace(/^\uFEFF/, ''), {
      skipEmptyLines: 'greedy',
      delimitersToGuess: [';', ',', '\t'],
    });
    const [titles, ...values] = parsed.data;
    if (!titles || titles.length < 3 || !values.length || values.length > 1500) {
      say('Servono intestazione, tre colonne e massimo 1.500 movimenti.');
      return;
    }
    cols(titles);
    set(values);
    map(
      [/data/i, /descrizione|causale|esercente/i, /importo|amount/i].map((re, i) => {
        let pos = titles.findIndex((c) => re.test(c));
        return pos < 0 ? i : pos;
      }),
    );
    exclude([]);
    say('');
  }
  const known = new Set(
    settled(db)
      .filter((r) => r.acc === acc)
      .map((r) => [r.d, r.kind, r.amount, r.name].join('|')),
  );
  const items = data.flatMap((line, i) => {
    const d = bankDate(line[mapping[0]] || ''),
      n = cents((line[mapping[2]] || '').replace(/^\+/, '')),
      name = (line[mapping[1]] || '').trim().slice(0, 90);
    if (!d || !Number.isFinite(n) || !n || !name) return [];
    const kind = n < 0 ? 'out' : 'in',
      amount = Math.abs(n),
      k = [d, kind, amount, name].join('|');
    if (known.has(k)) return [];
    known.add(k);
    return [{ i, d, amount, kind, name }];
  });
  const chosen = items.filter((a) => !skip.includes(a.i));
  function handle() {
    const batch = chosen.flatMap(({ d, name, amount, kind }) => {
      const id = crypto.randomUUID();
      return [
        {
          id,
          name,
          amount,
          kind,
          start: d,
          group: 'entry',
          acc,
          cat: db.tag && !db.tag.deleted ? 'tag' : cats[0].id,
          every: 0,
          span: 1,
        },
        { id: statusKey(id, d), group: 'status', d, done: true, parent: id },
      ];
    });
    save(batch, 'Importati ' + chosen.length + ' movimenti');
  }
  return (
    <div className="stack">
      <p>
        Esporta un CSV con data, descrizione e importo con segno (uscite negative). Il file viene letto
        sul dispositivo. Rivedi le righe prima di salvarle.
      </p>
      <input type="file" accept=".csv,text/csv" onChange={(e) => parse(e.target.files[0])} />
      {error && <small>{error}</small>}
      {!!head.length && (
        <>
          <label>
            Conto
            <select value={acc} onChange={(e) => select(e.target.value)}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          {['Data', 'Descrizione', 'Importo'].map((l, i) => (
            <label key={l}>
              {l}
              <select
                value={mapping[i]}
                onChange={(e) => map(mapping.map((x, j) => (i === j ? +e.target.value : x)))}
              >
                {head.map((h, k) => (
                  <option key={k} value={k}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <small>
            Escluse {data.length - items.length} righe duplicate o non valide. Verifica eventuali
            pagamenti già segnati con nomi diversi.
          </small>
          {items.map((a) => (
            <label key={a.i} className="toggle">
              <input
                type="checkbox"
                checked={!skip.includes(a.i)}
                onChange={(e) =>
                  exclude(e.target.checked ? skip.filter((n) => n !== a.i) : [...skip, a.i])
                }
              />
              {a.d} · {a.name} · {money(a.kind === 'out' ? -a.amount : a.amount)}
            </label>
          ))}
          <button
            className="solid sticky"
            disabled={!chosen.length || new Set(mapping).size < 3}
            onClick={handle}
          >
            Importa {chosen.length} movimenti
          </button>
        </>
      )}
    </div>
  );
}
