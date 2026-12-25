const badge = document.querySelector('.badge');
const swing = document.querySelector('.swing');
const stage = document.querySelector('.badge-stage');
const strap = document.querySelector('.badge-strap');
const strapGrip = document.querySelector('.strap-grip');
const status = document.querySelector('.badge-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const brush = strap.getContext('2d');

let pointer;
let frame = 0;
let lastTime = 0;
let onScreen = false;
let width = 0;
let height = 0;
let anchor = 0;
let length = 0;
const pose = { x: 0, y: 0, vx: 0, vy: 0 };

function ribbon(x, y, time) {
  const endX = anchor + x;
  const endY = Math.max(20, length + y + 4);
  // Keep a touch target around the curved strap without blocking the rest of the page.
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const s = 1 - t;
    const px = s ** 3 * anchor + 3 * s ** 2 * t * (anchor + x * .06)
      + 3 * s * t ** 2 * (endX - x * .12) + t ** 3 * endX;
    const py = -6 * s ** 3 + 3 * s ** 2 * t * endY * .48
      + 3 * s * t ** 2 * endY * .65 + t ** 3 * endY;
    points.push({ x: px, y: py });
  }
  const left = points.map(p => (p.x - 22) + 'px ' + p.y + 'px');
  const right = points.reverse().map(p => (p.x + 22) + 'px ' + p.y + 'px');
  strapGrip.style.setProperty('--strap-hit-area', 'polygon(' + [...left, ...right].join(',') + ')');
  if (!brush) return;
  const fold = Math.min(.8, Math.abs(x) / 160);
  brush.clearRect(0, 0, width, height);
  const gradient = brush.createLinearGradient(0, 0, 0, endY);
  gradient.addColorStop(0, '#223b62');
  gradient.addColorStop(.52, '#3c69aa');
  gradient.addColorStop(1, '#25487a');

  brush.lineWidth = 23 - 5 * fold;
  brush.strokeStyle = gradient;
  function strokeRibbon(offset) {
    brush.beginPath();
    brush.moveTo(anchor + offset, -6);
    brush.bezierCurveTo(anchor + x * .06 + offset, endY * .48, endX - x * .12 + offset, endY * .65, endX + offset, endY);
    brush.stroke();
  }
  strokeRibbon(0);

  for (const edge of [-1, 1]) {
    const side = edge * (10 - 2 * fold);
    brush.save();
    brush.lineWidth = 1;
    brush.strokeStyle = '#afcaff88';
    brush.setLineDash([2, 3]);
    strokeRibbon(side);
    brush.restore();
  }

  brush.save();
  brush.translate(anchor + x * .42, endY * .52);
  brush.rotate(Math.PI / 2 - Math.atan2(x, endY) * .65 + Math.sin(time) * fold * .08);
  brush.fillStyle = '#eaf3ff';
  brush.font = '700 9px system-ui';
  brush.textAlign = 'center';
  brush.textBaseline = 'middle';
  brush.fillText('TAL  /  TAL', 0, 0);
  brush.restore();
}

function render(now) {
  const idle = !pointer && Math.hypot(pose.x, pose.y, pose.vx / 8, pose.vy / 8) < 1;
  const time = now / 1000;
  const drift = idle && !reducedMotion.matches ? 8 * Math.sin(time * 1.9) : 0;
  const x = pose.x + drift;
  const tiltLimit = width < 450 ? 10 : 28;
  const tilt = Math.max(-tiltLimit, Math.min(tiltLimit, -x * .12 + pose.vx * .017));
  const twist = Math.max(-19, Math.min(19, x * .105 + pose.vx * .022));
  swing.style.setProperty('--x', x + 'px');
  swing.style.setProperty('--y', pose.y + 'px');
  swing.style.setProperty('--angle', tilt + 'deg');
  swing.style.setProperty('--twist', twist + 'deg');
  swing.style.setProperty('--sheen', (48 + twist * 1.8) + '%');
  ribbon(x, pose.y, time);
}

function tick(now) {
  frame = 0;
  const step = Math.min(.025, (now - (lastTime || now - 16)) / 1000);
  lastTime = now;

  if (!pointer) {
    const damping = reducedMotion.matches ? 25 : 13;
    pose.vx += (-108 * pose.x - damping * pose.vx) * step;
    pose.vy += (-126 * pose.y - (damping + 2) * pose.vy) * step;
    pose.x += pose.vx * step;
    pose.y += pose.vy * step;
  }
  render(now);
  const moving = Math.hypot(pose.x, pose.y, pose.vx / 8, pose.vy / 8) > .2;
  if (onScreen && (!reducedMotion.matches || (!pointer && moving))) frame = requestAnimationFrame(tick);
}

function measure() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  anchor = swing.offsetLeft + swing.offsetWidth / 2;
  length = swing.offsetTop;
  const density = Math.min(devicePixelRatio || 1, 2);
  strap.width = Math.round(width * density);
  strap.height = Math.round(height * density);
  brush?.scale(density, density);
  render(performance.now());
}

new ResizeObserver(measure).observe(stage);
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = 0;
  if (onScreen) tick(performance.now());
}).observe(stage);
reducedMotion.addEventListener('change', () => {
  cancelAnimationFrame(frame);
  frame = 0;
  if (!pointer) Object.assign(pose, { x: 0, y: 0, vx: 0, vy: 0 });
  tick(performance.now());
});
measure();

function flip() {
  const flipped = badge.classList.toggle('is-flipped');
  badge.setAttribute('aria-label', flipped ? 'Flip badge to show portrait' : 'Flip badge to show name and role');
  status.textContent = flipped ? 'Tun Aung Lwin, Junior Full-Stack Developer' : 'Portrait side';
}

stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || pointer) return;
  const target = event.target.closest('.badge, .strap-grip');
  if (!target) return;
  pointer = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    originX: pose.x, originY: pose.y, time: event.timeStamp, dragged: false,
    canFlip: target === badge,
  };
  pose.vx = 0;
  pose.vy = 0;
  target.setPointerCapture(event.pointerId);
});

stage.addEventListener('pointermove', event => {
  if (event.pointerId !== pointer?.id) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (!pointer.dragged && Math.hypot(dx, dy) < 6) return;
  pointer.dragged = true;

  const sideRoom = (width - badge.offsetWidth) * .5;
  const limit = width < 450 ? Math.max(15, sideRoom * .7) : Math.max(35, sideRoom + 14);
  const x = Math.max(-limit, Math.min(limit, pointer.originX + dx * .92));
  const y = Math.max(-length * .64, Math.min(46, pointer.originY + dy * .88));
  const elapsed = Math.max(16, event.timeStamp - pointer.time) / 1000;
  pose.vx = Math.max(-900, Math.min(900, (x - pose.x) / elapsed));
  pose.vy = Math.max(-640, Math.min(640, (y - pose.y) / elapsed));
  pose.x = x;
  pose.y = y;
  pointer.time = event.timeStamp;
  render(performance.now());
});

function finish(event, allowFlip) {
  if (event.pointerId !== pointer?.id) return;
  const tap = allowFlip && pointer.canFlip && !pointer.dragged && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 6;
  if (event.timeStamp - pointer.time > 85) {
    pose.vx = 0;
    pose.vy = 0;
  }
  pointer = null;
  if (reducedMotion.matches) pose.vx = pose.vy = 0;
  if (onScreen && !frame) {
    lastTime = 0;
    frame = requestAnimationFrame(tick);
  }
  if (tap) flip();
}

stage.addEventListener('pointerup', event => finish(event, true));
stage.addEventListener('pointercancel', event => finish(event, false));
stage.addEventListener('lostpointercapture', event => finish(event, false));
badge.addEventListener('click', event => { if (event.detail === 0) flip(); });
