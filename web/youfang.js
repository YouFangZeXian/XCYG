// Standalone open-source campus guide & info dialog (zero external portal dependency).
const repoUrl = 'https://github.com/YouFangZeXian/XCYG';
const pixel = !!document.querySelector('#game'),
  campus = pixel || !!document.querySelector('#view');
const symbols = {
  copy: 'M9 9h11v12H9z M15 6V3H4v12h2',
  close: 'M6 6l12 12M6 18 18 6',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  repo: 'M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.64-1.33-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z',
};
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[k]}"/></svg>`;

function panel(id, html) {
  const el = document.createElement('dialog');
  el.className = 'yf';
  el.id = id;
  el.setAttribute('aria-labelledby', id + 'Title');
  el.innerHTML = `<div class="yf-inner"><button class="yf-close" type="button" aria-label="关闭" data-done>${icon('close')}</button>${html}</div>`;
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-done]')) el.close();
  });
  document.body.append(el);
  return el;
}

function display(el) {
  document.dispatchEvent(new Event('yf:pause'));
  el.showModal();
  el.scrollTop = 0;
}

const copyButton = (key, label) =>
  `<button class="yf-copy" data-which="${key}" aria-label="复制${label}" title="复制${label}">${icon('copy')}</button>`;

const contact = panel(
  'contact',
  `
 <h2 id="contactTitle">开源说明与反馈</h2>
 <p>本项目为<strong>淅川一高校园 3D 建模与玩法的开源初级版本</strong>，仅供学习交流与娱乐体验，请勿用于商业用途或任何侵权行为。</p>
 <div class="yf-line">${icon('repo')}<div><small>GitHub 开源仓库</small><a id="yfRepo" href="${repoUrl}" target="_blank" rel="noopener">${repoUrl}</a></div>${copyButton('repo', '仓库地址')}</div>
 <div id="yfPosition" hidden></div><span class="yf-status" role="status"></span>`,
);

const values = { repo: repoUrl };
export function openContact(view) {
  const slot = contact.querySelector('#yfPosition');
  slot.hidden = !view;
  slot.replaceChildren();
  values.view = view?.code;
  if (view) {
    slot.innerHTML = `<div class="yf-line"><div><small></small><b>当前视角码</b></div>${copyButton('view', '当前视角码')}</div><details><summary>查看或恢复视角</summary><textarea rows="2" aria-label="视角码" id="code" spellcheck="false"></textarea><button class="yf-link" id="restore">回到此处</button></details>`;
    slot.querySelector('small').textContent = view.at;
    slot.querySelector('textarea').value = view.code;
    slot.querySelector('#restore').onclick = () => {
      if (view.restore(slot.querySelector('textarea').value.trim())) contact.close();
      else status('视角码无效，请从 XC19: 开始复制。');
    };
  }
  status('');
  display(contact);
}

function status(s) {
  contact.querySelector('.yf-status').textContent = s;
}

contact.addEventListener('click', async (e) => {
  const key = e.target.closest('[data-which]')?.dataset.which;
  if (!key) return;
  const value = values[key];
  try {
    await navigator.clipboard.writeText(value);
    status('已复制' + { repo: '仓库地址', view: '视角码' }[key]);
  } catch {
    const field =
      key === 'view' ? contact.querySelector('textarea') : e.target.closest('.yf-line').querySelector('a,b');
    if (key === 'view') {
      field.closest('details').open = true;
      field.value = value;
      field.focus();
      field.select();
    } else {
      const range = document.createRange();
      range.selectNodeContents(field);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(range);
    }
    status('已选中，请手动复制。');
  }
});

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-contact]')) openContact();
});

if (campus) {
  const guide = panel(
    'welcome',
    `
   <div class="yf-scene ${pixel ? 'yf-pixel' : ''}"></div>
   <h2 id="welcomeTitle">淅川一高 3D<small>开源初级版</small></h2>
   <p>当前为初级建模版本，建筑比例与细节仍在持续完善中。<strong>仅供学习交流与娱乐，请勿侵权。</strong></p>
   <section><h3>3D 漫游</h3>
   <p class="yf-desktop">WASD 移动，拖动转向，空格跳跃。飞行时 E 升、Q 降。F 切换步行与飞行，V 切换人称，M 打开校园地图，H 隐藏界面。</p>
   <p class="yf-touch">左手摇杆移动，右手拖动转向。飞行时用右下角升降，点「角色漫游」落地。</p>
   <p>点左上角校名可换地点、前往食堂/宿舍/教室与楼梯。本地静态预览默认单机自由探索。</p></section>
   <section><h3>像素版</h3><p>点地面行走，点楼名互动，地图可直达。<span class="yf-desktop">方向键移动，E 互动，M 打开地图。</span><span class="yf-touch">按住地面拖动也能走。</span></p></section>
   <p class="yf-invite">欢迎在 <a href="${repoUrl}" target="_blank" rel="noopener">GitHub 开源仓库</a> 提交 Issue / PR 共同改进。</p>
   <div class="yf-cta"><button class="yf-go" data-done autofocus>进入${pixel ? '像素校园' : '3D 漫游'} ${icon('arrow')}</button><a href="${pixel ? '../' : './pixel/'}">换成${pixel ? '3D' : '像素版'}</a></div>`,
  );
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-guide]')) {
      e.target.closest('dialog')?.close();
      display(guide);
    }
  });
  const lobby = document.getElementById('lobby');
  if (lobby) {
    guide.querySelector('.yf-go').textContent = '知道了';
  }
  let returning = false;
  try {
    returning = !pixel && JSON.parse(sessionStorage.getItem('xc/lake/return'))?.[0] === location.href;
  } catch {}
  if (!returning && !lobby) display(guide);
  const accounts = import('./campus/commons.js?v=client1');
  accounts.then((m) => m.accounts(panel, display)).catch(() => {});
}
