(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const root = document.documentElement;
  const nav = $('#main-nav');
  const menu = $('#menu');
  const anchors = all('nav a');
  const cards = all('.card');
  const works = all('.work');
  const filters = all('[data-filter]');
  const theme = $('#theme');
  const preview = $('#preview');
  const palette = $('#palette');
  const query = $('#query');
  const results = $('#results');
  const search = $('#search');

  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    $('meta[name="theme-color"]').content = dark ? '#0e1522' : '#ffffff';
    theme.title = dark ? '切换到浅色 (D)' : '切换到深色 (D)';
    theme.setAttribute('aria-label', theme.title);
  }
  setTheme(root.dataset.theme === 'dark');
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem('bailu-theme', root.dataset.theme); } catch {}
  });

  function showMenu(open) {
    nav.classList.toggle('shown', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.title = open ? '收起导航' : '展开导航';
    menu.setAttribute('aria-label', menu.title);
    $('use', menu).setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menu.addEventListener('click', () => showMenu(!nav.classList.contains('shown')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && !nav.contains(event.target)) showMenu(false);
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.shiftKey && nav.classList.contains('shown')) {
      event.preventDefault();
      anchors[0].focus();
    }
  });
  function updateSection() {
    const bottom = Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2;
    const selected = bottom ? anchors.at(-1) :
      anchors.filter(link => $(link.hash).getBoundingClientRect().top < innerHeight * .32 + 50).pop() || anchors[0];
    for (const link of anchors) {
      if (link === selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  let queued = false;
  function scheduleUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { updateSection(); queued = false; });
  }
  addEventListener('scroll', scheduleUpdate, {passive: true});
  addEventListener('resize', scheduleUpdate);

  function filterWorks(group) {
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === group));
    for (const card of works) card.hidden = group !== 'all' && group !== card.dataset.group;
    $('#more-label').hidden = !works.some(card => !card.hidden && card.classList.contains('extra')) ||
      !works.some(card => !card.hidden && card.classList.contains('featured'));
    $('#count').textContent = '已显示 ' + works.filter(card => !card.hidden).length + ' 个项目';
    scheduleUpdate();
  }
  filters.forEach(button => button.addEventListener('click', () => filterWorks(button.dataset.filter)));

  // Keep arrow navigation inside the current selection, including a filtered grid.
  let slides = [];
  let index = 0;
  function renderSlide(step) {
    stop();
    index = (index + step + slides.length) % slides.length;
    const card = slides[index];
    const category = $('.meta', card).cloneNode(true);
    $('span', category)?.remove();
    $('small', category)?.remove();
    $('#case-kind').textContent = category.textContent.trim();
    $('#share-case span').textContent = '复制链接';
    if (location.hash.startsWith('#case-')) history.replaceState(history.state, '', caseHash(card.id));
    const info = $('template', card);
    preview.dataset.project = card.id;
    $('#position').textContent = (index + 1) + ' / ' + slides.length;
    $('#project-name').textContent = $('h3', card).textContent;
    const description = $('#description');
    description.replaceChildren(info ? info.content.cloneNode(true) : $('p', card).cloneNode(true));
    prepareMedia(card);
    const links = $('#project-links');
    links.replaceChildren(...all('.links a', card).map(a => a.cloneNode(true)));
    const proof = $('.proof', description);
    if (proof) links.insertBefore(proof, $('.source', links));
    $('#previous').hidden = $('#next').hidden = slides.length < 2;
    preview.scrollTop = 0;
    $('.detail', preview).scrollTop = 0;
  }
  function openPreview(card) {
    stop();
    if (card.hidden) filterWorks('all');
    const dst = caseHash(card.id);
    if (!location.hash.startsWith('#case-')) history.pushState({fromPortfolio:true}, '', dst);
    slides = cards.filter(item => !item.hidden && item.parentElement === card.parentElement);
    index = slides.indexOf(card);
    renderSlide(0);
    if (!preview.open) preview.showModal();
    $('.close-dialog', preview).focus({preventScroll: true});
  }
  for (const card of cards) {
    $('.study', card)?.addEventListener('click', () => openPreview(card));
    const stage = $('.stage', card);
    stage.setAttribute('aria-haspopup', 'dialog');
    stage.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPreview(card);
    });
  }
  $('#previous').addEventListener('click', () => renderSlide(-1));
  $('#next').addEventListener('click', () => renderSlide(1));
  for (const dialog of [preview, palette]) {
    $('.close-dialog', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  const shots = all('#switcher [data-shot]');
  function showMedia(which) {
    const card = slides[index];
    const image = $('.stage img', card);
    const interactive = which === 'story';
    stop();
    $('#demo-dialog').hidden = !interactive;
    $('#original').hidden = $('#full-size').hidden = interactive;
    if (!interactive) {
      const canvas = which === 'canvas.png';
      $('#screen').src = canvas ? 'assets/canvas.png' : image.dataset.screen || image.getAttribute('src');
      $('#screen').alt = canvas ? 'CinePilot · 节点画布' : image.dataset.alt || image.alt;
      $('#original').href = $('#full-size').href = canvas ? 'assets/canvas.png' : $('.stage', card).getAttribute('href');
    }
    for (const button of shots) button.setAttribute('aria-pressed', String(which === button.dataset.shot));
  }
  function prepareMedia(card) {
    const active = labs.has(card.id);
    const movie = card.id === 'cinepilot';
    $('#switcher').hidden = !active;
    shots[1].textContent = movie ? '剪辑时间轴' : '实机界面';
    shots[2].hidden = !movie;
    attachDemo(card.id);
    showMedia(active ? 'story' : 'screen');
    if (movie) updateFilmNote();
  }
  for (const button of shots) button.addEventListener('click', () => showMedia(button.dataset.shot));

  // The four stills and caption track are local to this page.
  const film = all('[data-still]');
  const captions = film.map(shot => shot.dataset.caption);
  // Use a single image sheet for all four scenes and the thumbnail rail.
  const layers = film.map((shot, i) => {
    const layer = i ? document.createElement('div') : $('.still');
    if (i) {
      layer.className = 'still';
      layer.dataset.scene = shot.dataset.still;
      layer.setAttribute('role','img');
      layer.setAttribute('aria-label', shot.dataset.alt);
      $('.viewer').prepend(layer);
    }
    return layer;
  });
  const timeline = $('#timeline');
  const play = $('#play');
  const form = $('#edit-form');
  const field = $('#caption-input');
  const edit = $('#edit');
  const undo = $('#undo');
  const end = Number(timeline.max);
  const length = end / film.length;
  let frame = -1;
  let clock = 0;
  let request = 0;
  let start;
  function drawCaption() {
    $('#subtitle').textContent = captions[frame];
    const changed = captions[frame] !== film[frame].dataset.caption;
    film[frame].classList.toggle('modified', changed);
    undo.hidden = !changed;
  }
  function displayFrame() {
    layers.forEach((layer, i) => {
      layer.classList.toggle('current', i === frame);
      layer.setAttribute('aria-hidden', String(i !== frame));
      film[i].setAttribute('aria-pressed', String(i === frame));
    });
    drawCaption();
    updateFilmNote();
  }
  function draw(time) {
    clock = Math.min(end, Math.max(0, time));
    timeline.value = String(clock);
    $('#elapsed').textContent = '00:0' + Math.floor(clock / 1000);
    $('#cursor').style.width = (100 * clock / end) + '%';
    const i = Math.min(film.length - 1, Math.floor(clock / length));
    if (i !== frame) {
      frame = i;
      const shot = film[i];
      timeline.setAttribute('aria-valuetext', '第 ' + (frame + 1) + ' 张，共 4 张。' + shot.dataset.alt);
      displayFrame();
    }
  }
  function stop() {
    pauseSample();
    cancelAnimationFrame(request);
    request = 0;
    $('use', play).setAttribute('href', '#i-play');
    play.title = clock >= end ? '重新播放分镜' : '播放分镜';
    play.setAttribute('aria-label', play.title);
  }
  function tick(t) {
    draw(t - start);
    if (clock < end) request = requestAnimationFrame(tick);
    else stop();
  }
  play.addEventListener('click', () => {
    if (request) return stop();
    if (clock >= end) draw(0);
    start = performance.now() - clock;
    $('use', play).setAttribute('href', '#i-pause');
    play.title = '暂停分镜';
    play.setAttribute('aria-label', play.title);
    request = requestAnimationFrame(tick);
  });
  timeline.addEventListener('pointerdown', stop);
  timeline.addEventListener('input', () => { draw(+timeline.value); stop(); });
  timeline.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next = frame + (['ArrowRight','ArrowUp'].includes(e.key) ? 1 : -1);
    draw(Math.min(film.length - 1, next) * length);
    stop();
  });
  film.forEach((shot,i) => {
    shot.addEventListener('click', () => {
      draw(i * length);
      stop();
    });
    shot.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      let next = (i + (event.key === 'ArrowRight' ? 1 : -1) + film.length) % film.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = film.length - 1;
      film[next].click();
      film[next].focus({preventScroll:true});
    });
  });
  function previewCaption() {
    field.setCustomValidity('');
    $('#caption-count').textContent = field.value.length + ' / ' + field.maxLength;
    $('#subtitle').textContent = field.value.trim();
  }
  edit.addEventListener('click', () => {
    stop();
    field.value = captions[frame];
    $('#editing-shot').textContent = '分镜 0' + (frame + 1) + ' · 预览';
    $('.edit-bar').inert = $('.strips').inert = true;
    form.hidden = false;
    previewCaption();
    field.focus();
    field.select();
  });
  function endEdit(save) {
    if (save) captions[frame] = field.value.trim();
    form.hidden = true;
    $('.edit-bar').inert = $('.strips').inert = false;
    drawCaption();
    $('#edit-status').textContent = save ? '当前分镜字幕已更新' : '已取消修改';
    edit.focus({preventScroll:true});
  }
  field.addEventListener('input', () => {
    $('#editing-shot').textContent = '分镜 0' + (frame + 1) + ' · 预览';
    previewCaption();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!field.value.trim()) {
      field.setCustomValidity('请输入字幕，或取消本次修改。');
      field.reportValidity();
      return;
    }
    endEdit(true);
  });
  $('#suggest').addEventListener('click', () => {
    field.value = film[frame].dataset.line;
    previewCaption();
    $('#editing-shot').textContent = '改稿预览';
    field.focus();
    field.select();
  });
  $('#cancel').addEventListener('click', () => endEdit(false));
  undo.addEventListener('click', () => {
    captions[frame] = film[frame].dataset.caption;
    $('#edit-status').textContent = '当前分镜字幕已恢复';
    drawCaption();
    edit.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  // The overview and detail reader use the same controls and session state.
  const panels = all('[data-lab]');
  const home = $('#demo-home');
  const dialogHost = $('#demo-dialog');
  const selector = all('[data-show]');
  const labs = new Map(panels.map(panel => [panel.dataset.lab, panel]));
  const explanations = new Map();
  let current = 'cinepilot';
  function chooseDemo(id) {
    stop();
    current = id;
    for (const control of selector) control.setAttribute('aria-pressed', String(control.dataset.show === id));
    for (const panel of panels) panel.hidden = panel.dataset.lab !== id;
    scheduleUpdate();
  }
  selector.forEach(b => b.addEventListener('click', () => chooseDemo(b.dataset.show)));
  function explain(panel, message) {
    explanations.set(panel.dataset.lab, message);
    const line = $('#description .decision');
    if (line && dialogHost.contains(panel)) line.textContent = message;
  }
  function releaseDemo() {
    const active = dialogHost.firstElementChild;
    if (!active) return;
    stop();
    active.hidden = active.dataset.lab !== current;
    home.append(active);
    home.style.minHeight = '';
  }
  function attachDemo(id) {
    releaseDemo();
    const active = labs.get(id);
    if (!active) return;
    if (current === id) home.style.minHeight = home.offsetHeight + 'px';
    dialogHost.append(active);
    active.hidden = false;
    if (explanations.has(id)) explain(active, explanations.get(id));
  }
  preview.addEventListener('close', () => {
    if (!preview.open) releaseDemo();
  });

  // Only one preference can be shared. The other assistant has no time by default.
  function setupMemory(panel) {
    const hours = all('[data-hour]', panel);
    const share = $('.share-pref', panel);
    let hour, shared;
    function render() {
      hours.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hour === hour)));
      share.setAttribute('aria-checked', String(shared));
      $('[data-route]', panel).textContent = hour + ' 出发，' + (hour === '07:30' ? '08:30' : '11:00') + ' 到灯塔。';
      $('[data-reminder]', panel).textContent = shared
        ? '提前半小时，' + (hour === '07:30' ? '07:00' : '09:30') + ' 提醒你。'
        : '还不知道你几点出发。';
      explain(panel, shared
        ? '日程助手只读到了这一条出发偏好。换个时间，提醒会跟着变。关掉共享，行程仍然保留，日程助手也会重新询问时间。'
        : '旅行助手记得出发时间，日程助手却要再问一次。试着共享这条偏好，再改一次时间，看两位助手如何回应。');
    }
    function reset() { hour = '07:30'; shared = false; render(); }
    hours.forEach(b => b.addEventListener('click', () => { hour = b.dataset.hour; render(); }));
    share.addEventListener('click', () => { shared = !shared; render(); });
    $('.again', panel).addEventListener('click', reset);
    reset();
  }
  setupMemory(labs.get('miobot'));

  // This example illustrates manual review. It never sends a transcript or approves a real task.
  function setupReview(panel) {
    const versions = all('[data-version]', panel);
    const actions = all('[data-verdict]',panel);
    const output = $('.review-line', panel);
    const flag = $('[role=status]',panel);
    const records = [
      { text:'民宿允许客人周五晚上十点后入住。', note:'受访者在问能否晚到，第一版却把问题写成了民宿的承诺。可以退回这版，再看修订后是否保留了原意。' },
      { text:'住客想确认周五晚十点后能否入住。', note:'第二版把未经证实的承诺改回了住客的疑问。回看原话，检查星期、时间和语气，再决定这条纪要能否通过。' }
    ];
    let version = 0;
    const verdicts = [null, null];
    function render() {
      const result = verdicts[version];
      versions.forEach((b,i) => b.setAttribute('aria-pressed', String(i === version)));
      actions.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.verdict === result)));
      output.textContent = records[version].text;
      const correct = result === (version ? 'pass' : 'return');
      let hint = '对照原话，给这版纪要把关。';
      if (result === 'pass') hint = correct ? '已通过，保留了原意。' : '再核对，民宿承诺过吗？';
      if (result === 'return') hint = correct ? '已退回，切换到 V2 复核。' : '这版保留了疑问，可以通过。';
      flag.textContent = hint;
      flag.classList.toggle('mismatch', !!result && !correct);
      explain(panel, records[version].note);
    }
    versions.forEach((b,i) => b.addEventListener('click', () => { version = i; render(); }));
    actions.forEach(b => b.addEventListener('click', () => { verdicts[version] = b.dataset.verdict; render(); }));
    $('.again',panel).addEventListener('click', () => { version = 0; verdicts.fill(null); render(); });
    render();
  }
  setupReview(labs.get('aipm'));

  function setupDiner(panel) {
    const tickets = all('[data-dish]', panel);
    const times = { soup: 2, steak: 4 };
    function serve(first) {
      const total = times.soup + times.steak;
      const soup = first === 'soup' ? times.soup : total;
      const steak = first === 'steak' ? times.steak : total;
      const penalty = soup > 3 ? 6 : 0;
      for (const ticket of tickets) {
        const picked = ticket.dataset.dish === first;
        ticket.setAttribute('aria-pressed', String(picked));
        $('span', ticket).textContent = first ? (picked ? '先上' : '后上') : ticket.dataset.dish === 'soup' ? '1 号桌' : '2 号桌';
      }
      $('.ledger p', panel).textContent = !first ? '选一道菜，看看哪桌会等太久。'
        : '汤 ' + soup + ' 分钟 · 鹿排 ' + steak + ' 分钟' + (penalty ? '，赔付 6' : '，均准时');
      $('.ledger b', panel).textContent = first ? '净赚 ' + (50 - 16 - penalty) : '示例账本';
      explain(panel, !first
        ? '两桌同时下单。菌菇汤最多等 3 分钟，鹿排可以等 6 分钟。试试先做耗时更长的鹿排，再换个顺序比较。'
        : penalty
        ? '先上鹿排，菌菇汤到第 6 分钟才上桌，比约定晚了 3 分钟。收入 50，扣掉成本 16 和赔付 6，净赚 28。'
        : '先上汤，鹿排在第 6 分钟刚好送达。总用时仍是 6 分钟，两桌都准时，收入 50 扣掉成本 16 后净赚 34。');
    }
    tickets.forEach(b => b.addEventListener('click', () => serve(b.dataset.dish)));
    $('.again', panel).addEventListener('click', () => serve(null));
    serve(null);
  }
  setupDiner(labs.get('duskbell'));
  // Play the unmodified CinePilot exports only on request. Keep edits in the separate exercise.
  const samples = all('.original-film video');
  const reelButtons = all('[data-reel]');
  function configurePlayer(player) {
    const playerBox = player.closest('.player');
    const playControl = $('.media-play', playerBox);
    const volume = $('.media-sound', playerBox);
    const fullscreen = $('.media-full', playerBox);
    const range = $('input', playerBox);
    const label = $('.media-clock', playerBox);
    const error = $('.media-error', playerBox);
    const name = player.getAttribute('aria-label').split('，')[0];
    const total = Number(range.max);
    player.controls = false;
    player.tabIndex = -1;
    function mark(button, text, icon) {
      button.title = text;
      button.setAttribute('aria-label',text);
      $('use',button).setAttribute('href','#i-' + icon);
    }
    function update() {
      range.value = player.currentTime;
      range.setAttribute('aria-valuetext', player.currentTime.toFixed(1) + ' 秒，共 ' + total + ' 秒');
      label.textContent = '00:' + String(Math.floor(player.currentTime)).padStart(2,'0');
    }
    function status() {
      mark(playControl, (player.paused ? (player.ended ? '重播' : '播放') : '暂停') + name, player.paused ? 'play' : 'pause');
      mark(volume, player.muted ? '打开原声' : '关闭原声', player.muted ? 'quiet' : 'speaker');
    }
    function toggle() {
      if (player.paused) player.play().catch(() => {});
      else player.pause();
    }
    for (const evt of ['play','pause','ended','volumechange']) player.addEventListener(evt,status);
    player.addEventListener('timeupdate',update);
    const waiting = $('.buffering', playerBox);
    for (const type of ['waiting', 'seeking', 'play']) player.addEventListener(type, () => {
      if (player.readyState < 3 && !player.error) waiting.hidden = false;
    });
    for (const type of ['playing','canplay','seeked','pause','ended']) player.addEventListener(type, () => {
      waiting.hidden = true;
    });
    player.addEventListener('error', () => { waiting.hidden = true; error.hidden = false; });
    player.addEventListener('click', () => { if (!player.controls) toggle(); });
    playControl.addEventListener('click',toggle);
    range.addEventListener('input', () => { player.pause(); player.currentTime = Number(range.value); });
    volume.addEventListener('click', () => { player.muted = !player.muted; });
    fullscreen.hidden = !player.requestFullscreen && !player.webkitEnterFullscreen;
    fullscreen.addEventListener('click', () => {
      if (player.requestFullscreen) {
        player.controls = true;
        player.requestFullscreen().catch(() => { player.controls = false; });
      } else player.webkitEnterFullscreen();
    });
    document.addEventListener('fullscreenchange', () => { player.controls = document.fullscreenElement === player; });
    update();
    status();
  }
  samples.forEach(configurePlayer);

  let reel = 'train';
  function pauseSample() {
    for (const player of samples) player.pause();
  }
  function updateFilmNote() {
    if (!dialogHost.contains($('.studio'))) return;
    const notes = {
      window: '点时间标记，可以逐个检查字幕出现前、出现后和消失后的画面。字幕从第 0.5 秒显示到第 4 秒，片头和片尾都给画面留了空间。',
      coffee: '从晨光里的吧台，到咖啡滴落、热气升起，再回到完整的产品画面。点任一镜头直接跳转，听一听四段各 5 秒的画面怎样配合音乐。'
    };
    $('#description .rewrite').textContent = notes[reel] || film[frame].dataset.note;
  }
  function caseHash(id) {
    return '#case-' + id + (id === 'cinepilot' && reel !== 'train' ? '/' + reel : '');
  }
  function selectReel(name, autoplay) {
    stop();
    reel = name;
    for (const button of reelButtons) {
      const chosen = button.dataset.reel === name;
      button.setAttribute('aria-pressed', String(chosen));
      if (chosen) $('.studio').setAttribute('aria-label', 'CinePilot · ' + button.textContent.trim());
    }
    $('#train').hidden = reel !== 'train';
    for (const player of samples) {
      const on = player.closest('.original-film').id === name + '-film';
      player.closest('.original-film').hidden = !on;
      if (on && player.preload === 'none') player.preload = 'auto';
      if (on && autoplay) player.play().catch(() => {});
    }
    if (preview.open && preview.dataset.project === 'cinepilot' && location.hash.startsWith('#case-cinepilot'))
      history.replaceState(history.state, '', caseHash('cinepilot'));
    updateFilmNote();
  }
  for (const button of reelButtons) button.addEventListener('click', () => selectReel(button.dataset.reel, true));
  for (const player of samples) {
    const cues = all('[data-start]', player.closest('.original-film'));
    function highlightCue() {
      const activeCue = cues.filter(b => +b.dataset.start <= player.currentTime).pop();
      for (const b of cues) b.setAttribute('aria-pressed', String(b === activeCue));
    }
    highlightCue();
    player.addEventListener('timeupdate', highlightCue);
    player.addEventListener('seeked', highlightCue);
    for (const b of cues) b.addEventListener('click', () => {
      const coffee = player.closest('.original-film').id === 'coffee-film';
      if (!coffee) player.pause();
      // Seek one frame past each boundary so that the new state is visible.
      player.currentTime = +b.dataset.start + (+b.dataset.start ? .05 : 0);
      if (coffee) player.play().catch(() => {});
    });
  }

  all('.case-teaser').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPreview($('#' + link.closest('[data-lab]').dataset.lab));
  }));
  draw(0);

  // Build the search index from the same cards and navigation labels.
  const entries = anchors.map((link, i) => ({
    name: link.textContent, type: '栏目 ' + (i + 1), keywords: link.hash,
    run() { link.click(); }
  })).concat(cards.map(card => ({
    name: $('h3', card).textContent,
    type: card.classList.contains('work') ? '作品' : '工具',
    keywords: [card.id, $('template', card)?.content.textContent || '', $('.meta', card).textContent, $('p', card).textContent, $('.source', card).pathname].join(' '),
    run() {
      if (card.hidden) filterWorks('all');
      $('.stage', card).focus({preventScroll: true});
      card.scrollIntoView({block: 'center', behavior: 'instant'});
      openPreview(card);
    }
  })));
  all('.record').forEach(record => entries.push({
    name: $('summary span:nth-child(3)', record).textContent,
    type: '设计笔记',
    keywords: record.textContent,
    run() {
      selectNote(notes.indexOf(record), true);
    }
  }));
  // Keep a single copy of each article, even when switching between two columns and an accordion.
  const notes = all('.record');
  const reader = $('#note-reader');
  const wideNotes = matchMedia('(min-width:901px)');
  const articles = notes.map(row => $('.note-copy',row));
  let noteIndex = 0;
  function selectNote(next, jump = false) {
    const wide = wideNotes.matches;
    noteIndex = (next + notes.length) % notes.length;
    notes.forEach((row, i) => {
      const on = noteIndex === i;
      const parent = wide && on ? reader : row;
      if (articles[i].parentElement !== parent) parent.append(articles[i]);
      row.open = on;
      $('summary', row).setAttribute('aria-controls', wide ? 'note-reader' : row.id);
    });
    reader.hidden = !wide;
    $('.notebook').classList.toggle('paired',wide);
    $('.note-nav span').textContent = '0' + (noteIndex + 1) + ' / 0' + notes.length;
    if (jump) {
      const summary = $('summary', notes[noteIndex]);
      summary.focus({preventScroll:true});
      (wide ? $('#notes') : notes[noteIndex]).scrollIntoView({block:'start',behavior:'instant'});
    }
    scheduleUpdate();
  }
  notes.forEach((row,i) => {
    $('summary',row).addEventListener('click', event => {
      if (!wideNotes.matches && row.open) return;
      event.preventDefault();
      selectNote(i, !wideNotes.matches);
    });
    $('summary',row).addEventListener('keydown', e => {
      if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      selectNote(i + (e.key === 'ArrowDown' ? 1 : -1),true);
    });
    const link = $('.open-note-case',row);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const [id, clip] = link.hash.substring(6).split('/');
      if (clip) selectReel(clip,false);
      openPreview($('#' + id));
    });
  });
  all('.note-nav button').forEach((button,i) => button.addEventListener('click', () => selectNote(noteIndex + (i ? 1 : -1), !wideNotes.matches)));
  wideNotes.addEventListener('change', () => selectNote(noteIndex));
  selectNote(0);

  let options = [];
  let active = 0;
  function highlight(i) {
    if (!options.length) return;
    active = (i + options.length) % options.length;
    options.forEach((button, j) => button.toggleAttribute('data-active', j === active));
    query.setAttribute('aria-activedescendant', options[active].id);
    options[active].scrollIntoView({block: 'nearest', behavior: 'instant'});
  }
  function renderOptions() {
    const term = query.value.trim().toLowerCase();
    results.replaceChildren();
    query.removeAttribute('aria-activedescendant');
    options = entries.filter(entry =>
      (entry.name + ' ' + entry.type + ' ' + entry.keywords).toLowerCase().includes(term)
    ).map((entry, i) => {
      const option = document.createElement('button');
      option.id = 'option-' + i;
      option.textContent = entry.name;
      const label = document.createElement('small');
      label.textContent = entry.type;
      option.append(label);
      option.addEventListener('click', () => { palette.close(); entry.run(); });
      results.append(option);
      return option;
    });
    if (options.length) highlight(0);
    else {
      const empty = document.createElement('p');
      empty.setAttribute('role', 'status');
      empty.textContent = '没找到匹配项。试试「视频」「游戏」或「助手」。';
      results.append(empty);
    }
  }
  function launch() {
    showMenu(false);
    stop();
    query.value = '';
    palette.showModal();
    query.focus();
    renderOptions();
  }
  query.setAttribute('aria-controls', 'results');
  search.addEventListener('click', launch);
  $('#shortcuts').addEventListener('click', launch);
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd', search).textContent = 'Ctrl K';
  query.addEventListener('input', renderOptions);
  query.addEventListener('keydown', event => {
    if (event.isComposing || !options.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      options[active].click();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      highlight(active + (event.key === 'ArrowUp' ? -1 : 1));
    }
  });
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.defaultPrevented || event.altKey) return;
    if (!form.hidden && event.key === 'Escape' && field.getClientRects().length && !palette.open && (!preview.open || preview.contains(field))) {
      event.preventDefault();
      endEdit(false);
      return;
    }
    if (event.target.matches('input:not([type=range]),textarea,[contenteditable],video')) return;
    if (event.key === 'Escape' && nav.classList.contains('shown')) {
      showMenu(false);
      menu.focus();
      return;
    }
    if (preview.open) {
      if (event.target.closest('video, .strips, .track, input')) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        renderSlide(event.key === 'ArrowLeft' ? -1 : 1);
        if (document.activeElement === document.body || document.activeElement.hidden)
          $('.close-dialog', preview).focus({preventScroll:true});
      }
      return;
    }
    if (palette.open) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      launch();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.repeat) return;
    if (event.key === '/') {
      event.preventDefault();
      launch();
    } else if (/^[1-5]$/.test(event.key)) anchors[Number(event.key) - 1].click();
    else if (event.key.toLowerCase() === 'd') theme.click();
  });
  function copyLink(button, getURL, fallbackLabel) {
    const label = $('span', button);
    const promptText = label.textContent;
    let reset;
    button.addEventListener('click', async () => {
      const url = getURL();
      try {
        await navigator.clipboard.writeText(url);
        label.textContent = '已复制';
        clearTimeout(reset);
        reset = setTimeout(() => { label.textContent = promptText; }, 2200);
      } catch {
        window.prompt(fallbackLabel, url);
      }
    });
  }
  copyLink($('#copy'), () => $('.controls a').href, '复制 GitHub 主页链接');
  copyLink($('#share-case'), () => {
    const link = new URL(location.pathname, location.origin);
    link.hash = caseHash(slides[index].id);
    return link.href;
  }, '复制当前项目链接');
  document.addEventListener('toggle', e => {
    if (e.target.matches('.record')) scheduleUpdate();
  }, true);
  root.classList.add('ready');
  updateSection();

  // A project link from the GitHub profile opens the relevant case directly.
  function showLinkedCase() {
    if (!location.hash.startsWith('#case-')) {
      if (preview.open) preview.close();
      return;
    }
    const [hash, sample] = location.hash.split('/');
    const prior = $('#prior-case').content.firstElementChild;
    if (hash === '#case-' + prior.id) {
      slides = [prior];
      index = 0;
      renderSlide(0);
      if (!preview.open) preview.showModal();
      $('.close-dialog', preview).focus({preventScroll:true});
      return;
    }
    const chosen = cards.find(item => '#case-' + item.id === hash);
    if (chosen?.id === 'cinepilot') selectReel(['coffee','window'].includes(sample) ? sample : 'train', false);
    if (!chosen) return;
    if (chosen.hidden) filterWorks('all');
    ($('.study', chosen) || $('.stage', chosen)).focus({preventScroll: true});
    chosen.scrollIntoView({block: 'center', behavior: 'instant'});
    openPreview(chosen);
  }
  preview.addEventListener('close', () => {
    if (!preview.open && location.hash.startsWith('#case-')) {
      if (history.state?.fromPortfolio) return history.back();
      const parent = slides[index]?.classList.contains('tool') ? '#tools' : '#works';
      history.replaceState(null, '', parent);
      (slides[index]?.isConnected ? slides[index] : $(parent))?.scrollIntoView({block: 'center', behavior: 'instant'});
    }
  });
  addEventListener('hashchange', showLinkedCase);
  showLinkedCase();
})();
