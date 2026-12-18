// Each row shows the same recordings in a different set of rooms.
const wall = $('.wall');
const lanes = $$('.lane');
const compare = $('#comparison');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches;
let visible = false;
let frame, lastTime, compared;
const active = new Set();
const titleFor = id => {
  if (id === 'pull_jenga_block') return t('Extract a Tower Block', '抽出叠叠乐积木');
  if (id === 'real2sim_desk_tidy') return t('Hang Headphones', '整理桌面 · 挂耳机');
  const [, en, cn] = TASKS.find(task => task[0] === id);
  return t(en, cn);
};
const mediaFor = (task, room) => 'media/scenes/' + task + '-' + room;
const clipsInView = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const video = entry.target;
    if (entry.isIntersecting) {
      active.add(video);
      if (running() && !paused) start(video);
    } else if (active.delete(video)) {
      unload(video);
    }
  }
}, {rootMargin: '80px 140px'});

function running() {
  return visible && !document.hidden && !$('dialog[open]');
}
function unload(video) {
  video.pause();
  video.removeAttribute('src');
  video.load();
}
function start(video) {
  if (!video.hasAttribute('src')) video.src = video.dataset.src;
  video.muted = true;
  video.play().catch(() => {}); // The poster stays visible in low-power mode.
}
function sceneCard(task, room, copy) {
  const btn = document.createElement('button');
  btn.className = 'scene';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.dataset.room = room;
  btn.dataset.task = task;
  if (copy) {
    btn.tabIndex = -1;
    btn.setAttribute('aria-hidden', 'true');
  }
  const file = mediaFor(task, room);
  btn.innerHTML = `<video muted loop playsinline preload="none" aria-hidden="true" poster="${file}.jpg" data-src="${file}.mp4"></video>
    <span><strong></strong><small></small></span><svg class="icon"><use href="#out"/></svg>`;
  btn.onclick = () => compareTask(task);
  return btn;
}
function labelScenes() {
  $$('.scene').forEach(btn => {
    btn.querySelector('strong').textContent = t(...ROOMS[btn.dataset.room]);
    btn.querySelector('small').textContent = titleFor(btn.dataset.task);
  });
  const toggle = $('#pause-scenes');
  toggle.setAttribute('aria-label', paused ? t('Play scenes','播放场景') : t('Pause scenes','暂停场景'));
  toggle.title = toggle.getAttribute('aria-label');
  toggle.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
}
function shuffle(array) {
  for (let i = array.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i],array[j]] = [array[j],array[i]];
  }
  return array;
}

const rows = lanes.map((lane, i) => {
  const state = {lane, direction: i ? -1 : 1, hover: false, manualUntil: 0, fraction: 0, width: 0};
  lane.addEventListener('pointerenter', e => state.hover = e.pointerType === 'mouse');
  lane.addEventListener('pointerleave', () => state.hover = false);
  for (const event of ['wheel','touchstart','touchmove','touchend']) {
    lane.addEventListener(event, () => state.manualUntil = performance.now() + 2200, {passive:true});
  }
  return state;
});
function measureRows() {
  rows.forEach(row => {
    const items = row.lane.children;
    row.width = items[items.length / 2].offsetLeft - items[0].offsetLeft;
  });
}
function fillWall(remix) {
  clipsInView.disconnect();
  active.forEach(unload);
  active.clear();
  const tasks = Object.keys(REPLAYS);
  // Stagger the two rows so the two versions of a task enter at different times.
  const opening = [
    ['carry_dutch_oven', 1], ['real2sim_desk_tidy', 0], ['stack_blocks', 0],
    ['fold_glasses', 0], ['daily_tabletop_deal_playing_cards', 0], ['coffee_handle_turn', 0]
  ];
  const opposite = [
    ['hammer', 0], ['wooden_labyrinth', 1], ['lift_carton', 1],
    ['cup_hang', 1], ['pull_jenga_block', 0], ['insert_pen', 1]
  ];
  const otherSide = ([task, i]) => [task, 1 - i];
  const remaining = tasks.filter(task => ![...opening, ...opposite].some(([id]) => id === task));
  const first = remix
    ? shuffle(tasks).map(task => [task, Math.floor(Math.random() * 2)])
    : [...opening, ...opposite.map(otherSide), ...remaining.map((task, i) => [task, i % 2])];
  const offset = remix ? Math.floor(tasks.length / 2) : opening.length;
  const second = first.slice(offset).concat(first.slice(0,offset)).reverse().map(otherSide);
  [first, second].forEach((items, i) => {
    const cards = [false,true].flatMap(copy => items.map(([task,index]) => sceneCard(task, REPLAYS[task].rooms[index], copy)));
    lanes[i].replaceChildren(...cards);
  });
  measureRows();
  rows.forEach(({lane,width},i) => lane.scrollLeft = i ? width - lane.clientWidth : 0);
  labelScenes();
  $$('.scene video').forEach(video => clipsInView.observe(video));
}
function drift(time) {
  const dt = Math.min(60,time - lastTime);
  lastTime = time;
  for (const row of rows) {
    const {lane,width} = row;
    if (row.hover || time < row.manualUntil || lane.querySelector(':focus-visible')) continue;
    row.fraction += row.direction * dt * .025;
    const step = Math.trunc(row.fraction);
    if (!step) continue;
    row.fraction -= step;
    lane.scrollLeft = (lane.scrollLeft + step + width) % width;
  }
  frame = requestAnimationFrame(drift);
}
function updatePlayback() {
  cancelAnimationFrame(frame);
  if (paused || !running()) {
    active.forEach(video => video.pause());
    return;
  }
  active.forEach(start);
  lastTime = performance.now();
  frame = requestAnimationFrame(drift);
}
function setPause(value) {
  paused = value;
  labelScenes();
  updatePlayback();
}
$('#shuffle-scenes').onclick = () => fillWall(true);
$('#pause-scenes').onclick = () => setPause(!paused);
motion.addEventListener('change', e => setPause(e.matches));
document.addEventListener('visibilitychange', updatePlayback);
const modalChanges = new MutationObserver(updatePlayback);
$$('dialog').forEach(dialog => modalChanges.observe(dialog, {attributes:true,attributeFilter:['open']}));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updatePlayback();
}).observe(wall);
fillWall(false);
new ResizeObserver(measureRows).observe(wall);
$('#language').addEventListener('click', labelScenes);

const pairedVideos = $$('.pair video');
const [left, right] = pairedVideos;
const pairToggle = $('#pair-pause');
const seek = $('#pair-seek');
let playheadFrame;
// Both sides have identical frame counts and sample the same source timestamps.
function syncPair() {
  if (!compare.open || !left.duration || !right.duration) return;
  seek.disabled = false;
  if (left.paused || left.seeking || right.seeking) return;
  seek.value = left.currentTime / left.duration * seek.max;
  const gap = Math.abs(left.currentTime - right.currentTime);
  if (Math.min(gap, left.duration - gap) > .08) right.currentTime = left.currentTime;
}
function followPlayhead() {
  syncPair();
  playheadFrame = requestAnimationFrame(followPlayhead);
}
pairedVideos.forEach(video => video.addEventListener('loadedmetadata', syncPair));
left.onplaying = () => {
  cancelAnimationFrame(playheadFrame);
  followPlayhead();
};
left.onpause = () => cancelAnimationFrame(playheadFrame);
seek.oninput = () => {
  setPairPlayback(false);
  for (const video of pairedVideos) {
    video.currentTime = Math.min(video.duration - .001, seek.value / seek.max * video.duration);
  }
};
function setPairPlayback(play) {
  pairToggle.querySelector('use').setAttribute('href', play ? '#pause' : '#play');
  pairToggle.querySelector('span').textContent = play ? t('Pause','暂停') : t('Play','播放');
  pairedVideos.forEach(video => play ? start(video) : video.pause());
}
function compareTask(task) {
  compared = task;
  const {rooms, version, replay, replaySpeed, speed} = REPLAYS[task];
  seek.value = 0;
  seek.disabled = true;
  $('#compare-title').textContent = titleFor(task);
  const method = replay ? t('3D replay', '三维回放') : t('Background composite', '背景合成');
  const rate = replaySpeed ?? speed;
  $('#pair-source').textContent = [method, version, rate && rate + '×'].filter(Boolean).join(' · ');
  pairedVideos.forEach((video, i) => {
    const room = rooms[i];
    const file = mediaFor(task, room);
    video.nextElementSibling.textContent = t(...ROOMS[room]);
    video.setAttribute('aria-label', video.nextElementSibling.textContent);
    video.poster = file + '.jpg';
    video.src = file + '.mp4';
    video.muted = true;
  });
  if (!compare.open) compare.showModal();
  setPairPlayback(true);
}
pairToggle.onclick = () => setPairPlayback(pairedVideos[0].paused);
$('#pair-original').onclick = () => {
  const {version, speed} = REPLAYS[compared];
  const resume = !left.paused;
  setPairPlayback(false);
  const info = [t('Original recording', '原始录像'), version, speed && speed + '×'].filter(Boolean).join(' · ');
  playFilm('media/originals/' + compared + '.mp4', titleFor(compared), info);
  viewer.addEventListener('close', () => {
    if (resume && compare.open) setPairPlayback(true);
  }, {once:true});
};
$('#pair-next').onclick = () => {
  const tasks = Object.keys(REPLAYS);
  compareTask(tasks[(tasks.indexOf(compared)+1)%tasks.length]);
};
compare.onclose = () => {
  cancelAnimationFrame(playheadFrame);
  pairedVideos.forEach(unload);
};
