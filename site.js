const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const zh = () => document.documentElement.lang === "zh-CN";
const t = (en, cn) => zh() ? cn : en;
const textPairs = $$('[data-zh]').map(el => [el, el.innerHTML]);
const slides = [
  ['Cube rotation', '掌内转魔方'],
  ['Pen spinning', '指间转笔'],
  ['Handwriting', '多语种书写']
];
let current = 0;

function showSlide(index) {
  current = (index + slides.length) % slides.length;
  $$('.cover').forEach((img, i) => img.classList.toggle('visible', current === i));
  $('#caption').textContent = t(...slides[current]);
  $('#slide').textContent = String(current + 1).padStart(2, '0');
}
$('.prev').onclick = () => showSlide(current - 1);
$('.next').onclick = () => showSlide(current + 1);
let startX, startY;
$('.hero').addEventListener('touchstart', e => {
  startX = e.touches[0].clientX;
  startY = e.touches[0].clientY;
}, {passive: true});
$('.hero').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - startX;
  const dy = e.changedTouches[0].clientY - startY;
  if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) showSlide(current - Math.sign(dx));
}, {passive: true});

const releaseNote = $('#release-note');
const releases = {
  paper: ['Full paper coming soon', '论文全文即将发布'],
  code: ['Code coming soon', '代码即将开放']
};
let noteTimer;
function dismissRelease() {
  clearTimeout(noteTimer);
  releaseNote.textContent = '';
}
$$('[data-release]').forEach(button => {
  button.onclick = () => {
    clearTimeout(noteTimer);
    releaseNote.textContent = t(...releases[button.dataset.release]);
    noteTimer = setTimeout(dismissRelease, 3500);
  };
});

const menu = $('#menu');
function setMenu(open) {
  $('#nav').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') === 'false');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
  if (!event.target.closest('[data-release]')) dismissRelease();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') dismissRelease();
  if (event.key === 'Escape' && $('#nav').classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
const links = $$('nav a');
const sections = links.map(link => $(link.hash));
function highlightSection() {
  const edge = $('header').offsetHeight + 55;
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
  const active = atBottom ? sections.length - 1 : sections.findLastIndex(el => el.getBoundingClientRect().top <= edge);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);

// A local illustration of information access. Nothing here submits an experiment.
const inputs = $$('.switches input');
const configurations = {
  online: [false, true, true, false],
  offline: [true, true, true, false],
  rl: [false, false, true, false]
};
const explanations = {
  online: ['If a cup slips, the robot must adjust its grip using onboard sensors. It cannot rewind or access privileged state.', '杯子打滑时，机器人要根据机载传感器的反馈调整抓握。在线模式无法回滚，也不能读取特权信息。'],
  offline: ['With privileged state enabled, the planner can use the cup’s exact pose to compare different grasp angles from the same starting point.', '开启特权信息后，规划器可以读取杯子的精确位姿，从同一初始状态比较不同的抓取角度。'],
  rl: ['Explore a training setup. The inputs used at deployment depend on the trained policy.', '这里展示训练时的可选输入。部署时使用哪些信号，取决于具体策略。']
};
let mode = 'online';
function selection() {
  const channels = inputs.filter(input => input.checked).map(input => input.closest('label').querySelector('strong').textContent);
  const base = t('Joint state', '关节状态');
  $('#selection').textContent = t('Input preview · ', '输入预览 · ') + [base, ...channels].join(' + ');
}
function selectMode(name) {
  mode = name;
  $$('.mode').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.mode === mode));
  $('#mode-note').textContent = t(...explanations[mode]);
  $('#privileged').disabled = name === 'online';
  inputs.forEach((input, i) => input.checked = configurations[mode][i]);
  selection();
}
inputs.forEach((input, i) => input.onchange = () => {
  configurations[mode][i] = input.checked;
  selection();
});
$$('.mode').forEach(btn => btn.onclick = () => selectMode(btn.dataset.mode));

const clips = [
  ['typing', 'Type “RevoBench”', '双手打字', 'Mechanical keyboard · 1.25×', '机械键盘 · 1.25 倍速',
    'Replayed at 1.25× speed. For the capital R and B, the right pinky holds Shift while the left index finger taps the letter key.', '以 1.25 倍速回放。输入「RevoBench」中的大写 R 和 B 时，右手小指按住 Shift，左手食指敲击字母键。'],
  ['write', 'Handwriting', '执笔书写', 'Pen control · 4 examples', '笔尖控制 · 4 段演示'],
  ['cubes', 'Turn two puzzle cubes', '双手转魔方', 'Tactile HUD', '触觉 HUD',
    'Each hand turns a cube. The HUD shows fingertip contact and how pressure shifts across both palms as the fingers change grip.', '左右手各转动一个魔方。观察十指的接触画面和双掌压力图，看看换指时受力位置如何变化。'],
  ['dice', 'Reorient four dice', '双手转骰子', 'Tactile HUD', '触觉 HUD',
    'Each hand rotates two dice toward the target faces shown below. The HUD tracks fingertip contact and pressure across both palms.', '每只手同时转动两颗骰子，对准下方显示的目标点数。触觉 HUD 同步显示十指接触和双掌压力分布。'],
  ['pen', 'Spin a pen', '指间转笔', 'In-hand manipulation', '掌内操作',
    'The fingers take turns supporting the pen as it rolls across the hand.', '笔杆在指间滚动，每根手指依次接住笔杆，维持连续旋转。'],
  ['dimm', 'Install a memory module', '安装内存条', 'Precision assembly', '精密装配',
    'Align both ends of the module with the slot, press it into place and power on the computer.', '双手将内存条两端对准插槽，按压到位后启动电脑。'],
  ['maze', 'Guide a marble', '双手操控迷宫', 'Bimanual coordination', '双手协作',
    'Tilt the wooden board with both hands to guide the marble around the holes.', '双手调整木板倾角，引导钢珠绕开洞口，滚向目标。'],
  ['lab', 'Pipette a sample', '移液操作', 'Laboratory procedures', '实验室操作',
    'A lab sequence shows the alignment and handling needed to transfer a sample.', '观察机械手如何对齐移液器和容器，完成样品转移。'],
  ['chopsticks', 'Use chopsticks', '用筷子夹菜', 'Tool use', '工具使用',
    'Hold the bowl steady with one hand while the other uses chopsticks to pick up food.', '一手端稳碗，另一只手控制筷子的开合，把食物夹进碗里。'],
  ['dj', 'Mix on a turntable', '双手打碟', 'Coordinated timing', '节奏协同',
    'One hand moves the record while the other works the fader and pads in time with the music.', '一手控制唱片，另一只手跟随节拍操作推子与打击垫。']
];
const writingExamples = [
  ['write', 'Hello World', '六语问候',
    'The hand finishes the Arabic greeting from right to left, then spins the pen. The page shows “Hello World” in six languages.',
    '机械手从右向左写完最后一行阿拉伯语，提笔转了一圈。镜头拉远，纸上是用六种语言写的「你好，世界」。'],
  ['writing-hanzi', 'Chinese', '大展宏图',
    'After writing “大展宏图”, the hand spins the pen once, catches it and adds the date in the lower right corner.',
    '右手写下「大展宏图」，在指间转笔一圈，重新握稳笔杆，在右下角写下日期。'],
  ['writing-latin', 'BrainCo', '英文书写',
    'The hand writes “BrainCo”, lifts the pen and moves to the next line to write “Revo3”.',
    '机械手写下「BrainCo」，提笔移到下一行，再写下「Revo3」。'],
  ['writing-euler', 'Euler’s identity', '欧拉恒等式',
    'The hand writes Euler’s identity, moving up to form the exponent and returning to the baseline for the rest of the equation.',
    '书写欧拉恒等式时，笔尖先上移写出指数，再回到基线补齐等式。']
];
const viewer = $('#viewer');
const player = $('#player');
const writingOptions = $('#writing-examples');
function playFilm(file, title, info, card, poster = card?.querySelector('img').src) {
  viewer.dataset.clip = card?.dataset.clip ?? 'film';
  writingOptions.hidden = viewer.dataset.clip !== 'write';
  $('#video-title').textContent = title;
  $('#video-info').textContent = info;
  if (poster) player.poster = poster;
  player.src = file;
  player.loop = viewer.dataset.clip === 'pen';
  player.setAttribute('aria-label', title);
  if (!viewer.open) viewer.showModal();
  player.play().catch(() => { /* Native controls remain available if autoplay is blocked. */ });
}
viewer.onclose = () => {
  player.pause();
  player.removeAttribute('src');
  player.removeAttribute('poster');
  player.load();
};
$('[data-video]').onclick = event => playFilm(event.currentTarget.dataset.video,
  t('RevoBench · Official film', 'RevoBench · 项目宣传片'),
  t('A 68-second tour of simulated dexterous manipulation.', '68 秒看 RevoBench 中的灵巧操作仿真。'));
function openWriting(card, title) {
  function select(index) {
    const [key, en, cn, info, description] = writingExamples[index];
    Array.from(writingOptions.children).forEach((item, i) => item.setAttribute('aria-pressed', i === index));
    playFilm(`media/${key}.mp4`, title, t(info,description), card, `media/${key}.jpg`);
    player.setAttribute('aria-label', t(en,cn));
  }
  writingOptions.replaceChildren(...writingExamples.map(([,en,cn], index) => {
    const option = document.createElement('button');
    option.textContent = t(en,cn);
    option.onclick = () => select(index);
    return option;
  }));
  select(0);
}
function renderClips() {
  $('#clips').replaceChildren(...clips.map(([id, en, cn, tag, category, detail, description]) => {
    const btn = document.createElement('button');
    btn.className = 'clip';
    btn.dataset.clip = id;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML = `<span class="still"><img loading="lazy" alt="" src="media/${id}.jpg"><i class="circle"><svg class="icon"><use href="#play"/></svg></i></span>
      <strong>${t(en,cn)}</strong><small>${t(tag,category)}</small>`;
    btn.onclick = id === 'write'
      ? () => openWriting(btn, t(en,cn))
      : () => playFilm(`media/${id}.mp4`, t(en,cn), t(detail,description), btn);
    return btn;
  }));
}

const directory = $('#directory');
const query = $('#query');
const collection = $('#collection');
const preview = SCENES.map(id => {
  if (id === 'lift_pot_lid') return [id, 'Lift and Replace a Pot Lid', '提起锅盖并放回', false];
  const task = TASKS.find(row => row[0] === id);
  if (id === 'lift_kettle_lid') return [id, 'Lift and Replace a Kettle Lid', '提起壶盖并放回', task[3]];
  return task;
});
const lists = {all: TASKS, preview, data: TASKS.filter(row => row[3])};
function renderCatalog() {
  const source = lists[collection.value];
  const words = query.value.trim().toLowerCase().split(/\s+/);
  const rows = source.filter(([id,en,cn]) => {
    const text = [id,en,cn].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });
  const unit = collection.value === 'preview' ? t('scenes', '个场景') : t('task goals', '个任务目标');
  $('#result-count').textContent = rows.length
    ? `${rows.length} / ${source.length} ${unit}`
    : t('No matches. Try a different task name or collection.', '没有匹配结果，请更换关键词或筛选范围。');
  const list = $('#results');
  list.replaceChildren(...rows.map(([id,en,cn,data]) => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = t(en,cn);
    const key = document.createElement('small');
    key.textContent = id;
    name.append(key);
    row.append(name);
    if (data) {
      const link = $('.tools a').cloneNode(true);
      link.className = 'link';
      row.append(link);
    }
    return row;
  }));
  list.scrollTop = 0;
}
$('#browse').onclick = () => {
  renderCatalog();
  directory.showModal();
  query.focus();
};
query.oninput = collection.onchange = renderCatalog;
$$('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
});

const labels = [
  ['nav', 'Navigation', '主导航'], ['#menu', 'Menu', '菜单'],
  ['.prev', 'Previous image', '上一个画面'], ['.next', 'Next image', '下一个画面'],
  ['.modes', 'Operating modes', '运行模式'], ['.example video', 'Bimanual carton carry', '双手搬箱'],
  ['.close', 'Close', '关闭'], ['#collection', 'Collection', '筛选范围'], ['#query', 'Search tasks', '搜索任务'],
  ['#pair-seek', 'Seek both videos', '同步调整两段回放的进度'],
  ['#writing-examples', 'Handwriting examples', '书写演示']
];
function language(chinese) {
  document.documentElement.lang = chinese ? 'zh-CN' : 'en';
  document.title = t('RevoBench — A Benchmark for Tactile Dexterity', 'RevoBench — 双手灵巧操作与触觉评测基准');
  textPairs.forEach(([el,en]) => el.innerHTML = t(en,el.dataset.zh));
  labels.forEach(([selector,en,cn]) => $$(selector).forEach(el => el.setAttribute('aria-label', t(en,cn))));
  query.placeholder = t('Search by task or ID', '搜索任务名或 ID');
  showSlide(current);
  selectMode(mode);
  renderClips();
  highlightSection();
}
$('#language').onclick = () => {
  language(!zh());
  const url = new URL(location.href);
  url.searchParams.set('lang', zh() ? 'zh' : 'en');
  try { history.replaceState(null, '', url); } catch { /* Some local file viewers restrict history. */ }
};
language(new URLSearchParams(location.search).get('lang') === 'zh');
