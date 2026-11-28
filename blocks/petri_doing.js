'use strict';
// ═ 自报 ═
// agent 干活时每隔几秒响一声轻轻的滴, 干完了响两声滴滴提醒你回来; 动一下鼠标或敲键盘就不响了
// 数据 {"prefix": "settings:doing.", "label": "干活提醒(开关、间隔、音量)", "kind": "config", "edit": "doing.config"}
// 现在 doing.state
// ═ 技能 ═
// 只写猜不到的事实, 只有注释、不跑
// 【关掉】用户嫌吵: doing.toggle {on:false}, 记进 kv, 重开界面还是静音。想调间隔/音量用 doing.config
// 响的条件来自 agent.now: 忙 或 后台在跑 → 干活循环; 等人(干完了) → 两声提示, 你一动就停
// 只有声音, 没有任何界面元素
// 浏览器的自动播放限制: AudioContext 必须由用户手势建起来, 所以第一次点/按键时才建, 之后一直复用
// ↦ 借 stem 的 键值库
// ═ 提醒 ═
const D = {
  开: true, 干活响: false, 干活间隔: 2.6, 等人间隔: 7, 音量: 0.07,
  放: null, 状: 'idle', 在办: '', 认了: false,
  干活钟: 0, 等人钟: 0, 上次动: 0, 响过: 0,
};
const 键 = 'settings:doing';

// ── 出声: 每段都带淡入淡出, 直起直落会有咔哒声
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
  if (放.state !== 'running') return;
  const v = Math.max(0, Math.min(0.4, D.音量));
  if (种 === '等人') {
    一声(放, 784, 0, 0.12, v);
    一声(放, 1046, 0.2, 0.15, v * 0.95);
  } else {
    一声(放, 660, 0, 0.085, v * 0.8);
  }
  D.响过++;
}
function 停声() {
  clearInterval(D.干活钟); D.干活钟 = 0;
  clearInterval(D.等人钟); D.等人钟 = 0;
}

// ── 状态机: 轮询 agent.now, 干活/等人各一套节奏
let 轮 = 0;
function 看() {
  if (轮) return;
  轮 = setInterval(function () {
    ctx.call('agent.now', {}).then(function (n) {
      const 忙 = !!(n && (n.忙 || n.后台在跑 > 0));
      const 等人 = !!(n && n.等人 && !忙);
      D.在办 = (n && n.在办) || '';
      设(忙 ? 'doing' : (等人 ? 'waiting' : 'idle'));
    }).catch(function () { });
  }, 900);
}
function 设(状) {
  if (状 === D.状) return;
  D.状 = 状;
  停声();
  if (状 === 'doing') {
    D.认了 = false;      // 新的一轮开始了, 下次干完要重新提醒
    if (D.开 && D.干活响) {
      响('干活');
      D.干活钟 = setInterval(function () { 响('干活'); }, Math.max(1, D.干活间隔) * 1000);
    }
  } else if (状 === 'waiting' && D.开 && !D.认了) {
    // 认了 = 你动过了, 这一轮就别再响了(不然你敲一个字它就响一遍)
    响('等人');
    D.等人钟 = setInterval(function () {
      if (D.开 && D.状 === 'waiting' && !D.认了) 响('等人');
    }, Math.max(3, D.等人间隔) * 1000);
  }
}

function 存() {
  ctx.kv.set(键, { 开: D.开, 干活响: D.干活响, 干活间隔: D.干活间隔, 等人间隔: D.等人间隔, 音量: D.音量 }).catch(function () { });
}
// ═ 能力 ═
const 登 = function (path, fn, desc, schema) {
  return ctx.provide(path, fn, { desc: desc, schema: schema, frames: false });
};
登('doing.state', function () {
  return { 开: D.开, 状: D.状, 在办: D.在办, 干活响: D.干活响,
    干活间隔: D.干活间隔, 等人间隔: D.等人间隔, 音量: D.音量,
    音频: D.放 ? D.放.state : '还没建', 响过: D.响过 };
}, '干活提醒现在什么样: 开没开、正在干活还是在等你、间隔和音量、响过几声', {});
登('doing.toggle', function (a) {
  D.开 = (a && typeof a.on === 'boolean') ? a.on : !D.开;
  存();
  if (!D.开) { 停声(); D.状 = 'idle'; }
  else { D.状 = 'idle'; 响('干活'); }
  return { 开: D.开 };
}, '开或关干活提醒(关了就彻底不响, 重开界面也记着)', { on: 'boolean?' });
登('doing.config', function (a) {
  if (a) {
    if (typeof a.干活间隔 === 'number') D.干活间隔 = Math.max(1, Math.min(60, a.干活间隔));
    if (typeof a.等人间隔 === 'number') D.等人间隔 = Math.max(3, Math.min(120, a.等人间隔));
    if (typeof a.音量 === 'number') D.音量 = Math.max(0, Math.min(0.4, a.音量));
    if (typeof a.干活响 === 'boolean') D.干活响 = a.干活响;
    if (typeof a.on === 'boolean') D.开 = a.on;
    存();
    if (D.状 === 'doing' && D.开) { 停声(); D.状 = 'idle'; 设('doing'); }
  }
  return { 干活间隔: D.干活间隔, 等人间隔: D.等人间隔, 音量: D.音量, 开: D.开, 干活响: D.干活响 };
}, '改干活提醒的参数: 干活响(干活时要不要循环滴, 默认关)、干活间隔(1-60)、等人间隔(3-120)、音量(0-0.4)、on',
  { 干活响: 'boolean?', 干活间隔: 'number?', 等人间隔: 'number?', 音量: 'number?', on: 'boolean?' });
登('doing.test', function (a) {
  响((a && a.kind === '等人') ? '等人' : '干活');
  return { 放了: true, 音频: D.放 ? D.放.state : '还没建(先在页面上点一下)' };
}, '试响一下: kind 给「等人」响两声, 不给就响一声干活提示', { kind: 'string?' });
// ═ 装配 ═
// 用户一动就当「已读」: 等人的重复提醒停下, 同时把音频上下文激活(浏览器要求手势才能出声)
function 动了() {
  D.上次动 = Date.now();
  try { 音放(); } catch (e) { }
  // 停在等人: 记下「认了」, 不要只把状态打回 idle —— 下一轮轮询会重新变成 waiting
  // 又立刻响一遍, 结果你每敲一个字就响一次(就是这个毛病)
  if (D.状 === 'waiting') { 停声(); D.认了 = true; }
}
if (typeof document !== 'undefined' && document.body) {
  ctx.kv.get(键).then(function (c) {
    if (c && typeof c === 'object') {
      if (typeof c.开 === 'boolean') D.开 = c.开;
      if (typeof c.干活响 === 'boolean') D.干活响 = c.干活响;
      if (typeof c.干活间隔 === 'number') D.干活间隔 = c.干活间隔;
      if (typeof c.等人间隔 === 'number') D.等人间隔 = c.等人间隔;
      if (typeof c.音量 === 'number') D.音量 = c.音量;
    }
  }, function () { }).then(function () { 看(); });
  addEventListener('pointerdown', 动了, { passive: true });
  addEventListener('keydown', 动了);
  ctx.cleanup(function () {
    if (轮) { clearInterval(轮); 轮 = 0; }
    停声();
    removeEventListener('pointerdown', 动了);
    removeEventListener('keydown', 动了);
    try { if (D.放) D.放.close(); } catch (e) { }
    D.放 = null;
  });
}
return { 响: 响 };