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
  let pauseCooking;
  function showMedia(which) {
    const card = slides[index];
    const panel = labs.get(card.id);
    const interactive = which !== 'screen';
    stop();
    if (panel?.classList.contains('experience')) {
      switchPractice(panel,which);
      const title = $('#description .context-title');
      if (title) title.textContent = which==='story' ? '操作提示' : '画面解读';
    }
    $('#demo-dialog').hidden = !interactive;
    $('#original').hidden = $('#full-size').hidden = interactive;
    if (!interactive) {
      const tour = $('#demo-dialog .tour-image');
      const image = tour || $('.stage img',card);
      $('#screen').src = image.dataset.screen || image.src;
      $('#screen').alt = image.alt;
      $('#original').href = $('#full-size').href = tour ? tour.src : $('.stage',card).getAttribute('href');
    }
    for (const button of shots) button.setAttribute('aria-pressed',String(which===button.dataset.shot));
  }
  function prepareMedia(card) {
    const active = labs.has(card.id);
    $('#switcher').hidden = !active || card.id==='cinepilot';
    attachDemo(card.id);
    showMedia(active ? 'story' : 'screen');
    if (card.id==='cinepilot') updateFilmNote();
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
    pauseCooking?.();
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
  function explain(panel,message,mode='tour') {
    const key = panel.dataset.lab + '/' + mode;
    if (explanations.get(key)===message) return;
    explanations.set(key,message);
    if (dialogHost.contains(panel) && panel.dataset.mode===mode) {
      const line = $('#description .decision');
      if (line) line.textContent = message;
    }
  }
  function switchPractice(panel,which) {
    const story = which==='story';
    panel.dataset.mode = story ? 'story' : 'tour';
    $('.hands',panel).hidden = !story;
    $('.lab',panel).hidden = story;
    const line = $('#description .decision');
    if (line && dialogHost.contains(panel)) line.textContent = explanations.get(panel.dataset.lab+'/'+panel.dataset.mode);
  }
  function releaseDemo() {
    const active = dialogHost.firstElementChild;
    if (!active) return;
    stop();
    active.hidden = active.dataset.lab !== current;
    home.append(active);
    if (active.classList.contains('experience')) switchPractice(active,'story');
    home.style.minHeight = '';
  }
  function attachDemo(id) {
    releaseDemo();
    const active = labs.get(id);
    if (!active) return;
    if (current === id) home.style.minHeight = home.offsetHeight + 'px';
    dialogHost.append(active);
    active.hidden = false;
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
    openStep(0);
  }

  // Each exercise lives in one DOM subtree. Opening the case keeps the same
  // draft, edits or cooking progress that the visitor started on the homepage.
  function setupPractice(id, init) {
    const panel = labs.get(id);
    const box = $('.hands', panel);
    const {reset,pause} = init(box, (tip, detail) => {
      const line = $('.practice-tip',box);
      if (line.textContent!==tip) line.textContent = tip;
      explain(panel,detail,'story');
    });
    $('.practice-reset',box).addEventListener('click',reset);
    if (pause) pauseCooking = pause;
    reset();
  }

  // An intentionally small, local subset of MioBot's one-time reminder flow.
  // Use UTC arithmetic on a shifted clock so a visitor's timezone never changes
  // the Shanghai calendar day or the date/time form values.
  function setupReminder(box, guide) {
    const chat = $('.mio-chat',box);
    const composer = $('.mio-compose',box);
    const field = $('input',composer);
    const options = $('.mio-options',box);
    const plan = $('.mio-plan',box);
    const ticket = $('.mio-ticket',box);
    const edit = $('.mio-adjust',box);
    const date = $('[type=date]',edit);
    const time = $('[type=time]',edit);
    const examples = ['明天提醒我整理访谈纪要','两分钟后提醒我喝水','每天提醒我开会'];
    const now = () => Date.now() + 8 * 3600000;
    const day = n => new Date(n).toISOString().slice(0,10);
    const clock = n => new Date(n).toISOString().slice(11,16);
    const dayName = n => day(n) === day(now()) ? '今天' : day(n) === day(now()+86400000) ? '明天' : day(n);
    let pending, task;

    function message(content, mine=false) {
      const bubble = document.createElement('p');
      if (mine) bubble.className = 'mine';
      bubble.textContent = content;
      chat.appendChild(bubble);
      while (chat.children.length>4) chat.firstElementChild.remove();
      chat.scrollTop = chat.scrollHeight;
    }
    function suggest(choices) {
      options.replaceChildren();
      for (const [label,text] of choices) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = label;
        chip.addEventListener('click', () => {
          if (pending) send(text);
          else {
            field.value = text;
            field.focus({preventScroll:true});
            guide('点发送试试，也可以自己改写这条消息。','对比“明天”“两分钟后”和“每天”三种说法，看助手如何区分时间不完整、一次性提醒和重复请求。');
          }
        });
        options.appendChild(chip);
      }
    }
    function reset() {
      pending = task = null;
      chat.replaceChildren();
      composer.hidden = false;
      edit.hidden = plan.hidden = true;
      field.value = examples[0];
      field.placeholder = '输入一条提醒…';
      suggest([['缺少时间',examples[0]],['两分钟后',examples[1]],['重复提醒',examples[2]]]);
      message('要我什么时候提醒你，做什么事？');
      guide('发送预填的消息，看看没写具体时间时，助手会怎么做。','先试一条时间不完整的指令，再试“两分钟后”。前者需要追问，后者可以直接进入安排。');
    }
    function showTask(status, reply) {
      task.status = status;
      if (reply) message(reply);
      composer.hidden = edit.hidden = true;
      plan.hidden = false;
      const ended = ['已取消','已送达'].includes(status);
      const paused = status === '已暂停';
      ticket.dataset.state = status;
      $('strong',ticket).textContent = dayName(task.at)+' '+clock(task.at);
      $('small',ticket).textContent = status;
      $('p',ticket).textContent = task.body;
      $('[data-controls]',box).hidden = ended;
      $('[data-ended]',box).hidden = !ended;
      $('[data-op=undo]',box).hidden = status!=='已取消';
      $('[data-op=pause]',box).textContent = paused ? '恢复' : '暂停';
      $('[data-op=preview]',box).disabled = paused;
      if (paused) guide('已暂停。恢复后再模拟到点，或改到另一个时间。','暂停会保留提醒内容和时间，但阻止发送。只有主动恢复或重新确认之后，提醒才会生效。');
      else if (ended) guide(status==='已送达' ? '已模拟送达。再试试每天重复的提醒。' : '已取消这条提醒。可撤销这次操作。','这里只在当前页面显示操作结果，不向系统、日历或其他设备发送通知。');
      else guide('试试改时间或暂停提醒，也可以模拟到点看消息。','时间和内容都明确后，提醒才进入安排。修改时间需要再次确认，关闭编辑会保留原时间。');
    }
    function ask(text,why) {
      message(text);
      guide(why,'一次性提醒只接受明确时间。无法识别时保留问题供用户补充，避免把模糊说法变成错误的定时任务。');
    }
    function send(raw) {
      const input = raw.trim();
      if (!input) return;
      message(input,true);
      field.value = '';
      if (/每[日天周月晚早]|工作日|重复|每隔|循环/.test(input)) {
        ask('我现在只支持一次性提醒。可以改成“明天上午 9 点提醒我开会”。','这条没有创建。试试指定一天和具体时刻。');
        return;
      }
      const parts = input.match(/^(.*?)(?:提醒我|叫我|通知我)(.+)$/);
      if (parts) {
        // “提醒我明天九点开会” and “明天九点提醒我开会” both carry a time.
        if (!parts[1].trim()) {
          const after = parts[2].trim().match(/^((?:今天|明天|后天|今早|明早|今晚|明晚)?(?:上午|下午|中午|早上|晚上)?\s*(?:[0-9]{1,2}[:：][0-9]{2}|[一二两三四五六七八九十0-9]{1,2}点(?:半|[0-9]{1,2}分)?|[一二两三五十0-9]{1,4}(?:分钟|小时)后)|明天|后天|今天)[，,\s]*(.+)$/);
          if (after) { parts[1]=after[1]; parts[2]=after[2]; }
        }
        pending = {body:parts[2].replace(/[。！!]+$/,'').trim(), offset:0};
      }
      if (!pending || !pending.body) {
        ask('试试“明天 9:00 提醒我整理纪要”。','用“时间 + 提醒我 + 内容”给助手发消息。');
        return;
      }
      const when = (parts ? parts[1] : input).replace(/\s+/g,'').replace(/[，。！,!吧]+$/,'').replace(/^(请|麻烦|帮我|请你)+/,'');
      if (when.includes('后天')) pending.offset=2;
      else if (/明[天早晚]/.test(when)) pending.offset=1;
      else if (/今[天早晚]/.test(when)) pending.offset=0;
      const delay = when.match(/^([0-9]{1,4}|一|两|二|三|五|十)(分钟|小时)后$/);
      const stamp = when.match(/^(?:今天|明天|后天|今|明)?(上午|下午|早上|早|晚|晚上|中午)?([0-9]{1,2}|[一二两三四五六七八九十]|十一|十二)(?:[:：]([0-9]{2})|点(半|[0-9]{1,2}分?)?)$/);
      const number = v => ({一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10,十一:11,十二:12}[v] ?? Number(v));
      let at;
      if (delay && number(delay[1])>0) at=now()+number(delay[1])*(delay[2]==='分钟'?60000:3600000);
      if (stamp) {
        let hour = number(stamp[2]);
        const minute = stamp[4]==='半' ? 30 : Number((stamp[3]||stamp[4]||'0').replace('分',''));
        if (/下午|晚|中午/.test(stamp[1]) && hour<12) hour+=12;
        if (hour<24 && minute<60) at = Date.parse(day(now())+'T00:00:00Z')+pending.offset*86400000+(hour*60+minute)*60000;
      }
      if (!at || at<=now()) {
        const prefix = ['今天','明天','后天'][pending.offset];
        const choices = pending.offset ? ['09:00','14:30','20:50'] : ['明天 09:00','明天 14:30','明天 20:50'];
        suggest(choices.map(t=>[t,t]));
        field.placeholder = '补充时间，如明天 09:00';
        ask(at ? '这个时间已经过了。换个时间吧。' : (pending.offset ? prefix+'几点提醒你？' : '想让我哪天、几点提醒你？'),'选一个时间，或直接输入具体时刻。');
        return;
      }
      task = {body:pending.body,at};
      pending = null;
      showTask('待提醒','好的，这条已放进「我的安排」。');
    }
    composer.addEventListener('submit',event=>{event.preventDefault();send(field.value);});
    plan.addEventListener('click',event=>{
      switch (event.target.closest('[data-op]')?.dataset.op) {
        case 'edit':
          date.min=day(now()); date.value=day(task.at); time.value=clock(task.at);
          $('[data-controls]',box).hidden = true;
          edit.hidden=false;
          guide('选好日期和时间后确认。当前提醒在确认前保持不变。','修改时间时保留原记录。只有确认了新的日期和时间，才会更新任务。');
          break;
        case 'discard':showTask(task.status);break;
        case 'pause':showTask(task.status==='已暂停'?'待提醒':'已暂停');break;
        case 'preview':if(task.status==='待提醒') showTask('已送达','模拟提醒 · '+task.body);break;
        case 'cancel':task.previous=task.status;showTask('已取消');break;
        case 'undo':showTask(task.previous);break;
        case 'another':reset();break;
      }
    });
    edit.addEventListener('submit',event=>{
      event.preventDefault();
      const at = Date.parse(date.value+'T'+time.value+':00Z');
      if (!Number.isFinite(at)||at<=now()) {
        guide('请选择未来的时间。原提醒尚未更改。','不能把已过去的时间作为新的提醒时刻。');
        return;
      }
      task.at=at;
      showTask('待提醒','已改到'+dayName(at)+' '+clock(at)+'。');
    });
    return {reset};
  }

  function setupWorkbench(box, guide) {
    const options = {
      flag: {rule:'保留信息不全的待办，缺失的字段一律标记为“待确认”。',criteria:'导出两条待办。第二条的负责人和截止日显示“待确认”，不能沿用上一条的信息。'},
      hold: {rule:'仅导出信息完整的待办。缺少负责人或截止日的条目单独暂存。',criteria:'只导出小林的原型任务。登录页文案出现在待确认区，补齐信息后才能导出。'}
    };
    const decision = $('.pm-decide',box);
    const review = $('.pm-review',box);
    const done = $('.pm-done',box);
    const choices = all('[data-policy]',box);
    const checks = all('[type=checkbox]',box);
    const field = $('textarea',box);
    const action = name => $('[data-pm='+name+']',box);
    let policy, drafts, approved;
    function show(step) {
      decision.hidden=step!==0;
      review.hidden=step!==1;
      done.hidden=step!==2;
      $('.pm-rail',box).classList.toggle('advanced',step===2);
    }
    function choose(key) {
      policy = key;
      approved = null;
      checks.forEach(c=>c.checked=false);
      for(const b of choices) b.setAttribute('aria-pressed',String(b.dataset.policy===key));
      $('.pm-unknown',box).hidden=key==='hold';
      $('.pm-preview p',box).hidden=key!=='hold';
      for(const span of all('.pm-unknown span',box)) span.textContent=key ? '待确认' : '—';
      $('.pm-act small',box).textContent=key ? '预览已更新' : '1 项决策待确认';
      if (!key) guide('选一条处理规则，看看第二条待办会去哪。','原话里有两件事，但只有一条写了负责人和截止日。先明确怎么处理缺失信息，再验收需求文档。');
      else guide(key==='flag'?'两条都保留。可以对照另一种方案，或进入验收。':'只导出一条。另一条暂存，补齐后再处理。',options[key].rule);
    }
    function reset() { drafts = {}; show(0);choose(null); }
    for (const b of choices) b.addEventListener('click',()=>choose(b.dataset.policy));
    action('report').addEventListener('click',()=>{
      if (!policy) {
        guide('还差一个决定。请先选定第二条待办的处理规则。','仍有未解决的决策时，流程会停在 PRD 体检阶段。');
        choices[0].focus({preventScroll:true});
        return;
      }
      show(1);
      $('.pm-rule',box).textContent=options[policy].rule;
      field.value = drafts[policy] ?? options[policy].criteria;
      guide('可以改写验收标准。核对两项内容后，亲自确认。','选定的产品规则已写入需求草稿。改写后要重新确认标准，防止沿用旧版本的验收结果。');
    });
    function showReviewProgress() {
      const open = checks.filter(c=>!c.checked).length;
      const message = !field.value.trim() ? '请写下可以核对的验收标准。'
        : open ? '还有 '+open+' 项待核对。修改标准后，请重新确认。' : '两项已核对。确认后可以下载这份需求文档。';
      guide(message,'选定的规则和验收标准将一起写入本次 PRD。修改验收标准后，需要重新确认标准。');
    }
    for (const check of checks) check.addEventListener('change',showReviewProgress);
    field.addEventListener('input',()=>{
      drafts[policy]=field.value;
      checks[1].checked=false;
      showReviewProgress();
    });
    action('back').addEventListener('click',()=>{show(0);choose(policy);});
    action('approve').addEventListener('click',()=>{
      if (!field.value.trim()) {
        guide('请写下可以核对的验收标准。','没有可检查的标准，无法判断当前阶段是否通过。');
        field.focus({preventScroll:true});
        return;
      }
      const remaining = checks.filter(c=>!c.checked);
      if (remaining.length) {
        guide('还有 '+remaining.length+' 项未核对，确认后再进入下一阶段。','即使文档已经生成，流程也会等待你核对实际结果。');
        remaining[0].focus({preventScroll:true});
        return;
      }
      approved = {rule:options[policy].rule,criteria:field.value.trim()};
      $('.pm-result',box).textContent=approved.rule;
      $('.pm-criteria',box).textContent=approved.criteria;
      show(2);
      guide('已进入技术适配。可以下载刚刚确认的 PRD，或返回改稿。','本次验收只覆盖示例需求。返回修改会重新打开 PRD 体检，原先的勾选随之失效。');
    });
    action('revise').addEventListener('click',()=>{show(0);choose(policy);});
    action('download').addEventListener('click',()=>{
      if (!approved) return;
      const doc = ['# 访谈纪要助手 · PRD','作品集本地练习 · 已确认需求，下一阶段为技术适配。','## 目标','帮助访谈人员把原话整理成有负责人和截止日的待办。','## 输入示例',$('.pm-quote',box).textContent,'## 处理规则',approved.rule,'## 待办预览','- 交新版原型 · 小林 · 周五',policy==='hold'?'- 待确认区 · 修改登录页文案':'- 修改登录页文案 · 待确认 · 待确认','## 验收标准',approved.criteria.split(/\r?\n/).map(line=>'    '+line).join('\n')].join('\n\n');
      const file = URL.createObjectURL(new Blob([doc+'\n'],{type:'text/markdown;charset=utf-8'}));
      const anchor = document.createElement('a');
      anchor.href = file;
      anchor.download = '访谈纪要助手-PRD.md';
      box.append(anchor); anchor.click(); anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(file),30000);
    });
    return {reset};
  }

  // Single order on night 2, prepped perfectly, no upgrades, wages or damage.
  // Keep cooking/manual timing local. The game's ServiceVerdict judges and settles it.
  function setupKitchen(box,guide) {
    const scene = $('.grill-scene',box);
    const food = $('.grill-food',box);
    const plate = $('.grill-plate',box);
    const caption = $('.grill-caption',box);
    const slider = $('#roast-heat',box);
    const flip = $('[data-cook=flip]',box);
    const auto = $('[data-cook=heat]',box);
    const back = $('[data-cook=back]',box);
    const cook = $('.grill-cook',box);
    const serve = $('.grill-serve',box);
    const bill = $('.grill-bill',box);
    const times = all('[data-wait]',box);
    const qualityName = {perfect:'两面金黄',good:'烤熟了',poor:'火候欠佳'};
    const stage = value => value<30 ? '偏生' : value<48 ? '已熟' : value<=79 ? '金黄' : value<=105 ? '偏老' : '焦糊';
    let sides, face, wait, grade, last, raf=0;
    function pause() {
      cancelAnimationFrame(raf);
      raf=0;
      auto.textContent='自动升温';
    }
    function renderHeat() {
      const n = +slider.value;
      sides[face]=n;
      const desc = stage(n);
      $('.grill-cook strong',box).textContent = face?'第二面':'第一面';
      $('output',box).textContent=n+' · '+desc;
      slider.setAttribute('aria-valuetext',n+'，'+desc);
      food.children[1].style.opacity=Math.min(1,Math.max(0,(n-10)/50));
      food.children[2].style.opacity=Math.min(1,Math.max(0,(n-79)/28));
      caption.textContent=face?'第一面 '+sides[0]+' · '+stage(sides[0])+'　/　第二面 '+n+' · '+desc:'第一面 · '+desc;
      flip.textContent=face?'起锅':'翻面';
      back.hidden=!face;
      const verb=face?'起锅':'翻面';
      guide(n<48 ? '拖动滑块或自动升温，到金黄色区间再'+verb+'。' : n<=79?'火候正好，现在可以'+verb+'了。':'火候过了。拖回金黄区，或继续看客人如何评价。',face ? '两面都在 48 到 79 之间才算完美。哪怕只有一面烤焦，也会影响整份菜的评价。':'可以自己调火候，也可以按自动升温，趁指针进入金色区间时翻面。两面的火候会分别记录。');
    }
    function start() {
      pause();
      sides=[20,20]; face=0; slider.value=20;
      cook.hidden=food.hidden=false;
      plate.hidden=serve.hidden=bill.hidden=true;
      scene.classList.remove('plated');
      renderHeat();
    }
    function selectTime(seconds) {
      wait=seconds;
      for (const t of times) t.setAttribute('aria-pressed',String(Number(t.dataset.wait)===seconds));
      guide('选择上菜时间，再结账。等得越久，客人的耐心越少。','本次练习把客人的耐心设为 60 秒。等到一半时，小费减半。只剩四分之一时，客人不再给小费。');
    }
    function toServe(seconds) {
      pause();
      const low=Math.min(...sides), high=Math.max(...sides);
      grade=low>=48 && high<=79 ? 'perfect' : low>=30 && high<=105 ? 'good' : 'poor';
      serve.hidden=plate.hidden=false;
      cook.hidden=food.hidden=bill.hidden=true;
      scene.classList.add('plated');
      caption.textContent=qualityName[grade]+' · 两面火候 '+sides.join(' / ');
      selectTime(seconds);
    }
    function settle() {
      const ticket={recipe:'ribs',id:1,patron:2,status:'served',patience:60,time:60-wait,servedQuality:grade};
      const {text} = window.ServiceVerdict.rateTicket(ticket,{quality:grade});
      const base={perfect:6,good:2,poor:0}[grade];
      const tip=ticket.ratingMood==='furious'?0:ticket.ratingMood==='impatient'?Math.floor(base/2):base;
      const shift={tickets:[ticket],earnings:24+tip,damage:0};
      const result=window.ServiceVerdict.settle({day:2,coins:200+shift.earnings},shift);
      const net=result.netBeforeWages;
      const signed=value=>(value>0?'+':'')+value;
      serve.hidden=true;
      bill.hidden=false;
      caption.textContent='“'+text+'”';
      $('.grill-data strong',bill).textContent=result.label;
      $('.grill-data b',bill).textContent='满意度 '+result.score+' / 100';
      const cols=all('dd',bill);
      cols[1].textContent=signed(tip);
      all('dt',bill)[2].textContent=result.penalty?'赔付':'奖金';
      cols[2].textContent=signed(result.bonus-result.penalty);
      cols[3].textContent=signed(net);
      const delta=last==null?'':net===last?'和上次持平。':('比上次'+(net>last?'多赚 ':'少赚 ')+Math.abs(net-last)+'。');
      guide('净收益 '+net+' 铜钱。'+delta+'换个上菜时间再比一次。',qualityName[grade]+'，客人等了 '+wait+' 秒。'+(result.penalty?'满意度低于 60，账本扣除了差评赔付。':result.score>=80?'全单送达，满意度达到 80，获得额外奖金。':'达到 60 分的合格线，获得基础奖金。'));
      last=net;
    }
    slider.addEventListener('input',()=>{pause();renderHeat();});
    auto.addEventListener('click',()=>{
      if (raf) {pause();return;}
      const from=+slider.value>=120?0:+slider.value;
      const startTime=performance.now();
      auto.textContent='暂停升温';
      function advance(t) {
        if (document.hidden || !box.getClientRects().length || cook.hidden) {pause();return;}
        const n=Math.min(120,Math.floor(from+(t-startTime)*.016));
        if (n!==+slider.value) {slider.value=n;renderHeat();}
        if (n===120) pause();
        else raf=requestAnimationFrame(advance);
      }
      raf=requestAnimationFrame(advance);
    });
    flip.addEventListener('click',()=>{
      pause();
      if(sides[face]<23) {
        guide('这面还太生。拖动滑块至少到 23，金黄区从 48 开始。','和游戏一样，火候太低时要继续加热，不能直接翻面或起锅。');
        slider.focus({preventScroll:true});
        return;
      }
      if(face===1) {toServe(10);return;}
      face=1; slider.value=sides[1];renderHeat();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) food.animate([{scale:'1 1'},{scale:'1 .08',translate:'0 -35%'},{scale:'1 1'}],{duration:320});
      slider.focus({preventScroll:true});
    });
    back.addEventListener('click',()=>{pause();face=0;slider.value=sides[0];renderHeat();});
    for(const t of times) t.addEventListener('click',()=>selectTime(+t.dataset.wait));
    $('[data-cook=serve]',box).addEventListener('click',settle);
    $('[data-cook=compare]',box).addEventListener('click',()=>toServe(wait));
    for(const b of all('[data-cook=retry]',box)) b.addEventListener('click',start);
    return {reset(){last=null;start();},pause};
  }
  setupPractice('miobot',setupReminder);
  setupPractice('aipm',setupWorkbench);
  setupPractice('duskbell',setupKitchen);

  function updateFilmNote() {
    if (dialogHost.contains($('.studio'))) $('#description .rewrite').textContent = film[frame].dataset.note;
  }
  function caseHash(id) { return '#case-' + id; }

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
      const id = link.hash.substring(6);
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
      if (event.target.closest('.strips, .track, input, textarea')) return;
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
    const [hash] = location.hash.split('/');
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
