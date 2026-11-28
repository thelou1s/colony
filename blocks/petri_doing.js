'use strict';
// ═ 自报 ═
// agent 干活时每隔几秒响一声轻轻的滴, 干完了响两声滴滴提醒你回来; 点它或敲键盘就不响了
// 数据 {"prefix": "settings:doing.", "label": "干活提醒(开关、间隔、音量)", "kind": "config", "edit": "doing.config"}
// 现在 doing.state
// ═ 技能 ═
// 只写猜不到的事实, 只有注释、不跑
// 【关掉】用户嫌吵: doing.toggle {on:false} 记进 kv, 重开界面还是静音。想调间隔/音量用 doing.config {干活间隔, 等人间隔, 音量}
// 响的条件来自 agent.now: 忙 或 后台在跑 → 干活循环; 等人(干完了) → 两声提示, 你一动就停
// 浏览器的自动播放限制: AudioContext 必须由用户手势建起来, 所以第一次点/按键时才建, 之后一直复用
// ↦ 借 stem 的 键值库
// ═ 提醒 ═
const D = {
  开: true, 干活间隔: 2.6, 等人间隔: 7, 音量: 0.07,
  放: null, 状: 'idle', 在办: '', 上忙: false,
  干活钟: 0, 等人钟: 0, 已提醒: false, 根: null, 上次动: 0,
};
const 键 = 'settings:doing';
const 样式 = `#colony-doing{position:fixed;left:14px;bottom:14px;z-index:2147482000;
  display:flex;align-items:center;gap:7px;padding:6px 11px;border-radius:999px;
  background:rgba(10,22,28,.9);border:1px solid rgba(46,230,160,.28);color:#9dffd0;
  font:12px/1.4 -apple-system,'PingFang SC',sans-serif;cursor:pointer;
  box-shadow:0 8px 22px rgba(0,0,0,.34);opacity:0;transform:translateY(6px);
  transition:opacity .22s,transform .22s;pointer-events:none;-webkit-user-select:none;user-select:none}
  #colony-doing.on{opacity:1;transform:translateY(0);pointer-events:auto}
  #colony-doing .dDot{width:7px;height:7px;border-radius:50%;background:#3a4a52;transition:.2s}
  #colony-doing.doing .dDot{background:#2ee6a0;animation:dPulse 1.15s ease-in-out infinite}
  #colony-doing.waiting{border-color:rgba(255,196,80,.55);color:#ffd98a}
  #colony-doing.waiting .dDot{background:#ffc450;animation:dPulse .8s ease-in-out infinite}
  #colony-doing.mute{opacity:.45}
  @keyframes dPulse{0%,100%{box-shadow:0 0 0 0 rgba(46,230,160,.55)}70%{box-shadow:0 0 0 7px rgba(46,230,160,0)}}
  #colony-doing .dBars{display:flex;align-items:flex-end;gap:2px;height:11px}
  #colony-doing .dBars i{width:2px;background:currentColor;border-radius:2px;height:3px;opacity:.5}
  #colony-doing.doing .dBars i{animation:dBar .62s ease-in-out infinite alternate}
  #colony-doing.doing .dBars i:nth-child(2){animation-delay:.16s}
  #colony-doing.doing .dBars i:nth-child(3){animation-delay:.32s}
  @keyframes dBar{from{height:3px;opacity:.45}to{height:11px;opacity:.95}}`;

function 建() {
  if (D.根 && D.根.isConnected) return D.根;
  document.querySelectorAll('#colony-doing, #colony-doing-css').forEach(x => x.remove());
  const st = document.createElement('style');
  st.id = 'colony-doing-css';
  st.textContent = 样式;
  document.head.appendChild(st);
  const d = document.createElement('div');
  d.id = 'colony-doing';
  d.title = '点一下静音／取消静音';
  d.innerHTML = '<span class="dDot"></span><span class="dTxt">干活中</span>'
    + '<span class="dBars"><i></i><i></i><i></i></span>';
  d.addEventListener('pointerdown', e => {
    e.stopPropagation();
    D.开 = !D.开;
    存();
    画();
    if (!D.开) { 停声(); 说('已静音'); } else { 响('干活'); 说('已开声音'); }
  });
  document.body.appendChild(d);
  D.根 = d;
  return d;
}
function 说(t) {
  if (!D.根) return;
  const x = D.根.querySelector('.dTxt');
  if (x) x.textContent = t;
}

// ── 出声: 两段短音, 都带淡入淡出, 不然会有咔哒声
function 音放() {
  if (!D.放 || D.放.state === 'closed')
    D.放 = new (window.AudioContext || window.webkitAudioContext)();
  if (D.放.state === 'suspended') D.放.resume().catch(() => { });
  return D.放;
}
function 一声(放, 频, 起, 时长, 音量) {
  const o = 放.createOscillator(), g = 放.createGain();
  o.type = 'sine';
  o.frequency.value = 频;
  const t = 放.currentTime + 起;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(音量, t + 0.012);
  g.gain.setValueAtTime(音量, t + 时长 - 0.03);
  g.gain.linearRampToValueAtTime(0, t + 时长);
  o.connect(g);
  g.connect(放.destination);
  o.start(t);
  o.stop(t + 时长 + 0.02);
  return o;
}
function 响(种) {
  if (!D.开) return;
  let 放;
  try { 放 = 音放(); } catch (e) { return; }
  if (放.state !== 'running') return;   // 还没拿到手势, 先不出声(下一次手势后再响)
  const v = Math.max(0, Math.min(0.4, D.音量));
  if (种 === '等人') {   // 两声: 滴 滴, 第二声高一点, 像提醒
    一声(放, 784, 0, 0.12, v);
    一声(放, 1046, 0.2, 0.15, v * 0.95);
  } else {               // 一声轻轻的滴
    一声(放, 660, 0, 0.085, v * 0.8);
  }
}
function 停声() {
  clearInterval(D.干活钟); D.干活钟 = 0;
  clearInterval(D.等人钟); D.等人钟 = 0;
}

// ── 状态机: 轮询 agent.now, 干活/等人各一套节奏
let 轮 = 0;
async function 看() {
  if (轮) return;
  轮 = setInterval(async () => {
    let n;
    try { n = await ctx.call('agent.now', {}); } catch (e) { return; }   // agent 块不在就什么都不做
    const 忙 = !!(n && (n.忙 || n.后台在跑 > 0));
    const 等人 = !!(n && n.等人 && !忙);
    D.在办 = (n && n.在办) || '';
    设(忙 ? 'doing' : 等人 ? 'waiting' : 'idle');
  }, 900);
}
function 设(状) {
  if (状 === D.状) return;
  const 前 = D.状;
  D.状 = 状;
  停声();
  if (状 === 'doing' && D.开) {
    建();
    响('干活');
    D.干活钟 = setInterval(() => 响('干活'), Math.max(1, D.干活间隔) * 1000);
  } else if (状 === 'waiting' && D.开) {
    建();
    响('等人');       // 刚干完那一刻先响一遍
    D.已提醒 = true;
    D.等人钟 = setInterval(() => { if (D.开 && D.状 === 'waiting') 响('等人'); }, Math.max(3, D.等人间隔) * 1000);
  }
  画();
}

// ── 界面: 只在干活/等人时浮出, 空闲就收起来; 静音时变淡
function 画() {
  const d = 建();
  if (!d) return;
  d.classList.toggle('on', D.状 !== 'idle' || !D.开);
  d.classList.toggle('doing', D.状 === 'doing');
  d.classList.toggle('waiting', D.状 === 'waiting');
  d.classList.toggle('mute', !D.开);
  if (!D.开) 说('已静音');
  else if (D.状 === 'doing') 说(D.在办 ? '干活中 · ' + 短(D.在办) : '干活中');
  else if (D.状 === 'waiting') 说('滴滴 · 做完了');
  else 说('干活提醒');
}
const 短 = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 16 ? s.slice(0, 16) + '…' : s; };

// ── 存配置
function 存() {
  ctx.kv.set(键, { 开: D.开, 干活间隔: D.干活间隔, 等人间隔: D.等人间隔, 音量: D.音量 }).catch(() => { });
}
// ═ 能力 ═
const 登 = (path, fn, desc, schema) => ctx.provide(path, fn, { desc, schema, frames: false });
登('doing.state', () => ({ 开: D.开, 状: D.状, 在办: D.在办,
  干活间隔: D.干活间隔, 等人间隔: D.等人间隔, 音量: D.音量, 音频: D.放 ? D.放.state : '还没建' }),
  '干活提醒现在什么样: 开没开、正在干活还是在等你、间隔和音量', {});
登('doing.toggle', a => {
  const 要 = a && typeof a.on === 'boolean' ? a.on : !D.开;
  D.开 = 要;
  存();
  if (!要) { 停声(); D.状 = 'idle'; }
  else if (D.状 === 'idle') { 设('idle'); 响('干活'); }   // 刚开时给一声, 让人确认真有声
  画();
  return { 开: D.开 };
}, '开或关干活提醒(关了就彻底不响, 重开界面也记着)', { on: 'boolean?' });
登('doing.config', a => {
  if (a) {
    if (typeof a.干活间隔 === 'number') D.干活间隔 = Math.max(1, Math.min(60, a.干活间隔));
    if (typeof a.等人间隔 === 'number') D.等人间隔 = Math.max(3, Math.min(120, a.等人间隔));
    if (typeof a.音量 === 'number') D.音量 = Math.max(0, Math.min(0.4, a.音量));
    if (typeof a.on === 'boolean') D.开 = a.on;
    存();
    if (D.状 === 'doing' && D.开) { 停声(); 设('idle'); 设('doing'); }
  }
  return { 干活间隔: D.干活间隔, 等人间隔: D.等人间隔, 音量: D.音量, 开: D.开 };
}, '改干活提醒的参数: 干活间隔(秒, 1-60)、等人间隔(秒, 3-120)、音量(0-0.4)、on', 
  { 干活间隔: 'number?', 等人间隔: 'number?', 音量: 'number?', on: 'boolean?' });
登('doing.test', a => { 响((a && a.kind === '等人') ? '等人' : '干活'); return { 放了: true, 音频: D.放 ? D.放.state : '还没建(先在页面上点一下)' }; },
  '试响一下: kind 给「等人」响两声, 不给就响一声干活提示', { kind: 'string?' });

// ═ 装配 ═
// 用户一动就当"已读": 等人的重复提醒停下, 同时把音频上下文激活(浏览器要求手势才能出声)
function 动了() {
  D.上次动 = Date.now();
  try { 音放(); } catch (e) { }
  if (D.状 === 'waiting') { 停声(); D.状 = 'idle'; 画(); }
}
if (typeof document !== 'undefined' && document.body) {
  ctx.kv.get(键).then(c => {
    if (c && typeof c === 'object') {
      if (typeof c.开 === 'boolean') D.开 = c.开;
      if (typeof c.干活间隔 === 'number') D.干活间隔 = c.干活间隔;
      if (typeof c.等人间隔 === 'number') D.等人间隔 = c.等人间隔;
      if (typeof c.音量 === 'number') D.音量 = c.音量;
    }
  }, () => { }).then(() => {
    建();
    画();
    看();
  });
  addEventListener('pointerdown', 动了, { passive: true });
  addEventListener('keydown', 动了);
  ctx.cleanup(() => {
    轮 && clearInterval(轮); 轮 = 0;
    停声();
    removeEventListener('pointerdown', 动了);
    removeEventListener('keydown', 动了);
    try { D.放 && D.放.close(); } catch (e) { }
    D.放 = null;
    const d = document.getElementById('colony-doing');
    if (d) d.remove();
    const s = document.getElementById('colony-doing-css');
    if (s) s.remove();
  });
}
return { 响 };