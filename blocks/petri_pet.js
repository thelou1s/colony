'use strict';
// ═ 自报 ═
// 一只卡通蓝藻, 一直悬浮在整个界面右上角; 眼睛跟着鼠标转, 点它会弹一下说句话, 能拖着换地方
// 数据 {"prefix": "settings:pet.", "label": "蓝藻宠物(开关与位置)", "kind": "config", "edit": "pet.toggle"}
// 现在 pet.state
// ═ 技能 ═
// 只写猜不到的事实, 只有注释、不跑
// 【关掉】用户嫌它挡事: pet.toggle {on:false} 记进 kv, 重开界面还在; 挪位置是它自己拖, 拖完也记 kv
// ↦ 借 stem 的 键值库
// ═ 宠物 ═
const 宠 = {
  开: true, 位: null, 根: null, 泡: null, 泡钟: 0, 拖: null, 移过: false, 长钟: 0, 按于: 0,
  双击于: 0, 单机钟: 0,
  话: ['我在光合作用…', '你好呀', '要不要摸摸我', '这界面真好看',
    '我是蓝藻，地球上最早会产氧的家伙', '点我干嘛，痒', '今天光线不错', '飘着最舒服了',
    '别关我呀', '我在这里泡了好几亿年了'],
  招呼: ['来啦，说吧', '我在，你说', '嗯？想聊点什么', '说吧，我听着呢', '来了来了，我听着'],
  样式: `#colony-pet{position:fixed;top:12px;right:18px;z-index:2147483000;pointer-events:none;
  -webkit-user-select:none;user-select:none;filter:drop-shadow(0 10px 22px rgba(24,200,160,.34))}
  #colony-pet svg{display:block;pointer-events:auto;cursor:grab;overflow:visible;
  animation:cbFloat 3.8s ease-in-out infinite}
  @keyframes cbFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-9px) rotate(2.5deg)}}
  #colony-pet .cbEyes{transform-box:fill-box;transform-origin:center;animation:cbBlink 5.4s infinite}
  @keyframes cbBlink{0%,93%,100%{transform:scaleY(1)}95.5%,97%{transform:scaleY(.08)}}
  #colony-pet .cbWig{transform-box:fill-box;transform-origin:100% 50%;animation:cbWiggle 2.6s ease-in-out infinite}
  @keyframes cbWiggle{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
  #colony-pet .cbPup{transition:transform .16s ease-out}
  #colony-pet.cbPop svg{animation:cbPop .55s cubic-bezier(.3,1.6,.5,1)}
  @keyframes cbPop{0%{transform:scale(1)}38%{transform:scale(1.2) translateY(-7px)}
    70%{transform:scale(.96) translateY(2px)}100%{transform:scale(1)}}
  #colony-pet-bub{position:fixed;z-index:2147483001;pointer-events:none;box-sizing:border-box;
  max-width:min(260px,calc(100vw - 16px));background:rgba(8,26,30,.96);color:#c6fbe8;
  border:1px solid rgba(46,230,160,.42);border-radius:13px;padding:7px 12px;
  font:12px/1.55 -apple-system,'PingFang SC',sans-serif;word-break:break-word;
  box-shadow:0 10px 26px rgba(0,0,0,.42);opacity:0;transition:opacity .18s,transform .18s;
  transform:scale(.94);transform-origin:var(--cbO,100% 50%)}
  #colony-pet-bub.on{opacity:1;transform:scale(1)}
  #colony-pet-bub .cbArrow{position:absolute;width:10px;height:10px;background:inherit;
  transform:rotate(45deg);border:solid rgba(46,230,160,.42);border-width:0}
  #colony-pet-bub .cbArrow.side-left{right:-5.5px;border-right-width:1px;border-top-width:1px}
  #colony-pet-bub .cbArrow.side-right{left:-5.5px;border-left-width:1px;border-bottom-width:1px}
  #colony-pet-bub .cbArrow.side-top{top:-5.5px;border-left-width:1px;border-top-width:1px}
  #colony-pet-bub .cbArrow.side-bottom{bottom:-5.5px;border-right-width:1px;border-bottom-width:1px}
  /* 嘴: 平时一道笑纹, 说话时一张一合 —— 「它在说」最显眼的那一下 */
  #colony-pet .cbOpen{transform-box:fill-box;transform-origin:center;transform:scaleY(.2);opacity:0;
  transition:opacity .18s}
  #colony-pet.cb-speak .cbOpen{opacity:.92;animation:cbOpen .34s ease-in-out infinite alternate}
  @keyframes cbOpen{from{transform:scaleY(.55)}to{transform:scaleY(2.6)}}
  #colony-pet.cb-speak .cbLip{opacity:0}
  /* 听: 三圈波纹从身体往外扩 */
  #colony-pet .cbRings circle{transform-box:fill-box;transform-origin:center;opacity:0}
  #colony-pet.cb-listen .cbRings circle{animation:cbRing 1.7s ease-out infinite}
  #colony-pet.cb-listen .cbRings circle:nth-of-type(2){animation-delay:.55s}
  #colony-pet.cb-listen .cbRings circle:nth-of-type(3){animation-delay:1.1s}
  @keyframes cbRing{0%{transform:scale(.72);opacity:.85}70%{opacity:.22}100%{transform:scale(1.55);opacity:0}}
  /* 说: 两边声波一鼓一鼓 */
  #colony-pet .cbWaves path{opacity:0}
  #colony-pet.cb-speak .cbWaves path{animation:cbWave .5s ease-in-out infinite alternate}
  #colony-pet.cb-speak .cbWaves path:nth-of-type(2){animation-delay:.1s}
  #colony-pet.cb-speak .cbWaves path:nth-of-type(3){animation-delay:.2s}
  #colony-pet.cb-speak .cbWaves path:nth-of-type(4){animation-delay:.3s}
  @keyframes cbWave{from{opacity:.18;transform:translateX(0)}to{opacity:.9;transform:translateX(-2.5px)}}
  /* 想(等你问完、它在想): 一圈冷光慢慢呼吸, 眼睛往上瞟 */
  #colony-pet.cb-think .cbRing2{animation:cbBreath 1.5s ease-in-out infinite;
  transform-box:fill-box;transform-origin:center}
  @keyframes cbBreath{0%,100%{opacity:.22;transform:scale(1)}50%{opacity:.72;transform:scale(1.07)}}
  #colony-pet.cb-listen{filter:drop-shadow(0 10px 30px rgba(46,230,160,.62))}
  #colony-pet.cb-speak{filter:drop-shadow(0 10px 30px rgba(125,255,196,.72))}
  #colony-pet.cb-think{filter:drop-shadow(0 10px 26px rgba(90,200,255,.5))}
  #colony-pet.cb-listen svg,#colony-pet.cb-speak svg{animation-duration:2.2s}
  /* 真收到你的声音: 波纹变实变亮, 一眼看出麦克风通不通 */
  #colony-pet.cb-heard .cbRings circle{stroke:#7dffc4;stroke-width:2.8;animation-duration:.9s}
  #colony-pet.cb-heard .cbOpen{opacity:1;animation:cbOpen .3s ease-in-out infinite alternate}
  #colony-pet-bub.you{color:#9fe6ff;border-color:rgba(80,190,255,.5)}`,
  身: `<svg viewBox="0 0 120 120" width="94" height="94" aria-hidden="true">
  <defs>
    <radialGradient id="cbG" cx="34%" cy="26%" r="80%">
      <stop offset="0" stop-color="#93ffd4"/><stop offset="40%" stop-color="#37ddb2"/>
      <stop offset="76%" stop-color="#12a99b"/><stop offset="100%" stop-color="#0a7a8e"/>
    </radialGradient>
    <radialGradient id="cbE" cx="50%" cy="40%" r="62%">
      <stop offset="0" stop-color="#ffffff"/><stop offset="100%" stop-color="#d4f1e9"/>
    </radialGradient>
  </defs>
  <g class="cbRings">
    <circle cx="60" cy="68" r="40" fill="none" stroke="#4dffc0" stroke-width="1.8"/>
    <circle cx="60" cy="68" r="40" fill="none" stroke="#4dffc0" stroke-width="1.4"/>
    <circle cx="60" cy="68" r="40" fill="none" stroke="#7dffc4" stroke-width="1.1"/>
  </g>
  <circle class="cbRing2" cx="60" cy="68" r="47" fill="none" stroke="#5ac8ff" stroke-width="1.6" opacity="0"/>
  <g class="cbWaves">
    <path d="M22 60 q-7 8 0 16" fill="none" stroke="#7dffc4" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M14 54 q-11 14 0 28" fill="none" stroke="#7dffc4" stroke-width="2" stroke-linecap="round"/>
    <path d="M98 60 q7 8 0 16" fill="none" stroke="#7dffc4" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M106 54 q11 14 0 28" fill="none" stroke="#7dffc4" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g class="cbWig">
    <path d="M29 70 q-14 -9 -7 -22 q5 -9 -3 -16" fill="none" stroke="#2fdcae" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>
    <path d="M27 84 q-16 5 -15 -11" fill="none" stroke="#2fdcae" stroke-width="2.6" stroke-linecap="round" opacity="0.55"/>
  </g>
  <circle cx="88" cy="41" r="13" fill="url(#cbG)"/>
  <circle cx="69" cy="34" r="9" fill="url(#cbG)"/>
  <circle cx="97" cy="59" r="8.5" fill="url(#cbG)"/>
  <ellipse cx="60" cy="68" rx="35" ry="30" fill="url(#cbG)"/>
  <ellipse cx="46" cy="53" rx="10" ry="6.5" fill="#bcffe6" opacity="0.34"/>
  <circle cx="77" cy="89" r="3.2" fill="#0d6f7d" opacity="0.5"/>
  <circle cx="87" cy="77" r="2.4" fill="#0d6f7d" opacity="0.42"/>
  <circle cx="40" cy="91" r="2.4" fill="#0d6f7d" opacity="0.42"/>
  <g class="cbEyes">
    <g class="cbPup"><ellipse cx="48" cy="64" rx="10" ry="11" fill="url(#cbE)"/>
      <circle cx="49" cy="66" r="5.2" fill="#06232b"/>
      <circle cx="47.3" cy="64" r="1.8" fill="#ffffff" opacity="0.92"/></g>
    <g class="cbPup"><ellipse cx="72" cy="64" rx="10" ry="11" fill="url(#cbE)"/>
      <circle cx="73" cy="66" r="5.2" fill="#06232b"/>
      <circle cx="71.3" cy="64" r="1.8" fill="#ffffff" opacity="0.92"/></g>
  </g>
  <path class="cbLip" d="M52 82 q8 7.5 16 0" fill="none" stroke="#06232b" stroke-width="3"
    stroke-linecap="round" opacity="0.82"/>
  <ellipse class="cbOpen" cx="60" cy="84" rx="6.8" ry="4.6" fill="#06232b"/>
  <ellipse cx="33" cy="77" rx="5" ry="3.4" fill="#ff9dc0" opacity="0.42"/>
  <ellipse cx="87" cy="77" rx="5" ry="3.4" fill="#ff9dc0" opacity="0.42"/>
</svg>`,
};
const 键 = 'settings:pet.on', 位键 = 'settings:pet.pos';

function 建() {
  if (宠.根) return 宠.根;
  // 先清掉页上同名旧节点: 块重载时旧实例的 DOM 可能还挂着, 不删就会双份,
  // 说() 写到新气泡而页面上显示的是旧的(看着像“不出声”)
  document.querySelectorAll('#colony-pet, #colony-pet-bub').forEach(x => x.remove());
  if (!document.getElementById('colony-pet-css')) {
    const st = document.createElement('style');
    st.id = 'colony-pet-css';
    st.textContent = 宠.样式;
    document.head.appendChild(st);
  }
  const d = document.createElement('div');
  d.id = 'colony-pet';
  d.innerHTML = 宠.身;
  if (宠.位) {
    // 存下来的坐标可能已经在屏幕外(换过窄屏、窗口变小过), 钳回来
    const x = Math.max(0, Math.min(Math.max(0, innerWidth - 100), 宠.位.x));
    const y = Math.max(0, Math.min(Math.max(0, innerHeight - 100), 宠.位.y));
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.right = 'auto';
    宠.位 = { x, y };
  }
  document.body.appendChild(d);
  const b = document.createElement('div');
  b.id = 'colony-pet-bub';
  b.innerHTML = '<span class="cbTxt"></span><i class="cbArrow side-left"></i>';
  document.body.appendChild(b);
  宠.根 = d; 宠.泡 = b;
  d.querySelector('svg').addEventListener('pointerdown', 按下);
  return d;
}
// 自适应定位: 先量气泡大小(字先写好), 再挑一边放: 左→右→下→上, 挑放得下且不遮住宠物的一边;
// 都放不下就拣剩地最大的, 最后钳进视窗。箭头跟着朝向, 并对准宠物中心
function 挪泡() {
  if (!宠.根 || !宠.泡) return;
  const b = 宠.泡, r = 宠.根.getBoundingClientRect(), M = 8, GAP = 11;
  b.style.left = '0px'; b.style.top = '0px'; b.style.right = 'auto';
  const w = b.offsetWidth, h = b.offsetHeight, 视W = innerWidth, 视H = innerHeight;
  // 四边还剩多少空地(都扣掉间距和边距)
  const 空 = {
    left: r.left - GAP - M, right: 视W - r.right - GAP - M,
    top: r.top - GAP - M, bottom: 视H - r.bottom - GAP - M,
  };
  const 需 = { left: w, right: w, top: h, bottom: h };
  const 序 = ['left', 'right', 'bottom', 'top'];
  const 位 = s => s === 'left' ? [r.left - GAP - w, r.top + r.height / 2 - h / 2]
    : s === 'right' ? [r.right + GAP, r.top + r.height / 2 - h / 2]
      : s === 'top' ? [r.left + r.width / 2 - w / 2, r.top - GAP - h]
        : [r.left + r.width / 2 - w / 2, r.bottom + GAP];
  const 钳 = (x, y) => [                                    // 钳进视窗, 气泡比屏幕还大时贴左上
    Math.max(M, Math.min(Math.max(M, 视W - w - M), x)),
    Math.max(M, Math.min(Math.max(M, 视H - h - M), y)),
  ];
  const 压住 = (x, y) => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top;

  let side = 序.find(s => 空[s] >= 需[s]) || 序.slice().sort((a, c) => 空[c] - 空[a])[0];
  let [x, y] = 钳(...位(side));
  // 钳完可能盖住宠物(窄屏 / 长句): 换个不压的边再试; 都不行就留在原处
  if (压住(x, y)) for (const s of 序) {
    if (s === side) continue;
    const [nx, ny] = 钳(...位(s));
    if (!压住(nx, ny)) { side = s; x = nx; y = ny; break; }
  }

  // 箭头朝向按「气泡实际落在宠物的哪一边」定, 不按最初挑的那边 ——
  // 钳制会把气泡挪走, 原来挑的那边可能早就不是它真正所在的位置了:
  // 小屏上气泡被挤到最左, 箭头却还指着右边, 看着就是"位置不对"
  const 实side = (() => {
    if (x + w <= r.left + 2) return 'left';        // 整个在宠物左边
    if (x >= r.right - 2) return 'right';
    if (y + h <= r.top + 2) return 'top';
    if (y >= r.bottom - 2) return 'bottom';
    const dx = (r.left + r.width / 2) - (x + w / 2), dy = (r.top + r.height / 2) - (y + h / 2);
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'top' : 'bottom');
  })();
  b.style.left = Math.round(x) + 'px';
  b.style.top = Math.round(y) + 'px';
  // 箭头: 贴着靠宠物那一侧, 沿边对准宠物中心, 碰边就钳在圆角内
  const ar = b.querySelector('.cbArrow');
  if (ar) {
    ar.className = 'cbArrow side-' + 实side;
    ar.style.left = ar.style.top = ar.style.right = ar.style.bottom = '';
    const 横 = (实side === 'left' || 实side === 'right');
    const 宠心 = 横 ? (r.top + r.height / 2 - y) : (r.left + r.width / 2 - x);
    const 边 = 横 ? h : w;
    const off = Math.max(15, Math.min(边 - 15, 宠心)) - 5;
    if (实side === 'left') ar.style.right = '-5.5px';
    else if (实side === 'right') ar.style.left = '-5.5px';
    else if (实side === 'top') ar.style.top = '-5.5px';
    else ar.style.bottom = '-5.5px';
    if (横) ar.style.top = Math.round(off) + 'px';
    else ar.style.left = Math.round(off) + 'px';
  }
  b.style.setProperty('--cbO', 实side === 'left' ? '100% 50%' : 实side === 'right' ? '0% 50%'
    : 实side === 'top' ? '50% 100%' : '50% 0%');
}
// 保: 一直挂着不自动收(聊天时用), 换下一条才盖掉
function 说(t, 保) {
  if (!宠.开) return '';
  建();
  const 字 = 宠.泡.querySelector('.cbTxt');
  (字 || 宠.泡).textContent = t;
  宠.泡.classList.remove('you');
  挪泡();                             // 先有字才有尺寸, 量出来的宽高才是这句的
  宠.泡.classList.add('on');
  if (!保) {
    宠.根.classList.add('cbPop');
    setTimeout(() => 宠.根 && 宠.根.classList.remove('cbPop'), 580);
  }
  clearTimeout(宠.泡钟);
  if (!保) 宠.泡钟 = setTimeout(() => 宠.泡 && 宠.泡.classList.remove('on'), 3200);
  return t;
}
// 它听清你说的那句: 蓝色气泡, 看一眼就知道自己说了什么
function 你听(t) {
  if (!宠.开 || !t) return;
  说(t, true);
  宠.泡.classList.add('you');
}
// 状态: idle | listen(在听你说) | think(等它想) | speak(它在说) —— 样式全靠挂在这几个 class 上
function 定状(s) {
  聊.状 = s;
  const d = 宠.根;
  if (!d) return;
  d.classList.toggle('cb-listen', s === 'listen');
  d.classList.toggle('cb-think', s === 'think');
  d.classList.toggle('cb-speak', s === 'speak');
  if (聊.开声中) return;   // 开场那句还没念完, 气泡不要盖掉它
  if (s === 'listen') 说('我在听…', true);
  else if (s === 'think') 说('嗯…', true);
}
function 藏(on) {
  宠.开 = !!on;
  if (!on) {
    关聊();
    if (宠.根) { 宠.根.remove(); 宠.根 = null; }
    if (宠.泡) { 宠.泡.remove(); 宠.泡 = null; }
    return;
  }
  建();
}

// 拖着换位置: 按下不动是点(弹一下说话), 拖了就是挪地方
function 按下(ev) {
  if (ev.button != null && ev.button !== 0) return;
  热放();   // 就在这一瞬(还在手势里)把音频跑起来, 不然 0.55 秒后开麦会被浏览器拒
  热麦();   // 麦克风也提前要, 已授权的话之后就不用再等
  const r = 宠.根.getBoundingClientRect();
  宠.拖 = { x: ev.clientX, y: ev.clientY, l: r.left, t: r.top };
  宠.移过 = false;
  宠.按于 = Date.now();
  clearTimeout(宠.长钟);
  宠.长钟 = setTimeout(() => {         // 按住不动 0.55 秒 = 长按, 开聊/挂断
    if (宠.移过) return;
    宠.长钟 = 0;
    try { navigator.vibrate && navigator.vibrate(18); } catch (e) { }
    开聊();
  }, 550);
  try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) { }
  addEventListener('pointermove', 拖中);
  addEventListener('pointerup', 拖完);
  ev.preventDefault();
}
function 拖中(ev) {
  if (!宠.拖 || !宠.根) return;
  const dx = ev.clientX - 宠.拖.x, dy = ev.clientY - 宠.拖.y;
  if (!宠.移过 && Math.hypot(dx, dy) < 5) return;
  宠.移过 = true;
  clearTimeout(宠.长钟);      // 动了就不算长按
  宠.长钟 = 0;
  const x = Math.max(0, Math.min(innerWidth - 40, 宠.拖.l + dx));
  const y = Math.max(0, Math.min(innerHeight - 40, 宠.拖.t + dy));
  宠.根.style.left = x + 'px';
  宠.根.style.top = y + 'px';
  宠.根.style.right = 'auto';
  if (宠.泡) 宠.泡.classList.remove('on');
  挪泡();
}
function 拖完() {
  removeEventListener('pointermove', 拖中);
  removeEventListener('pointerup', 拖完);
  if (!宠.拖) return;
  const 拖了 = 宠.移过, 长按了 = !宠.长钟 && !拖了 && Date.now() - 宠.按于 >= 550;
  clearTimeout(宠.长钟);
  宠.长钟 = 0;
  宠.拖 = null;
  if (拖了 && 宠.根) {
    const r = 宠.根.getBoundingClientRect();
    宠.位 = { x: Math.round(r.left), y: Math.round(r.top) };
    ctx.kv.set(位键, 宠.位).catch(() => { });
  } else if (长按了) {
    // 长按那一刻已经开了聊, 抬手不做事
  } else if (!拖了) {
    // 双击 = 开聊/挂断, 和长按一模一样; 单击得等 380 毫秒确认没有第二下再说话,
    // 不然后两下都想开聊, 而第一下已经先冒了句闲话
    if (聊.会 || 聊.外) { 关聊(); return; }
    const 今回 = Date.now(), 距上次 = 今回 - 宠.双击于;
    clearTimeout(宠.单机钟);
    if (距上次 < 380) {
      宠.双击于 = 0;              // 第二下用掉了, 第三下重新算
      开聊();
      return;
    }
    宠.双击于 = 今回;
    宠.单机钟 = setTimeout(() => {
      宠.双击于 = 0;
      说(宠.话[Math.floor(Math.random() * 宠.话.length)]);
    }, 380);
  }
}

// 眼睛跟着鼠标转
let 眼钟 = 0;
function 看(ev) {
  if (!宠.根 || !宠.开) return;
  const now = Date.now();
  if (now - 眼钟 < 45) return;
  眼钟 = now;
  const r = 宠.根.getBoundingClientRect();
  const cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.52;
  const a = Math.atan2(ev.clientY - cy, ev.clientX - cx);
  // 听的时候瞳孔放大一点、想的时候往上瞟
  const 听 = 聊.状 === 'listen', 想 = 聊.状 === 'think';
  const dx = Math.cos(a) * (听 ? 4.4 : 3.2), dy = Math.sin(a) * (听 ? 3.6 : 2.8) + (想 ? -1.8 : 0);
  宠.根.querySelectorAll('.cbPup').forEach(g => g.setAttribute('transform',
    'translate(' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ')'));
}
// ── 对话(双工语音) ──
// 真双工: 麦克风的声直接流上去, 它边想边回传声音; 你一开口就把它停了、取消它的回答。
// 断句在本地: 一片声音的均方根过了 0.012 算开口, 静 0.8 秒或说满 25 秒就提交
const 聊 = {
  会: null, 放: null, 量: null, 样: null, 近: [0, 0, 0, 0], 在放: new Set(),
  收: [], 前: [], 说着: false, 停: 0, 长: 0, 尾: 0, 它: '', 新: true, 状: 'idle', 错: '', 门: 0.012, 响: 0,
  流: null, 麦错: '', 节次: 0, 外: false, 声: null, 开声中: false, 声钟: 0,
};
function 短句(s) { s = String(s || ''); return s.length > 46 ? s.slice(0, 46) + '…' : s; }
// 走 agent 的语音: 它自己开麦、自己断句、自己调 agent_do, 办完自己念。
// 宠物这边的活只是「看着它的状态切动效」: 轮询 agent.voiceState,
// 它说就嘴张合、它听就冒波纹, 并把它说的话同步到气泡里
// 播它的开场那句话: 气泡里出字, 同时也真念出来(TTS)。
// 双击/长按本身就是手势, 这一瞬建好的音频上下文能出声, 念的时候嘴会张合
async function 播话(t) {
  说(t, true);
  聊.开声中 = true;
  clearTimeout(聊.声钟);
  聊.声钟 = setTimeout(() => { 聊.开声中 = false; }, 6000);   // 兜底: 念不出来也别把状态永远卡住
  try {
    const r = await ctx.call('ai.speak', { text: t });
    if (!r || !r.data) return;
    const 放 = 热放();
    const bin = Uint8Array.from(atob(r.data), c => c.charCodeAt(0));
    const buf = await 放.decodeAudioData(bin.buffer.slice(0));
    const 源 = 放.createBufferSource();
    源.buffer = buf;
    源.connect(放.destination);
    if (聊.声) { try { 聊.声.stop(); } catch (e) { } }
    聊.声 = 源;
    定状('speak');
    源.onended = () => {
      if (聊.声 !== 源) return;
      聊.声 = null;
      聊.开声中 = false;
      clearTimeout(聊.声钟);
      if (聊.状 === 'speak' && !聊.会 && !聊.外) 定状('idle');
      else if (聊.会 || 聊.外) 定状('listen');
    };
    源.start();
  } catch (e) { /* 念不出来就只留着气泡, 不影响接下来说话 */ }
}
function 用agent() {
  聊.外 = true;
  定状('think');
  let 上次它 = '';
  const 钟 = setInterval(async () => {
    if (!聊.外) return;
    let s;
    try { s = await ctx.call('agent.voiceState', {}); } catch (e) { 关聊('agent 那边断了'); return; }
    if (!s || !s.通着) { 关聊('聊到这儿，长按我再聊'); return; }
    定状(s.在说 ? 'speak' : 'listen');
    const 它 = String(s.它 || '').trim();
    if (它 && 它 !== 上次它) { 上次它 = 它; 说(它, true); }
  }, 400);
  聊.收.push(() => clearInterval(钟));
}
// 麦克风提前要: 授权弹窗和握手都在按住那一瞬发起, 0.55 秒后直接拿来用。
// 拒绝/没有设备就记下来, 开聊时直接报给人看, 不让人干等
function 热麦() {
  if (聊.流 && 聊.流.active) return Promise.resolve(聊.流);
  if (聊.麦错) return Promise.reject(new Error(聊.麦错));
  return navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
    聊.流 = s;
    聊.收.push(() => s.getTracks().forEach(x => x.stop()));
    return s;
  }, e => {
    聊.麦错 = e && e.name === 'NotAllowedError' ? '麦克风没授权: 在地址栏边上的权限里允许一下'
      : e && e.name === 'NotFoundError' ? '没找到麦克风设备'
        : '麦克风打不开(' + (e && e.name || e) + ')';
    throw new Error(聊.麦错);
  });
}
// 音频上下文预热: 浏览器要求「用户动过」才能开麦, 而长按 0.55 秒后才开聊,
// 那时已不在手势栈里, resume 会被拒。所以按住那一瞬(真实手势里)就建好并跑起来。
// 已有但不是 running 的旧 context 直接丢掉重建: suspended 的那个永远开不了麦
function 热放() {
  if (聊.放 && 聊.放.state === 'running') return 聊.放;
  if (聊.放) { try { 聊.放.close().catch(() => { }); } catch (e) { } 聊.放 = null; }
  聊.放 = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
  if (聊.放.state === 'suspended') 聊.放.resume().catch(() => { });
  return 聊.放;
}
function 关聊(为什么) {
  // 走 agent 的那条路: 挂断得让 agent 去做, 它才清得干净
  if (聊.外) {
    聊.外 = false;
    聊.收.forEach(f => { try { f(); } catch (e) { } });
    聊.收 = [];
    ctx.call('agent.voice', { on: false }).catch(() => { });
    定状('idle');
    宠.根 && 宠.根.classList.remove('cb-listen', 'cb-speak', 'cb-think');
    if (为什么) { 聊.错 = 为什么; 说(为什么, false); }
    return true;
  }
  const 在聊 = !!(聊.会 || 聊.收.length);
  if (聊.声) { try { 聊.声.stop(); } catch (e) { } 聊.声 = null; }
  聊.收.forEach(f => { try { f(); } catch (e) { } });
  聊.收 = [];
  try { 聊.会 && 聊.会.关(); } catch (e) { }
  聊.会 = null;
  聊.在放.clear();
  聊.尾 = 0; 聊.说着 = false; 聊.它 = ''; 聊.新 = true;
  定状('idle');
  宠.根 && 宠.根.classList.remove('cb-listen', 'cb-speak', 'cb-think');
  // 有原因就必须说出来: 之前只在「原本连上了」时才提示, 接通阶段就失败的话气泡永远停在
  // 「接通中…」, 看着就像长按没反应
  if (为什么) { 聊.错 = 为什么; 说(为什么, false); }
  else if (在聊) 说('聊到这儿，长按我再聊', false);
  if (宠.根) 宠.根.classList.remove('cb-heard');
  return 在聊;
}
async function 开聊() {
  if (聊.会 || 聊.外) { 关聊(); return false; }
  建();
  聊.错 = ''; 聊.响 = 0;
  // 开头先把宠物自己的一句话念出来: 双击/长按后立刻有回应, 不用干等接通
  const 开声 = 宠.招呼[Math.floor(Math.random() * 宠.招呼.length)];
  播话(开声);
  // 先走 agent 自己的语音(带 agent_do 工具、能办事、办完会念), 宠物只是它的脸。
  // 只有 agent 块不在场时才退回自己那套纯聊天。
  try {
    const r = await ctx.call('agent.voice', { on: true });
    if (r && r.通着) { 用agent(); return true; }
  } catch (e) { /* agent 块不在, 退回自己的双工 */ }
  定状('think');
  try {
    const 放 = 聊.放 = 热放();
    await new Promise(r => setTimeout(r, 120));   // 给它一瞬跑起来
    if (放.state !== 'running') {                 // resume() 没手势会一直 pending, 不能直挂着等
      await Promise.race([放.resume().catch(() => { }), new Promise(r => setTimeout(r, 400))]);
    }
    if (放.state !== 'running') {
      关聊('麦克风起不来(' + 放.state + '): 先点一下界面, 再按住我不放');
      return false;
    }
    const 量 = 聊.量 = 放.createAnalyser();
    聊.样 = new Float32Array(量.fftSize = 2048);
    量.connect(放.destination);
    聊.收.push(() => { try { 量.disconnect(); } catch (e) { } });
    const 流 = 聊.流 && 聊.流.active ? 聊.流 : await 热麦();
    聊.收.push(() => 流.getTracks().forEach(x => x.stop()));
    const 会 = 聊.会 = await ctx.call('ai.realtime', {
      instructions: '你是一只叫「蓝藻」的小宠物, 住在用户屏幕的右上角, 圆圆的绿色单细胞。用中文聊天, '
        + '说话短、口语、有生气, 一两句就够; 不要 Markdown、不要列表、不要念表情符号。'
        + '你自称「我」, 偶尔提一句自己在光合作用。不知道的就说不知道。',
    });
    聊.收.push(() => 会.关());
    版听(流, 放, 会);
    会.on('audio', d => {
      if (!d) return;
      const u = Uint8Array.from(atob(d), c => c.charCodeAt(0));
      const p = new Int16Array(u.buffer, 0, u.length >> 1);
      if (!p.length) return;
      if (聊.状 !== 'speak') 定状('speak');      // 出声就是它在说, 嘴开始张合
      const buf = 放.createBuffer(1, p.length, 24000), x = 放.createBufferSource();
      buf.getChannelData(0).set(Float32Array.from(p, v => v / 32768));
      x.buffer = buf; x.connect(量);
      x.start(聊.尾 = Math.max(聊.尾, 放.currentTime));
      聊.尾 += buf.duration;
      聊.在放.add(x);
      x.onended = () => { 聊.在放.delete(x); if (!聊.在放.size && 聊.状 === 'speak') 定状('listen'); };
    });
    会.on('heard', t => { 你听(t); });                   // 它听清你说的话: 蓝色气泡
    会.on('text', t => { 聊.它 = (聊.新 ? '' : 聊.它) + t; 聊.新 = false; });
    会.on('turnDone', () => {
      if (聊.它.trim()) 说(聊.它.trim(), true);
      聊.它 = ''; 聊.新 = true;
      定状('listen');
    });
    会.on('error', e => { 聊.错 = e.message; });
    会.on('close', () => { if (聊.会) 关聊('连接断了'); });
    // 自检: 采集回调一次都没跑 → 麦克风数据压根没进来, 直接说出来, 别让人干等
    聊.节次 = 0;
    setTimeout(() => {
      if (聊.会 && 聊.节次 === 0)
        说('麦克风没数据进来(采集没启动)，把页面点一下再长按我', false);
    }, 2500);
    定状('listen');
  } catch (e) {
    关聊('没聊成: ' + 短句(e && e.message));
  }
  return !!聊.会;
}
// 麦克风: 你一开口就停它的声、取消它的回答、清掉攒着的(静音、喇叭回声), 再补上开口前攒的两片;
// 静 0.8 秒或说满 25 秒就提交。它在放声时门槛抬到最近的响度的一半, 免得喇叭漏音被当成你开口
function 版听(流, 放, 会) {
  const 节 = 放.createScriptProcessor(4096, 1, 1);
  放.createMediaStreamSource(流).connect(节);
  // 不接 destination 有些浏览器不跑这个节点; 接一个 0 增益的壳, 免得麦克风原声被放出来
  const 静 = 放.createGain();
  静.gain.value = 0;
  节.connect(静);
  静.connect(放.destination);
  聊.收.push(() => { try { 节.disconnect(); 静.disconnect(); } catch (e) { } });
  节.onaudioprocess = e => {
    if (!聊.会) return;
    聊.节次++;
    const f = e.inputBuffer.getChannelData(0);
    // 响度直接从麦克风这一片数据算。不要读分析器: 分析器只接了输出端没接输入端,
    // 读出来永远是 0, 于是永远判定为「你没开口」——说啥它都不理就是这么来的
    let en = 0;
    for (let i = 0; i < f.length; i++) en += f[i] * f[i];
    const 均 = Math.sqrt(en / f.length);
    聊.近.shift();
    聊.近.push(均);
    聊.响 = Math.max(聊.响, 均);   // 留着让人看麦克风到底有多响
    const 响 = 均 > Math.max(聊.门, Math.max.apply(null, 聊.近) / 2);
    const 片 = b64(pcm(f)), 秒 = f.length / 24000;
    if (响 && !聊.说着) {
      聊.说着 = true;
      聊.停 = 聊.长 = 0;
      聊.在放.forEach(x => { try { x.stop(); } catch (e) { } });   // 抢话: 它立住口
      聊.在放.clear();
      聊.尾 = 0;
      会.打断(); 会.清音频();
      聊.前.forEach(x => 会.发音频(x));
      if (聊.状 !== 'listen') 定状('listen');
    }
    // 真听到声音时给个看得见的反应(波纹变实、嘴张开), 自己就能看出麦克风通不通
    if (宠.根) 宠.根.classList.toggle('cb-heard', 响);
    聊.前 = 聊.前.slice(-2).concat(片);
    会.发音频(片);
    if (!聊.说着) return;
    聊.停 = 响 ? 0 : 聊.停 + 秒;
    聊.长 += 秒;
    if (聊.停 < 0.8 && 聊.长 < 25) return;
    聊.说着 = false;
    聊.它 = ''; 聊.新 = true;
    定状('think');
    会.提交();
  };
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
const pcm = f => new Uint8Array(Int16Array.from(f, x => Math.max(-1, Math.min(1, x)) * 32767).buffer);
// ═ 能力 ═
const 登 = (path, fn, desc, schema) => ctx.provide(path, fn, { desc, schema, frames: false });
登('pet.state', () => ({ on: 宠.开, 在页面上: !!(宠.根 && 宠.根.isConnected), 位置: 宠.位 || '右上角默认',
  在聊: !!聊.会, 状: 聊.状, 麦克风最大响度: +聊.响.toFixed(3), 门槛: 聊.门,
  音频状态: 聊.放 ? 聊.放.state : '还没建', 上次错: 聊.错 || null }),
  '宠物现在什么状态: 开着没有、在不在页面上、拖到哪了、是不是在语音对话、现在在听还是在说、麦克风有多响', {});
登('pet.toggle', a => {
  藏(a && a.on === false ? false : !(a && a.on === true ? false : !宠.开));
  return { on: 宠.开 };
}, '开或关这只蓝藻: {on:false} 收起来, {on:true} 放出来, 不给就是切换; 记在 kv, 重开界面还在',
  { on: 'boolean?' });
登('pet.home', a => {   // 回右上角: 位置拖丢了、或者窄屏把坐标钳歪了, 一句话叫回来
  宠.位 = null;
  ctx.kv.del(位键).catch(() => { });
  if (宠.根) { 宠.根.style.left = ''; 宠.根.style.top = ''; 宠.根.style.right = ''; }
  if (a && typeof a.x === 'number' && typeof a.y === 'number') {
    宠.位 = { x: a.x, y: a.y };
    ctx.kv.set(位键, 宠.位).catch(() => { });
    if (宠.根) { 宠.根.style.left = a.x + 'px'; 宠.根.style.top = a.y + 'px'; 宠.根.style.right = 'auto'; }
  }
  if (宠.泡) 挪泡();
  return { 位置: 宠.位 || '右上角默认' };
}, '把宠物挪回右上角(或挪到指定坐标): 不给参数就回默认位', { x: 'number?', y: 'number?' });
登('pet.say', a => 说(String((a && a.text) || '')),
  '让蓝藻说一句话(气泡弹在它旁边, 3 秒后自己消失)', { text: 'string' });
登('pet.talk', a => {
  if (a && a.stop) return { 在聊: 关聊() && false };
  if (聊.会 || 聊.外) return { 在聊: true, 说明: '已经在聊了, 再调一次就是挂断' };
  开聊();
  return { 在聊: true, 说明: '正在接通, 用 pet.state 看 状' };
}, '让它开语音对话(长按它就是这条)或挂断: {stop:true} 挂断; '
  + '有 agent 块时走 agent 自己的语音(能办事), 没 agent 才退回纯聊天',
  { stop: 'boolean?' });
// ═ 装配 ═
// 开机接上位置和开关; 鼠标动就跟着看; 页面尺寸变了把气泡重新贴一下
if (typeof document !== 'undefined' && document.body) {
  ctx.kv.get(位键).then(v => { if (v && typeof v.x === 'number') 宠.位 = v; }, () => { }).then(() =>
    ctx.kv.get(键).then(v => {
      if (v === false) 藏(false); else 建();
    }, () => { 建(); }));
  addEventListener('pointermove', 看, { passive: true });
  addEventListener('resize', () => { if (宠.泡 && 宠.泡.classList.contains('on')) 挪泡(); });
  ctx.cleanup(() => {
    藏(false);
    removeEventListener('pointermove', 看);
    const s = document.getElementById('colony-pet-css');
    if (s) s.remove();
  });
}
return { 说 };