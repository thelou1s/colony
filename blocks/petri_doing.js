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
// 三种状态, 三套声音(按主人的要求):
//   doing   在干活      → 滴循环
//   confirm 干完了等你  → 滴滴循环
//   done    你动过了    → 一声不响, 等下一轮
const D = {
  开: true, 干活响: true,
  干活间隔: 2.6, 确认间隔: 4, 音量: 0.07,
  放: null, 状: 'done', 在办: '', 认了: false,
  干活钟: 0, 确认钟: 0, 上次动: 0, 响过: 0,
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
// 种: '滴' 单声 / '滴滴' 两声
function 响(种) {
  if (!D.开) return;
  let 放;
  try { 放 = 音放(); } catch (e) { return; }
  if (放.state !== 'running') return;   // 还没拿到手势, 不出声也不报错
  const v = Math.max(0, Math.min(0.4, D.音量));
  if (种 === '滴滴') {
    一声(放, 784, 0, 0.12, v);
    一声(放, 1046, 0.2, 0.15, v * 0.95);
  } else {
    一声(放, 660, 0, 0.085, v * 0.8);
  }
  D.响过++;
}
function 停声() {
  clearInterval(D.干活钟); D.干活钟 = 0;
  clearInterval(D.确认钟); D.确认钟 = 0;
}

// ── 状态机: 轮询 agent.now -> doing / confirm / done
// confirm 只听 agent 的主动声明(求你), 不靠猜他最后一句有没有问号:
// 猜不准 —— agent 每轮结尾常写「要提交吗」这类话, 会一直误报。
// 只有 agent 真卡住、必须他出手时才调 agent.needInput, 那一刻才开始滴滴
let 轮 = 0;
function 看() {
  if (轮) return;
  轮 = setInterval(function () {
    ctx.call('agent.now', {}).then(function (n) {
      const 忙 = !!(n && (n.忙 || n.后台在跑 > 0));
      // 声明了要人出手就立刻切, 不等「不忙」—— 声明本身就是「我停了, 等你」
      const 卡住 = !!(n && n.求你);
      D.在办 = (n && n.在办) || '';
      // 卡住优先于忙: 声明了要人出手, 就是「我停在这里等他」, 该滴滴而不是继续滴
      设(卡住 ? 'confirm' : (忙 ? 'doing' : 'done'));
    }).catch(function () { });
  }, 900);
}
function 设(状) {
  if (状 === D.状) return;
  D.状 = 状;
  停声();
  if (状 === 'doing') {
    D.认了 = false;              // 新的一轮: 下次干完要重新提醒
    if (D.开 && D.干活响) {
      响('滴');                  // 立刻滴一声, 别等 2.6 秒
      D.干活钟 = setInterval(function () { 响('滴'); }, Math.max(1, D.干活间隔) * 1000);
    }
  } else if (状 === 'confirm') {
    if (D.开 && !D.认了) {       // 认了 = 你动过了, 就不再响
      响('滴滴');
      D.确认钟 = setInterval(function () {
        if (D.开 && D.状 === 'confirm' && !D.认了) 响('滴滴');
      }, Math.max(2, D.确认间隔) * 1000);
    }
  }
  // done: 什么都不响
}

function 存() {
  ctx.kv.set(键, { 开: D.开, 干活响: D.干活响, 干活间隔: D.干活间隔, 确认间隔: D.确认间隔, 音量: D.音量 })
    .catch(function () { });
}
// ═ 能力 ═
const 登 = function (path, fn, desc, schema) {
  return ctx.provide(path, fn, { desc: desc, schema: schema, frames: false });
};
登('doing.state', function () {
  return { 开: D.开, 状: D.状, 在办: D.在办, 干活响: D.干活响,
    干活间隔: D.干活间隔, 确认间隔: D.确认间隔, 音量: D.音量,
    音频: D.放 ? D.放.state : '还没建', 响过: D.响过 };
}, '干活提醒现在什么样: 开没开、现在是什么状态(doing 在干活/confirm 干完等你/done 静音)、间隔和音量、响过几声', {});
登('doing.toggle', function (a) {
  D.开 = (a && typeof a.on === 'boolean') ? a.on : !D.开;
  存();
  if (!D.开) { 停声(); D.状 = 'done'; }
  else { 响('滴'); }
  return { 开: D.开 };
}, '开或关干活提醒(关了就彻底不响, 重开界面也记着)', { on: 'boolean?' });
登('doing.config', function (a) {
  if (a) {
    if (typeof a.干活间隔 === 'number') D.干活间隔 = Math.max(1, Math.min(60, a.干活间隔));
    if (typeof a.确认间隔 === 'number') D.确认间隔 = Math.max(2, Math.min(120, a.确认间隔));
    if (typeof a.音量 === 'number') D.音量 = Math.max(0, Math.min(0.4, a.音量));
    if (typeof a.干活响 === 'boolean') D.干活响 = a.干活响;
    if (typeof a.on === 'boolean') D.开 = a.on;
    存();
    if (D.状 === 'doing' && D.开) { 停声(); D.状 = ''; 设('doing'); }
  }
  return { 干活间隔: D.干活间隔, 确认间隔: D.确认间隔, 音量: D.音量, 开: D.开, 干活响: D.干活响 };
}, '改干活提醒的参数: 干活响(干活时循环滴, 默认开)、干活间隔(1-60)、确认间隔(2-120)、音量(0-0.4)、on',
  { 干活响: 'boolean?', 干活间隔: 'number?', 确认间隔: 'number?', 音量: 'number?', on: 'boolean?' });
登('doing.test', function (a) {
  响((a && a.kind === '滴滴') ? '滴滴' : '滴');
  return { 放了: true, 音频: D.放 ? D.放.state : '还没建(先在页面上点一下)' };
}, '试响一下: kind 给「滴滴」响两声, 不给就响一声滴', { kind: 'string?' });
// ═ 装配 ═
// 用户一动就当「已读」: confirm 的重复提醒停下, 同时把音频上下文激活(浏览器要求手势才能出声)
function 动了() {
  D.上次动 = Date.now();
  try { 音放(); } catch (e) { }
  // 只是记「认了」, 不要把状态改成 done —— 下一轮轮询还会看到「等人」,
  // 一改状态就变成 done→confirm 来回跳, 每敲一个字就重响一遍(之前就栽在这)
  if (D.状 === 'confirm') { 停声(); D.认了 = true; }
}
if (typeof document !== 'undefined' && document.body) {
  ctx.kv.get(键).then(function (c) {
    if (c && typeof c === 'object') {
      if (typeof c.开 === 'boolean') D.开 = c.开;
      if (typeof c.干活响 === 'boolean') D.干活响 = c.干活响;
      if (typeof c.干活间隔 === 'number') D.干活间隔 = c.干活间隔;
      if (typeof c.确认间隔 === 'number') D.确认间隔 = c.确认间隔;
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