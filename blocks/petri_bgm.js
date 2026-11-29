'use strict';
// ═ 自报 ═
// 循环播一段背景音乐, 音量可调; 关掉就彻底停, 状态记在 kv 里, 重开界面还接着放
// 数据 {"prefix": "settings:bgm.", "label": "背景音乐(开关、音量)", "kind": "config", "edit": "bgm.state"}
// 现在 bgm.state
// ═ 技能 ═
// 只写猜不到的事实, 只有注释、不跑
// 【换曲子】1) 音频文件放 media/bgm.m4a, 调 bgm.play {重新:true}; 2) 或者 bgm.play {路径:'http...'}
//   曲子第一次会从文件取出来存进 kv(settings:bgm.data), 之后不依赖文件, 所以页面搬到别处也还能放
//   别把 mp3 写成 base64 塞进代码 —— 十几万字符会让每次改块都卡住
// 【浏览器的自动播放限制】audio 必须由用户手势起播, 所以: 开关开着但还没人点过页面时先等着,
//   第一次 pointerdown/keydown 再 play()。之后一直循环, 不打断
// 【为什么用 loop 属性】15 秒的曲子接缝听不出来; 自己算 timeupdate 反而容易断一下
// ↦ 借 stem 的 键值库
// ═ 播放 ═
const B = {
  路径: 'media/bgm.m4a',
  开: false, 音量: 0.35,
  放: null, 起过: false, 卡在: '', 网址: '',
  键: 'settings:bgm', 料键: 'settings:bgm.data',
};
// 曲子进了库就用库里的, 不走网络; 第一次从 B.路径 取一份存下
async function 取料(重新) {
  if (!重新) {
    const 存过 = await ctx.kv.get(B.料键).catch(function () { return null; });
    if (存过 && 存过.byteLength) return 存过;
  }
  const r = await fetch(B.路径);
  if (!r.ok) throw new Error('取不到 ' + B.路径 + ' (' + r.status + ')');
  const buf = await r.arrayBuffer();
  if (!buf.byteLength) throw new Error(B.路径 + ' 是空的');
  await ctx.kv.set(B.料键, buf).catch(function () { });
  return buf;
}
async function 建(重新) {
  if (B.放 && !重新) return B.放;
  if (B.放) { try { B.放.pause(); } catch (e) { } if (B.网址) URL.revokeObjectURL(B.网址); B.放 = null; }
  const buf = await 取料(重新);
  B.网址 = URL.createObjectURL(new Blob([buf], { type: 'audio/mp4' }));
  const a = new Audio();
  a.setAttribute('playsinline', '');
  a.style.display = 'none';
  try { document.body.appendChild(a); } catch (e) { }   // 挂上去更稳, 藏起来看不见
  a.src = B.网址;
  a.loop = true;
  a.preload = 'auto';
  a.volume = B.音量;
  a.addEventListener('error', function () { B.卡在 = '这首放不出来(格式或数据坏了)'; });
  B.放 = a;
  B.卡在 = '';
  return a;
}
async function 起(重新) {
  if (!B.开) return;
  try { await 建(重新); } catch (e) { B.卡在 = e.message; return; }
  try {
    await B.放.play();
    B.卡在 = ''; B.起过 = true;
  } catch (e) {
    B.卡在 = e && e.name === 'NotAllowedError' ? '等你点一下页面才出声(浏览器不让自动播)'
      : (e && e.message) || '放不出来';
  }
}
function 停() { if (B.放) { try { B.放.pause(); } catch (e) { } } }
function 用() {
  if (B.放) B.放.volume = Math.max(0, Math.min(1, B.音量));
  if (B.开) 起(); else 停();
}
function 存() { ctx.kv.set(B.键, { 开: B.开, 音量: B.音量 }).catch(function () { }); }
// ═ 能力 ═
const 登 = (p, fn, desc, schema) => ctx.provide(p, fn, { desc: desc, schema: schema, frames: false });
登('bgm.state', function () {
  return { 开: B.开, 音量: B.音量, 在放: !!(B.放 && !B.放.paused),
    进度: B.放 ? +B.放.currentTime.toFixed(1) : 0,
    长度: B.放 && isFinite(B.放.duration) ? +B.放.duration.toFixed(1) : 0,
    路径: B.路径, 卡在: B.卡在 || null };
}, '背景音乐现在什么样: 开没开、在不在放、放到哪了、音量、载不出来时的原因', {});
登('bgm.toggle', async function (a) {
  B.开 = (a && typeof a.on === 'boolean') ? a.on : !B.开;
  存(); 用();
  await new Promise(function (k) { setTimeout(k, 120); });
  return { 开: B.开, 在放: !!(B.放 && !B.放.paused), 卡在: B.卡在 || null };
}, '开或关背景音乐(关了就停, 重开界面也记着)', { on: 'boolean?' });
登('bgm.volume', function (a) {
  if (a && typeof a.音量 === 'number') { B.音量 = Math.max(0, Math.min(1, a.音量)); 存(); 用(); }
  return { 音量: B.音量 };
}, '调背景音乐音量(0-1)', { 音量: 'number?' });
登('bgm.play', async function (a) {
  const 重新 = !!(a && a.重新);
  if (a && typeof a.路径 === 'string' && a.路径) B.路径 = a.路径;
  B.开 = true; 存();
  await 起(重新 || !!(a && a.路径));
  await new Promise(function (k) { setTimeout(k, 150); });
  return { 路径: B.路径, 开: B.开, 在放: !!(B.放 && !B.放.paused), 卡在: B.卡在 || null };
}, '换一首曲子并开始放: {路径} 换音频(不给就用现在的), {重新:true} 丢掉库里的重新从文件取',
  { 路径: 'string?', 重新: 'boolean?' });
// ═ 装配 ═
if (typeof document !== 'undefined' && document.body) {
  ctx.kv.get(B.键).then(function (c) {
    if (c && typeof c === 'object') {
      if (typeof c.开 === 'boolean') B.开 = c.开;
      if (typeof c.音量 === 'number') B.音量 = c.音量;
    }
  }, function () { }).then(function () {
    if (B.开) 起().catch(function (e) { B.卡在 = e.message; });
  });
  const 解锁 = function () {
    if (B.开 && (!B.放 || B.放.paused)) 起().catch(function () { });
  };
  addEventListener('pointerdown', 解锁, { passive: true });
  addEventListener('keydown', 解锁);
  ctx.cleanup(function () {
    removeEventListener('pointerdown', 解锁);
    removeEventListener('keydown', 解锁);
    if (B.放) { try { B.放.pause(); } catch (e) { } try { B.放.remove(); } catch (e) { } B.放 = null; }
    if (B.网址) { try { URL.revokeObjectURL(B.网址); } catch (e) { } B.网址 = ''; }
  });
}
return { state: () => B };