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
    const tour = $('#demo-dialog .tour-image');
    const image = tour || $('.stage img', card);
    const interactive = which === 'story';
    stop();
    $('#demo-dialog').hidden = !interactive;
    $('#original').hidden = $('#full-size').hidden = interactive;
    if (!interactive) {
      const canvas = which === 'canvas.png';
      $('#screen').src = canvas ? 'assets/canvas.png' : image.dataset.screen || image.getAttribute('src');
      $('#screen').alt = canvas ? 'CinePilot · 节点画布' : image.dataset.alt || image.alt;
      $('#original').href = $('#full-size').href = canvas ? 'assets/canvas.png' : tour ? tour.src : $('.stage', card).getAttribute('href');
    }
    for (const button of shots) button.setAttribute('aria-pressed', String(which === button.dataset.shot));
  }
  function prepareMedia(card) {
    const active = labs.has(card.id);
    const movie = card.id === 'cinepilot';
    $('#switcher').hidden = !active;
    shots[0].textContent = movie ? '交互演示' : '实机导览';
    shots[1].textContent = movie ? '剪辑时间轴' : '完整截图';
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
  const prompts = [
    '画面已经交代了地点。试着只留下赶上车时的那口气。',
    '让熟悉的座位暗示一段往事，试试不直接写旅行包。',
    '把视线移到窗外，用白帆的变化写出列车在前进。',
    '远景留给观众。试试用一句话，暗示终点有人在等。'
  ];
  const tryLine = $('#try-line');
  function guideCaption(changed) {
    const editing = !form.hidden;
    const tip = editing ? '可直接改写，在画面上预览。点「完成」只保存这一镜。'
      : changed ? '改稿已保留。想对比原来的版本？' : prompts[frame];
    $('#shot-tip').textContent = '第' + '一二三四'[frame] + '镜 · ' + tip;
    $('#restore-line').hidden = editing || !changed;
    tryLine.hidden = editing;
    tryLine.textContent = !changed ? '试改字幕' : frame === film.length - 1 ? '回到首镜' : '下一镜';
  }
  $('#restore-line').addEventListener('click', () => undo.click());
  tryLine.addEventListener('click', () => {
    if (captions[frame] !== film[frame].dataset.caption) film[(frame + 1) % film.length].click();
    else {
      edit.click();
      $('#suggest').click();
    }
  });
  function drawCaption() {
    $('#subtitle').textContent = captions[frame];
    const changed = captions[frame] !== film[frame].dataset.caption;
    film[frame].classList.toggle('modified', changed);
    undo.hidden = !changed;
    guideCaption(changed);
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
    guideCaption();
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

  // Bounds are percentages of the unmodified project screenshot. A hotspot and
  // its text action always lead to the same step, including on narrow screens.
  const tours = {
    miobot: [
      { tab:0, src:'miobot', title:'桌面端 · 陪伴助手', box:[68.7,41,27.3,20], next:1, action:'看手机记忆',
        hint:'点击右侧「当前可用记忆」，在手机上核对这条偏好。',
        detail:'对话右侧列出接下来的安排和当前可用记忆。用户不用打断对话，就能检查助手正在使用哪些信息。' },
      { tab:1, src:'mobile-memory', title:'手机端 · 关于你的记忆', inset:21, next:2, action:'查看安排',
        hint:'“喜欢简短、自然的回答”这条偏好，仅陪伴助手可用。',
        detail:'记忆页显示当前助手和每条偏好的适用范围。“仅这位助手可用”说明其他助手还不能读取这条记录。' },
      { tab:2, src:'mobile-tasks', title:'手机端 · 我的安排', inset:37, next:3, action:'查看聊天',
        hint:'20:50 的整理任务待提醒，21:05 的喝水提醒已暂停。',
        detail:'两条安排都属于陪伴助手。暂停的提醒仍在列表中，可以直接核对状态，省去翻找聊天记录的步骤。' },
      { tab:3, src:'mobile-chat', title:'手机端 · 重新连接', inset:0, next:0, action:'回到桌面',
        hint:'切换页面再回来，可以继续看助手在后台完成的回复。',
        detail:'用户发完消息后离开了页面。重新连接时，已经完成的回复仍然出现在这条消息下面，保留了对话上下文。' }
    ],
    aipm: [
      { tab:0, src:'overview', title:'工作台 · 选择入口', box:[1,33.1,14.9,4.7], next:1, action:'进入产品开发',
        hint:'点击左侧「AI 产品开发」，或从上方切换到 Blueprint。',
        detail:'从同一个工作台可以进入产品开发或 Agent Blueprint。前者按阶段推进一个项目，后者把方案、检查与资料放在一起。' },
      { tab:1, src:'development', title:'产品开发 · 创建项目', box:[18.3,52.7,8.1,5.2], focus:[17,22,26,51], next:2, action:'看六个阶段',
        hint:'填入产品名和一句话需求后，就可以开始完整流程。点击蓝框查看示例。',
        detail:'先用一句话讲清产品做什么。这里展示创建入口，下一张是已建好的「访谈纪要助手」演示项目。' },
      { tab:1, src:'development-project', title:'访谈纪要助手 · PRD 体检', box:[32.8,74.7,22.7,6.7], focus:[17,34,47,55], next:1, action:'回到创建页',
        hint:'左侧列出六个阶段。放大查看文件和验收入口，或切换到 Blueprint。',
        detail:'这个项目停在第 0 阶段。完成 PRD 体检后，后面还有技术选型、后端 MVP、正式前端、上线部署和收尾。' },
      { tab:2, src:'blueprint', title:'Blueprint · 产品工作区', box:[30.7,14.2,8.3,5], focus:[17,8,40,37], next:4, action:'打开资料库',
        hint:'点「17 个组件与资料」，从产品方案切到项目文档。',
        detail:'工作区把产品循环、方案与检查、组件资料和原有运行记录分开。阅读资料时，仍然可以回到项目原来的任务。' },
      { tab:2, src:'blueprint-library', title:'Blueprint · 使用引导', box:[37.2,41,58.5,24.5], next:3, action:'回到工作区',
        hint:'左侧是项目文件，右侧已打开《Agent Blueprint 使用引导》。',
        detail:'在「17 个组件与资料」里，用户能边查找文件边读文档。切换文件时，左侧的目录保留在原位。' }
    ],
    duskbell: [
      { tab:0, src:'live-praise', title:'第 2 夜 · 客人好评', box:[18,45,16,7], focus:[9,35,35,34], next:1, action:'翻开账本',
        hint:'上菜 1/1，满意度 95 分。点击客人的好评，看打烊时拿了多少奖金。',
        detail:'这一晚只有一份订单，已经送达。顾客在餐桌旁给出好评，右上角同步显示已上菜的份数和满意度。' },
      { tab:0, src:'perfect-result', title:'完美之夜 · 净赚 53', box:[16,39,34,37], next:0, action:'回到餐厅',
        hint:'营业收入 30，额外奖金 23。切到第 4 夜，对照同一栏的赔付。',
        detail:'95 分超过好评奖励门槛。这一夜没有损坏和赔付，账本里的收入和额外奖金合计为 53。' },
      { tab:1, src:'live-complaint', title:'第 4 夜 · 客人离席', box:[34.4,45.6,16,9], focus:[26,35,37,35], next:3, action:'翻开账本',
        hint:'上菜 0/1，满意度 0 分。点开客人的抱怨，核对漏单的代价。',
        detail:'这一晚客人等到离开也没有收到餐点。右上角的上菜数和桌边的抱怨一起说明了差评的原因。' },
      { tab:1, src:'failed-result', title:'差评赔付 · 净亏 39', box:[16,39,34,37], next:2, action:'回到餐厅',
        hint:'差评赔付 35，损坏支出 4。切到第 2 夜，可以直接对照两份账本。',
        detail:'这一夜没有营业收入。账本把损坏和差评赔付分开，玩家可以看到漏单对应的那一笔支出。' }
    ]
  };
  const tourControls = new Map();
  for (const [id, steps] of Object.entries(tours)) {
    const panel = labs.get(id);
    const tabs = all('[data-topic]', panel);
    const stage = $('.tour-stage', panel);
    const frame = $('.tour-frame', panel);
    const image = $('.tour-image', panel);
    const inset = $('.tour-inset', panel);
    const spot = $('.tour-spot', panel);
    const zoom = $('.tour-zoom', panel);
    const next = $('.tour-next', panel);
    let position = 0;

    function magnify(on) {
      stage.classList.toggle('magnified', on);
      zoom.setAttribute('aria-pressed', String(on));
      $('span', zoom).textContent = on ? '查看全图' : '放大细节';
    }
    function openStep(i) {
      position = i;
      const s = steps[i];
      const phone = s.inset !== undefined;
      magnify(false);
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(+tab.dataset.topic === s.tab));
      stage.classList.toggle('phone', phone);
      inset.hidden = !phone;
      zoom.hidden = phone;
      spot.hidden = phone;
      image.src = s.src === 'miobot' ? 'assets/miobot.webp' : 'assets/tours/' + s.src + '.webp';
      image.alt = s.title + ' · 实机截图';
      if (phone) {
        $('img', inset).src = image.src;
        inset.style.setProperty('--shift', '-' + s.inset + '%');
      }
      const [x,y,w,h] = s.box || [0,0,100,100];
      Object.assign(spot.style,{left:x+'%', top:y+'%', width:w+'%',height:h+'%'});
      spot.classList.toggle('edge', x + w > 90);
      const [fx,fy,fw,fh] = s.focus || [x,y,w,h];
      const scale = Math.min(3.65, 90 / Math.max(fw,fh));
      // Clamp the transform to keep the original frame under the whole viewport.
      function offset(center) { return Math.max(100 - scale*100, Math.min(0, 50 - scale*center)) + '%'; }
      frame.style.setProperty('--focus', 'translate(' + offset(fx+fw/2) + ',' + offset(fy+fh/2) + ') scale(' + scale + ')');
      const back = s.next < i;
      spot.setAttribute('aria-label', '图中操作 · ' + (back ? '切换局部放大' : s.action));
      $('use',spot).setAttribute('href', back ? '#i-expand' : '#i-arrow');
      $('use',next).setAttribute('href', back ? '#i-restart' : '#i-arrow');
      $('.tour-title span', panel).textContent = '0' + (i+1) + ' / 0' + steps.length;
      $('.tour-title strong', panel).textContent = s.title;
      $('.tour-copy p', panel).textContent = s.hint;
      $('span', next).textContent = s.action;
      explain(panel,s.detail);
    }
    for (const tab of tabs) tab.addEventListener('click', () => {
      // Keep the same view (service or ledger) when comparing two nights.
      const first = steps.findIndex(s => s.tab === +tab.dataset.topic);
      openStep(first + (id === 'duskbell' ? position % 2 : 0));
    });
    zoom.addEventListener('click', () => magnify(!stage.classList.contains('magnified')));
    next.addEventListener('click', () => openStep(steps[position].next));
    spot.addEventListener('click', () => {
      const dest = steps[position].next;
      if (dest < position) zoom.click();
      else {
        const refocus = document.activeElement === spot;
        openStep(dest);
        if (refocus && spot.hidden) next.focus({preventScroll:true});
      }
    });
    tourControls.set(id,openStep);
    openStep(0);
  }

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
    $('#description .rewrite').textContent = reel === 'window'
      ? '点时间标记，对照字幕出现前、显示时和消失后的画面。字幕从第 0.5 秒显示到第 4 秒，片头和片尾都给画面留了空间。'
      : film[frame].dataset.note;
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
      player.pause();
      // Seek one frame past each boundary so that the new state is visible.
      player.currentTime = +b.dataset.start + (+b.dataset.start ? .05 : 0);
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
      if (tourControls.has(id)) tourControls.get(id)({miobot:1, aipm:2, duskbell:3}[id]);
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
    if (chosen?.id === 'cinepilot') selectReel(sample === 'window' ? sample : 'train', false);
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
