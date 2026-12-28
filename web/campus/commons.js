// The session is shared across 3D and pixel views via both SameSite=Lax cookie and Bearer token fallback
// so users in any browser/network (Wi-Fi, 4G/5G, proxies, WeChat/QQ WebViews, cookie-restricted tabs) can join reliably.
export let account = null;
export let nickname = '';
export let peers = [];
export let mapPeople = [];
const q = (s) => document.querySelector(s);
const STORE_KEY = 'xc:campus:session:v2';

function readStored() {
  for (const store of [localStorage, sessionStorage]) {
    try {
      const raw = store.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return null;
}
function writeStored(data) {
  for (const store of [localStorage, sessionStorage]) {
    try {
      if (data) store.setItem(STORE_KEY, JSON.stringify(data));
      else store.removeItem(STORE_KEY);
    } catch {}
  }
}

function apiTarget(action) {
  const client = window.__XCYG_CLIENT__;
  const base = (client?.getApiOrigin?.() || '').replace(/\/+$/, '');
  const cross = Boolean(base);
  return { url: `${base}/api/campus/${action}`, cross, client };
}

async function request(action, body, attempt = 0) {
  const saved = readStored();
  const { url, cross, client } = apiTarget(action);
  const headers = {};
  if (saved?.token) headers.Authorization = `Bearer ${saved.token}`;
  if (client?.platform) {
    headers['X-XCYG-Client'] = client.platform;
    headers['X-XCYG-Client-Version'] = client.version || '0.1.0';
  }
  if (body) headers['Content-Type'] = 'application/json';
  try {
    const r = await fetch(url, {
      cache: 'no-store',
      credentials: cross ? 'omit' : 'same-origin',
      ...(cross ? { mode: 'cors' } : {}),
      signal: AbortSignal.timeout(15000),
      headers,
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.error || `请求失败 (${r.status})`), { status: r.status });
    return data;
  } catch (e) {
    if (!e.status && attempt < 1) {
      await new Promise((res) => setTimeout(res, 650));
      return request(action, body, attempt + 1);
    }
    throw e;
  }
}

const lobby = q('#lobby');
let channel;
try {
  channel = new BroadcastChannel('xc:auth');
  channel.onmessage = () => {
    if (!lobby || document.body.dataset.play === 'online') location.reload();
    else {
      account = null;
      nickname = '';
      ready = null;
      if (q('#wardrobe[open][data-choice=online]')) q('#wardrobe').close();
    }
  };
} catch {}

function status(label) {
  document.querySelectorAll('[data-live]').forEach((el) => {
    if (el.textContent !== label) el.textContent = label;
  });
  const count = q('#nearby');
  if (count) {
    count.hidden = !label.startsWith('同场');
    count.textContent = label;
  }
}

export let ready = lobby ? null : identify();
function identify() {
  return request('me')
    .then(({ id, name }) => {
      account = id;
      nickname = name || (id ? '同学 ' + id.slice(0, 6) : '');
      if (!id) writeStored(null);
      status(id ? nickname : '起名联机');
    })
    .catch(() => {
      account = null;
      nickname = '';
      status(navigator.onLine === false ? '离线 · 单机可用' : '离线 · 重试');
    });
}

export async function connect() {
  ready = identify();
  await ready;
  return account;
}

function message(e) {
  if (e.status) return e.message;
  if (navigator.onLine === false) return '当前处于离线状态，可直接选择单机自由探索。';
  return lobby ? '网络连接波动，请稍候重试，或先选择自由探索。' : '连接失败，可先以游客进入。';
}

export function accounts(panel, display) {
  const dialog = panel(
    'auth',
    `<h2 id="authTitle">加入联机大世界</h2><p id="who"></p>
 <form id="quickJoin">
   <label>你的名字<input name="nickname" placeholder="起个名字即可进入（1–12 字）" required maxlength="12" autocomplete="nickname"></label>
 </form>
 <form id="credentials" hidden>
   <label>旧账号<input name="login" placeholder="4–24 位字母、数字或下划线" autocapitalize="none" autocomplete="username" pattern="[A-Za-z0-9_]{4,24}" maxlength="24"></label>
   <label>密码<input type="password" name="password" placeholder="至少 12 位" autocomplete="current-password" minlength="12" maxlength="128"></label>
 </form>
 <p class="fineprint">${
   lobby
     ? '只需起个名字，无需注册或密码。进入大世界后，同场同学能看到你的名字、校服形象和校园位置。'
     : '起个名字即可与同场同学互相看见位置。本地手帐与布置仍保存在当前设备，退出可切回游客档。'
 }</p>
 <div class="yf-status" role="status"></div>
 <div class="yf-cta"><button class="yf-commit" form="quickJoin" id="signIn">确认并进入</button><button class="yf-link" type="button" id="switchAuth">切换旧账号</button></div>`,
  );
  const quickForm = q('#quickJoin'),
    credForm = q('#credentials'),
    submit = q('#signIn'),
    swap = q('#switchAuth'),
    notice = dialog.querySelector('.yf-status');
  let mode = 'join'; // 'join' | 'login' | 'signed'

  function show() {
    if (account && mode !== 'join') mode = 'signed';
    const isSigned = !!account && mode === 'signed';
    const isLegacy = !account && mode === 'login';
    quickForm.hidden = isLegacy;
    credForm.hidden = !isLegacy;
    submit.setAttribute('form', isLegacy ? 'credentials' : 'quickJoin');
    if (isSigned) {
      q('#who').textContent = `当前名字：${nickname}`;
      quickForm.nickname.value = nickname;
      submit.textContent = '修改名字';
      swap.hidden = false;
      swap.textContent = '退出联机';
    } else if (isLegacy) {
      q('#who').textContent = '使用此前注册的县高账号登录';
      submit.textContent = '登录';
      swap.hidden = false;
      swap.textContent = '返回起名直进';
    } else {
      q('#who').textContent = '起个名字，直接进入大世界';
      const saved = readStored();
      if (!quickForm.nickname.value && saved?.name) quickForm.nickname.value = saved.name;
      submit.textContent = lobby ? '起名并选形象' : '起名并进入';
      swap.hidden = false;
      swap.textContent = '已有密码账号';
    }
    notice.textContent = '';
  }

  swap.onclick = async () => {
    if (account && mode === 'signed') {
      await send('logout');
      return;
    }
    mode = mode === 'login' ? 'join' : 'login';
    show();
  };

  document.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-account]')) return;
    if (lobby && document.body.dataset.play === 'solo') return;
    await ready;
    mode = account ? 'signed' : 'join';
    show();
    display(dialog);
    if (!quickForm.hidden) setTimeout(() => quickForm.nickname.focus(), 40);
  });

  dialog.onclose = () => {
    credForm.reset();
    notice.textContent = '';
  };

  async function send(explicitAction) {
    const action = explicitAction || (mode === 'login' ? 'login' : 'join');
    submit.disabled = swap.disabled = true;
    notice.textContent = action === 'logout' ? '正在退出…' : '正在连接大世界…';
    try {
      const payload =
        action === 'logout'
          ? { id: account }
          : action === 'join'
            ? { name: quickForm.nickname.value }
            : { login: credForm.login.value, password: credForm.password.value };
      const result = await request(action, payload);
      if (action === 'logout') {
        writeStored(null);
        account = null;
        nickname = '';
        channel?.postMessage('changed');
        return location.reload();
      }
      if (result.token) writeStored({ token: result.token, name: result.name });
      channel?.postMessage('changed');
      if (!lobby || !result.id) return location.reload();
      account = result.id;
      nickname = result.name || '同学 ' + account.slice(0, 6);
      status(nickname);
      submit.disabled = swap.disabled = false;
      dialog.close();
      lobby.dispatchEvent(new Event('signed-in'));
    } catch (e) {
      notice.textContent = message(e);
      submit.disabled = swap.disabled = false;
    }
  }

  quickForm.onsubmit = (e) => {
    e.preventDefault();
    if (!submit.disabled) send('join');
  };
  credForm.onsubmit = (e) => {
    e.preventDefault();
    if (!submit.disabled) send('login');
  };

  ready?.then(() => {
    const intro = q('#welcome .yf-go');
    if (intro && !account) intro.firstChild.textContent = '游客进入 ';
  });
}

// Cap network work to a single in-flight request and omit private rooms entirely.
export async function share(position, changed) {
  await ready;
  if (!account) return;
  let delay = 1250,
    previous = '',
    last = 0,
    ended = false;
  // Push privacy changes without waiting for movement or closing the backpack.
  let mapChanged = false;
  document.addEventListener('campus-map-change', () => { mapChanged = true; });
  async function pulse() {
    if (ended) return;
    try {
      if (document.hidden || q('#welcome[open]') || q('#auth[open]')) return;
      const pose = position() ?? { kind: 'private' },
        state = JSON.stringify(pose);
      if (!mapChanged && state === previous && (pose.kind === 'private' || Date.now() - last < 3700)) return;
      mapChanged = false;
      const { people, count, locations = [] } = await request('sync', { ...pose, id: account });
      previous = state;
      last = Date.now();
      delay = 1250;
      status(pose.kind === 'private' ? '室内 · 单人' : `同场 ${count} 人`);
      mapPeople = locations;
      peers = people;
      changed(peers);
    } catch (e) {
      mapPeople = [];
      peers = [];
      changed(peers);
      delay = Math.min(delay * 2, 12000);
      ended = e.status === 401;
      status(ended ? '联机已失效，刷新' : '网络波动 · 重连中');
    } finally {
      if (!ended) setTimeout(pulse, delay);
    }
  }
  if (lobby)
    addEventListener(
      'pagehide',
      () => {
        ended = true;
        const saved = readStored();
        const { url, cross, client } = apiTarget('sync');
        const headers = { 'Content-Type': 'application/json' };
        if (saved?.token) headers.Authorization = `Bearer ${saved.token}`;
        if (client?.platform) {
          headers['X-XCYG-Client'] = client.platform;
          headers['X-XCYG-Client-Version'] = client.version || '0.1.0';
        }
        fetch(url, {
          method: 'POST',
          keepalive: true,
          credentials: cross ? 'omit' : 'same-origin',
          ...(cross ? { mode: 'cors' } : {}),
          headers,
          body: JSON.stringify({ id: account, kind: 'private' }),
        }).catch(() => {});
      },
      { once: true },
    );
  pulse();
}
