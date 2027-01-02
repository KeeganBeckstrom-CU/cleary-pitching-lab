// ---------- The Lab's lock. Every report and data file on this site is encrypted; the key to open them sits in the Cleary app's database,
// where only a signed-in Cleary coach can read it (a player can read the key to his own numbers and nothing else).
// Used by the Lab's pages and by the Cleary PDP app, which shares the same sign-in.
(function () {
  if (window.LabVault) return;
  const BASE = new URL('..', document.currentScript.src).pathname;      // the Lab's folder, wherever this file was loaded from
  const URL_ = 'https://bxnxbyulbjnlkydcmppn.supabase.co', KEY = 'sb_publishable_8H49HwXFPXTBM4KvjLSGGg_J0J2ZhGI', SAVED = 'clearyLab.open';
  const raw = window.fetch.bind(window), enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), to64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
  let client = null, opening = null, state = null;      // state: { b: build, who: 'coach' or 'p:id', k: CryptoKey, files }

  const lib = () => (window.supabase && window.supabase.createClient ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js'; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.appendChild(s);
  }));
  async function sb() {
    if (window.LabVaultClient) return window.LabVaultClient();       // the PDP hands over its own sign-in
    if (!client) { await lib(); client = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }); }
    return client;
  }
  const manifest = () => raw(BASE + 'enc/vault.json', { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('offline'); return r.json(); });
  const aes = (u8) => crypto.subtle.importKey('raw', u8, 'AES-GCM', false, ['decrypt']);
  const decrypt = async (k, u8) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12) }, k, u8.slice(12));
  // the build key is wrapped to each reader's public key; his private key unwraps it
  async function unwrap(jwk, w) {
    const priv = await crypto.subtle.importKey('jwk', Object.assign({}, jwk, { key_ops: ['deriveBits'] }), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
    const eph = await crypto.subtle.importKey('raw', b64(w.e), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: eph }, priv, 256);
    const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    const kek = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('cleary-lab') }, hk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new Uint8Array(await decrypt(kek, b64(w.k)));
  }
  // a reader's name on this public site is a code made from his own key, so neither the file list nor the key list says who he is (same sum in tools/publish.py)
  async function code(row) {
    if (row.id === 'coach') return 'coach';
    const un = (s) => b64(s.replace(/-/g, '+').replace(/_/g, '/') + '='), pub = new Uint8Array([4, ...un(row.key.x), ...un(row.key.y)]);
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', pub))].slice(0, 8).map((n) => n.toString(16).padStart(2, '0')).join('');
  }
  async function finish(m, who, bytes, file) {
    state = { b: m.b, who, k: await aes(bytes), bundle: null };
    if (who !== 'coach') state.bundle = JSON.parse(await open_('p-' + file));
    return state;
  }
  async function open_(name, s) {
    s = s || state; const r = await raw(BASE + 'enc/' + s.b + '/' + name.replace(/\//g, '.') + '.bin'); if (!r.ok) throw new Error('missing');
    const plain = new Response(await decrypt(s.k, new Uint8Array(await r.arrayBuffer())));
    return new Response(plain.body.pipeThrough(new DecompressionStream('gzip'))).text();
  }
  // resolves to the state, or throws: 'signin', 'nokey', 'offline'
  function unlock() {
    if (state) return Promise.resolve(state);
    if (opening) return opening;
    opening = (async () => {
      const m = await manifest();
      if (!window.LabVaultClient) { try { const s = JSON.parse(sessionStorage.getItem(SAVED) || 'null'); if (s && s.b === m.b && s.who === 'coach') return await finish(m, s.who, b64(s.k)); } catch (e) { /* storage blocked or an old key */ } }
      const c = await sb(); if (!c) throw new Error('signin');
      const { data: { session } } = await c.auth.getSession(); if (!session) throw new Error('signin');
      const { data, error } = await c.from('lab_keys').select('id,key'); if (error) throw new Error(/fetch/i.test(error.message || '') ? 'offline' : 'nokey');
      const mine = (data || []).filter((r) => r.id === 'coach').concat((data || []).filter((r) => r.id !== 'coach')); let row = null, file = '';
      for (const r of mine) { const f = await code(r); if (m.w[f]) { row = r; file = f; break; } }
      if (!row) throw new Error('nokey');
      const bytes = await unwrap(row.key, m.w[file]), s = await finish(m, row.id, bytes, file);
      if (row.id === 'coach') { try { sessionStorage.setItem(SAVED, JSON.stringify({ b: m.b, who: row.id, k: to64(bytes) })); } catch (e) { /* storage blocked */ } }
      return s;
    })();
    opening.catch(() => {}).finally(() => { opening = null; });
    return opening;
  }
  // a page left open while the Lab is published still points at the old files, which are gone: open the new ones instead of failing
  async function read(name) {
    const s = await unlock();
    try { return await open_(name, s); } catch (e) {
      if (e.message !== 'missing') throw e; const m = await manifest(); if (m.b === s.b) throw e;
      if (state === s) state = null; return open_(name, await unlock());
    }
  }
  // data files: hand back the unlocked copy; anything else goes through untouched
  window.fetch = function (input, init) {
    let u; try { u = new URL(typeof input === 'string' ? input : input.url || String(input), document.baseURI); } catch (e) { return raw(input, init); }
    if (u.origin !== location.origin || !u.pathname.startsWith(BASE + 'data/')) return raw(input, init);
    const name = u.pathname.slice((BASE + 'data/').length);
    return unlock().then(async (s) => {
      if (s.bundle) return name in s.bundle ? new Response(JSON.stringify(s.bundle[name]), { status: 200 }) : new Response('', { status: 404 });
      return new Response(await read(name), { status: 200 });
    }).catch((e) => new Response('', { status: /signin|nokey/.test(e.message) ? 403 : 404 }));
  };
  window.LabVault = {
    unlock, sb,
    page: (n) => read('page.' + n),
    async signIn(email, password) { const c = await sb(); const { error } = await c.auth.signInWithPassword({ email, password }); if (error) throw error; },
    // emails a link that opens the PDP app's "Set a new password" page (one sign-in for both)
    async forgot(email) { const c = await sb(); const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/Cleary-PDP-s/' }); if (error) throw error; },
    async signOut() { try { sessionStorage.removeItem(SAVED); } catch (e) { /* storage blocked */ } state = null; const c = await sb(); await c.auth.signOut({ scope: 'local' }); },      // this browser only: the plain call ends his sign-in to every Cleary app on every device
    forget() { try { sessionStorage.removeItem(SAVED); } catch (e) { /* storage blocked */ } state = null; }
  };
})();
