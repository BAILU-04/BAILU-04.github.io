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
    $('#switcher [data-shot=screen]').hidden = !!(which==='tour' && panel?.querySelector('.island-movie:not([hidden])'));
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
  for (const button of shots) button.addEventListener('click', () => {
    showMedia(button.dataset.shot);
    preview.scrollTop = 0;
    $('.detail', preview).scrollTop = 0;
  });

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
  const exportButton = $('#vtt');
  const captionFiles=$('#caption-files');
  function hideFiles(){
    captionFiles.hidden=true;
    exportButton.setAttribute('aria-expanded','false');
  }
  const reviewTrack=()=>caseTools.subtitleReview(captions.map((subtitle,i)=>({
    start:i*length/1000, version:{duration:length/1000,subtitle}
  })));
  exportButton.addEventListener('click',()=>{
    const result=reviewTrack();
    if(!result.count||result.issues.length){
      promptFilm(2,result.issues[0]||'请先填写至少一条字幕。','#edit');
      return;
    }
    captionFiles.hidden=false;
    exportButton.setAttribute('aria-expanded','true');
    $('#reading-speed').textContent='第 '+result.peakShot+' 镜最快 · '+result.peak+' 字/秒';
    promptFilm(0,'剪辑选 SRT，网页选 VTT。两份都沿用原时码。','[data-file=srt]');
    $('[data-file=srt]').focus({preventScroll:true});
  });
  $('#close-files').addEventListener('click',()=>{
    hideFiles();guideCaption();exportButton.focus({preventScroll:true});
  });
  for(const choice of all('#caption-files [data-file]')) choice.addEventListener('click',()=>{
    const format=choice.dataset.file,result=reviewTrack();
    if(!result[format])return;
    caseTools.downloadSubtitles(result[format],'海岸列车',format);
    promptFilm(0,'已生成 '+format.toUpperCase()+' · '+result.count+' 条字幕，保留原时码。','#close-files');
  });
  const undo = $('#undo');
  const end = Number(timeline.max);
  const length = end / film.length;
  let frame = -1;
  let clock = 0;
  let request = 0;
  let start;
  const filmGuide = createGuide('cinepilot', $('#train'));
  const keep = $('#keep-line');
  const suggest = $('#suggest');
  const playText = $('span',play);
  const shotNames = film.map(shot => shot.getAttribute('aria-label'));
  // A saved edit cues all four shots from zero. Seeking still plays from the
  // position chosen by the visitor, and pausing never loses that position.
  let review = ''; // queued, playing, finished, or ordinary playback
  let lastEdited = 0;
  let savedDraft = null;
  let selected = false;
  function changed(i) {
    return captions[i] !== film[i].dataset.caption;
  }
  function promptFilm(n,tip,selector) {
    filmGuide.step(n,selector);
    filmGuide.say(tip);
  }
  function guideCaption() {
    hideFiles();
    const shot = '第' + '一二三四'[frame] + '镜';
    const playing = Boolean(request);
    if (!form.hidden) {
      const draft = field.value.trim();
      const different = draft && draft !== captions[frame];
      keep.disabled = !different;
      const action='「'+suggest.textContent+'」';
      if (different) promptFilm(2, '满意就点「保留改稿」，也可以继续改。','#keep-line');
      else if (!draft) promptFilm(2,'请输入字幕，或点'+action+'。','#caption-input');
      else if (savedDraft!==null) promptFilm(2,'点'+action+'找回刚写的字幕。','#suggest');
      else promptFilm(2,'点'+action+'，或自己写一句。','#suggest');
      return;
    }
    exportButton.hidden = playing;
    undo.hidden = playing || !changed(frame);
    const wide = Boolean(review);
    playText.hidden = !wide;
    playText.textContent = !wide ? '' : playing ? '暂停' : review==='playing' ? '继续连播' : review==='finished' ? '重播四镜' : '连播四镜';
    play.title = playText.textContent || (playing?'暂停分镜':clock>=end?'重新播放分镜':'播放分镜');
    play.setAttribute('aria-label', play.title);
    $('use',play).setAttribute('href',playing?'#i-pause':'#i-play');
    if (review==='finished')
      promptFilm(0,'已播完。点「导出字幕」保存四镜改稿。', '#vtt');
    else if (review==='queued')
      promptFilm(3,'点「连播四镜」看'+shot+'的改稿。','#play');
    else if (review==='playing')
      promptFilm(3,playing?'正在连播，留意第'+'一二三四'[lastEdited]+'镜的新字幕。':'已暂停。点「继续连播」看完这段。','#play');
    else if (playing)
      promptFilm(1,'看到想改的画面，直接点「编辑字幕」。','#edit');
    else
      promptFilm(1,selected ? '点「编辑字幕」修改'+shot+'。' : '点「编辑字幕」，也可以先换一镜。','#edit');
  }
  function drawCaption() {
    $('#subtitle').textContent = captions[frame];
    const modified = changed(frame);
    film[frame].classList.toggle('modified', modified);
    film[frame].setAttribute('aria-label',shotNames[frame] + (modified ? ' · 已修改' : ''));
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
    if (!request) return;
    cancelAnimationFrame(request);
    request = 0;
    guideCaption();
  }
  function tick(t) {
    draw(t - start);
    if (clock < end) request = requestAnimationFrame(tick);
    else {
      if (review==='playing') review='finished';
      stop();
    }
  }
  play.addEventListener('click', () => {
    if (request) return stop();
    if (review==='queued' || review==='finished') {
      review='playing';
      draw(0);
    } else if (clock>=end) draw(0);
    start=performance.now()-clock;
    request=requestAnimationFrame(tick);
    guideCaption();
  });
  function seek(time, fromStrip=false) {
    stop();
    draw(time);
    selected=true;
    review=fromStrip && changed(frame) ? 'queued' : '';
    if (review) lastEdited=frame;
    guideCaption();
  }
  timeline.addEventListener('pointerdown', stop);
  timeline.addEventListener('input', () => seek(+timeline.value));
  timeline.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next=frame+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1);
    seek(Math.min(film.length-1,next)*length);
  });
  film.forEach((shot,i) => {
    shot.addEventListener('click', () => seek(i*length,true));
    shot.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      let next=(i+(event.key==='ArrowRight'?1:-1)+film.length)%film.length;
      if (event.key==='Home') next=0;
      if (event.key==='End') next=film.length-1;
      film[next].click();
      film[next].focus({preventScroll:true});
    });
  });
  function previewCaption() {
    const text = field.value.trim();
    $('#caption-count').textContent = field.value.length + ' / ' + field.maxLength;
    $('#subtitle').textContent = text;
    const original = text === film[frame].dataset.line;
    const canReturn = original && savedDraft !== null;
    suggest.dataset.action = original ? 'original' : 'sample';
    suggest.textContent = canReturn ? '回到草稿' : original ? '试用原句' : '试用改稿';
    $('#example-line').textContent = canReturn ? savedDraft : original ? film[frame].dataset.caption : film[frame].dataset.line;
    guideCaption();
  }
  edit.addEventListener('click', () => {
    stop();
    savedDraft=null;
    field.value=captions[frame];
    $('#editing-shot').textContent='0'+(frame+1);
    $('.edit-bar').inert=$('.strips').inert=true;
    form.hidden=false;
    previewCaption();
    // Let a touch visitor try the example without opening the keyboard.
    if (matchMedia('(pointer: coarse)').matches) suggest.focus({preventScroll:true});
    else {
      field.focus({preventScroll:true});
      field.select();
    }
  });
  function endEdit(save) {
    if (save) {
      captions[frame]=field.value.trim();
      selected=true;
      review=changed(frame)?'queued':'';
      lastEdited=frame;
    }
    form.hidden=true;
    $('.edit-bar').inert=$('.strips').inert=false;
    drawCaption();
    guideCaption();
    $('#edit-status').textContent=save?'当前分镜字幕已更新':'已取消修改';
    (save && review ? play : edit).focus({preventScroll:true});
  }
  field.addEventListener('input',()=>{
    savedDraft=null;
    previewCaption();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!keep.disabled) endEdit(true);
  });
  suggest.addEventListener('click', () => {
    const draft=field.value.trim();
    savedDraft=suggest.dataset.action==='sample' && draft && draft!==captions[frame] && draft!==film[frame].dataset.caption ? draft : null;
    field.value=$('#example-line').textContent;
    previewCaption();
    if (!keep.disabled) keep.focus({preventScroll:true});
  });
  $('#cancel').addEventListener('click', () => endEdit(false));
  undo.addEventListener('click', () => {
    captions[frame]=film[frame].dataset.caption;
    $('#edit-status').textContent='当前分镜字幕已恢复';
    review='';
    drawCaption();
    guideCaption();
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
    mosslume: [
      {tab:0,src:'house-site',title:'开工 · 木地板开始铺设',box:[38.5,17,12,10],next:1,action:'看建成的木屋',
       hint:'放大看伙伴脚下刚铺好的木地板，再对照完工的场景。',detail:'0.6.0 本地原型。使用预置建材的测试世界，记录了伙伴领取材料、移动和施工。'},
      {tab:1,src:'house-home',title:'完工 · 第一个家',box:[38,9,23,35],next:2,action:'看武器实录',
       hint:'点木屋查看细节。门、墙、床和地板全部放好后，伙伴才报告完工。',detail:'实机工单完成 65 次放置。中途暂停再继续，建房完成后只有一条共同经历。'},
      {tab:2,src:'house-home',movie:true,title:'战斗 · 武器动作实录',next:3,action:'看营地派工',
       hint:'原型里不同武器的出手动作。可拖动视频进度条或全屏查看。',detail:'0.5.2 武器动作测试录像，画面裁切到角色所在的营地。这里展示武器动作，不代表完整战斗关卡。'},
      {tab:3,src:'camp-receipt',title:'派工 · 核对送达数量',box:[49.5,23.5,24,16],next:0,action:'回到施工现场',
       hint:'回执记录的是搬运的 20 份面粉。回到试玩可切换「面包派工」。',detail:'0.6.1 实机记录。仓库原有 100 份面粉，搬走 20 份，余下 80 份用于后续面包制作。'}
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
    const movie = $('.island-movie', panel);
    if (movie) new IntersectionObserver(([e])=>{
      if (!e.isIntersecting) movie.pause();
      else if (!movie.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) movie.play().catch(()=>{});
    }).observe(movie);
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
      if (movie) {
        movie.hidden=!s.movie;
        frame.hidden=!!s.movie;
        if (!s.movie) movie.pause();
        if (preview.open && dialogHost.contains(panel)) $('#switcher [data-shot=screen]').hidden=!!s.movie;
      }
      const phone = s.inset !== undefined;
      magnify(false);
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(+tab.dataset.topic === s.tab));
      stage.classList.toggle('phone', phone);
      inset.hidden = !phone;
      zoom.hidden = phone || !!s.movie;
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
  function createGuide(id, box) {
    const tipLine = $(id==='mosslume'?'.bread-game .practice-tip':'.practice-tip',box);
    const stepCount = $(id==='mosslume'?'.bread-game .step-count':'.step-count',box);
    const locate = $('.locate',box);
    let targets = [], lastSelector;
    function step(n, selector) {
      if (id==='duskbell' && selector===lastSelector && box.dataset.step===String(n) && targets.length && targets.every(el=>box.contains(el))) return;
      lastSelector=selector;
      const next = all(selector,box);
      for (const el of targets) {
        if (!next.includes(el)) {
          el.classList.remove('is-next');
          el.removeAttribute('aria-describedby');
        }
      }
      targets = next;
      for (const el of next) {
        if (el.classList.contains('is-next')) continue;
        el.classList.add('is-next');
        el.setAttribute('aria-describedby',tipLine.id);
      }
      if (box.dataset.step!==String(n)) {
        box.dataset.step=String(n);
        stepCount.textContent=n ? n+' / 3' : '完成';
      }
    }
    locate.addEventListener('click',()=>{
      const target=targets.find(el=>!el.disabled && el.getClientRects().length);
      if(!target) return;
      target.focus({preventScroll:true});
      const bounds = target.getBoundingClientRect();
      const port = preview.open ? preview.getBoundingClientRect() : {top:0,bottom:innerHeight};
      if (bounds.top<port.top+75 || bounds.bottom>port.bottom-15) target.scrollIntoView({block:'center',behavior:'instant'});
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        target.animate([
          {outline:'2px solid var(--highlight)',outlineOffset:'1px'},
          {outline:'3px solid var(--highlight)',outlineOffset:'4px'},
          {outline:'2px solid var(--highlight)',outlineOffset:'1px'}
        ],{duration:540});
    });
    function say(tip) {
      if (tipLine.textContent===tip) return;
      const action=id==='cinepilot' && tip.match(/「[^」]+」/);
      if (!action) { tipLine.textContent=tip; return; }
      const label=document.createElement('strong');
      label.textContent=action[0];
      tipLine.replaceChildren(tip.slice(0,action.index),label,tip.slice(action.index+label.textContent.length));
    }
    return {say,step};
  }

  function setupPractice(id, init) {
    const panel = labs.get(id);
    const box = $('.hands', panel);
    const {say,step} = createGuide(id,box);
    const {reset,pause} = init(box, (tip, detail) => {
      say(tip);
      explain(panel,detail,'story');
    }, step);
    $('.practice-reset',box).addEventListener('click',reset);
    if (pause) pauseCooking = pause;
    reset();
  }

  // An intentionally small, local subset of MioBot's one-time reminder flow.
  // Use UTC arithmetic on a shifted clock so a visitor's timezone never changes
  // the Shanghai calendar day or the date/time form values.
  function setupReminder(box, guide, step) {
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

    const tabs=all('[data-mio]',box);
    const welcome=$('.mio-welcome',box);
    const alternate=$('.mio-alt',box);
    const jump=$('button',alternate);
    const receipt=$('.mio-receipt',box);
    const namePanel = $('.mio-name',box);
    const nameField = $('input',namePanel);
    const recall = $('.mio-recall',box);
    const saveName = $('.save-name',box);
    const askName = $('.ask-name',box);
    let records = [];
    function restartNames() {
      nameField.value='小满';
      records=[{memory:{assistantId:'daily',content:'以后叫我阿晴'},at:1}];
      recall.textContent='上一次聊天，你让我叫你「阿晴」。';
    }
    function namesGuide() {
      const saved = records.length>1 && nameField.value.trim()===caseTools.preferredName(records[0].memory.content);
      step(saved?2:1,saved?'.ask-name':'.save-name');
      guide(saved?'点「新对话」核对称呼。':'改一个称呼，再点「保存称呼」。','只在本页使用示例昵称。助手按时间和归属筛选当前称呼，旧记录仍可管理。');
    }
    namePanel.addEventListener('submit', e=>{
      e.preventDefault();
      const content='以后叫我'+nameField.value.trim();
      const name=caseTools.preferredName(content);
      if (!name) {
        guide('请填一个简短的示例昵称。','练习只处理明确、单一的称呼。');
        step(1,'.mio-name input');
        return;
      }
      records.unshift({memory:{assistantId:'daily',content},at:records.length+1});
      recall.textContent='已更新为「'+name+'」。试试换个对话。';
      namesGuide();
    });
    askName.addEventListener('click',()=>{
      const [record]=caseTools.activePreferences(records,'daily');
      const pendingName=nameField.value.trim()!==caseTools.preferredName(record.memory.content);
      recall.textContent='新对话 · '+caseTools.preferredName(record.memory.content)+'，今天想一起做什么？';
      step(pendingName?1:0,'.save-name');
      guide(pendingName?'仍用上次称呼。点「保存称呼」才会更新。':'已按最近一次设置称呼你。','练习只保留本次页面的状态。可以再次更正，或切回「聊天」体验一次性提醒。');
    });
    nameField.addEventListener('input',()=>{ step(1,'.save-name');guide('点「保存称呼」确认更改。','输入中的内容不参与回忆，保存后才会生效。'); });
    function switchTab(page) {
      namePanel.hidden=page!=='name';
      if (!namePanel.hidden) {
        for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.mio==='name'));
        chat.hidden=composer.hidden=plan.hidden=alternate.hidden=welcome.hidden=true;
        namesGuide();
        return;
      }
      const inbox = page==='chat';
      const showAlternate = inbox ? !!task : !task;
      for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.mio===page));
      chat.hidden=!inbox;
      composer.hidden=!inbox || !!task;
      plan.hidden=inbox || !task;
      alternate.hidden=!showAlternate;
      welcome.hidden=inbox && chat.childElementCount>1;
      $('strong',welcome).textContent = inbox ? '你好，今天想一起完成什么？' : '把小事交给我记着';
      $('p',welcome).textContent = inbox ? '聊聊想法，或交给我一件小事。' : '一次性提醒 · UTC+8';
      if (showAlternate) {
        $('p',alternate).textContent=inbox?'这条提醒已保存在「安排」里。':pending?'还差一个时间，补充后就能看到提醒。':'还没有安排。先告诉助手要提醒你什么。';
        jump.textContent=inbox?'查看安排':pending?'回去补时间':'去聊天设置';
        step(inbox?3:pending?2:1,'.mio-alt button');
        guide(inbox?'点「查看安排」，管理刚才的提醒。':'回到聊天，完成你的第一条提醒。','聊天记录保留原话，安排页显示提醒的最新时间和状态。');
      } else if (task) {
        showTask(task.status);
      } else if (pending) {
        step(2,'.mio-options button');
        guide('点选时间，或输入希望收到提醒的时刻。','助手已经知道了要提醒的事项，只追问缺失的时间。');
      } else {
        step(1,'.mio-command button');
        guide('点紫色箭头发送，也可以先改写消息。','先试一条时间不完整的指令，再试“两分钟后”。前者需要追问，后者可以直接进入安排。');
      }
      chat.scrollTop=chat.scrollHeight;
    }
    for(const tab of tabs) tab.addEventListener('click',()=>{
      if(tab.getAttribute('aria-pressed')!=='true') switchTab(tab.dataset.mio);
    });
    jump.addEventListener('click',()=>switchTab(task?'plan':'chat'));
    field.addEventListener('input',()=>{
      if (pending) step(2,field.value.trim()?'.mio-command button':'.mio-options button');
      else step(1,field.value.trim()?'.mio-command button':'.mio-command input');
    });

    function message(content, mine=false) {
      if (!chat.hidden) welcome.hidden=true;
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
            step(1,'.mio-command button');
            guide('点紫色箭头发送，看看助手怎么回应。','对比“明天”“两分钟后”和“每天”三种说法，看助手如何区分时间不完整、一次性提醒和重复请求。');
          }
        });
        options.appendChild(chip);
      }
    }
    function reset() {
      restartNames();
      pending = task = null;
      chat.replaceChildren();
      composer.hidden = false;
      edit.hidden = plan.hidden = true;
      field.value = examples[0];
      field.placeholder = '输入一条提醒…';
      suggest([['缺少时间',examples[0]],['两分钟后',examples[1]],['重复提醒',examples[2]]]);
      message('想设个提醒吗？告诉我时间和内容就好。');
      switchTab('chat');
    }
    function showTask(status, reply) {
      task.status = status;
      if (reply) message(reply);
      composer.hidden = edit.hidden = true;
      plan.hidden = false;
      const ended = ['已取消','已送达'].includes(status);
      const paused = status === '已暂停';
      ticket.dataset.state = status;
      $('[data-op=calendar]',box).hidden = status!=='待提醒';
      $('strong',ticket).textContent = dayName(task.at)+' '+clock(task.at);
      $('small',ticket).textContent = status;
      $('p',ticket).textContent = task.body;
      $('[data-controls]',box).hidden = ended;
      $('[data-ended]',box).hidden = !ended;
      $('[data-op=undo]',box).hidden = status!=='已取消';
      $('[data-op=pause]',box).textContent = paused ? '恢复' : '暂停';
      $('[data-op=preview]',box).disabled = paused;
      receipt.hidden=status!=='已送达';
      receipt.textContent=receipt.hidden?'':'模拟通知 · '+task.body;
      step(ended?0:3,paused?'[data-op=pause]':ended?(status==='已取消'?'[data-op=undo]':'[data-op=another]'):'[data-op=preview]');
      if (paused) guide('已暂停。点「恢复」后就能模拟到点。','暂停会保留提醒内容和时间，但阻止发送。只有主动恢复或重新确认之后，提醒才会生效。');
      else if (ended) guide(status==='已送达' ? '已模拟送达。点「再试一条」试试不同说法。' : '已取消这条提醒。可撤销这次操作。','这里只在当前页面显示操作结果，不向系统、日历或其他设备发送通知。');
      else guide('可以导出日历，或点「模拟到点」看通知。','只有待提醒的任务能导出 .ics 文件。导入日历后，改期和取消需要在日历里另行处理。');
    }
    function ask(text,why) {
      message(text);
      step(pending?2:1,pending?'.mio-options button':'.mio-command input');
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
        ask(at ? '这个时间已经过了。换个时间吧。' : (pending.offset ? prefix+'几点提醒你？' : '想让我哪天、几点提醒你？'),'点选下方时间，或输入具体时刻后发送。');
        return;
      }
      task = {id:crypto.randomUUID(),body:pending.body,at};
      pending = null;
      task.status='待提醒';
      message('好的，这条已放进「我的安排」。');
      switchTab('plan');
    }
    composer.addEventListener('submit',event=>{event.preventDefault();send(field.value);});
    plan.addEventListener('click',event=>{
      switch (event.target.closest('[data-op]')?.dataset.op) {
        case 'calendar': {
          if(!task||task.status!=='待提醒'||!edit.hidden)return;
          // The practice clock represents Beijing wall time as UTC. Restore the instant exactly once.
          const ok=caseTools.downloadCalendar({id:task.id,title:task.body,status:'pending',
            dueAt:new Date(task.at-8*3600000).toISOString()});
          if(ok) guide('已生成 .ics。打开文件才能导入日历。','文件只包含本次提醒。导入后，网页里的改期、暂停和取消不会同步到日历。');
          else guide('时间已过，请先改期。','只导出未来且处于待提醒状态的任务。');
          break;
        }
        case 'edit':
          $('[data-op=calendar]',box).hidden=true;
          date.min=day(now()); date.value=day(task.at); time.value=clock(task.at);
          $('[data-controls]',box).hidden = true;
          edit.hidden=false;
          step(3,'.mio-adjust input');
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
    edit.addEventListener('input',()=>step(3,'.mio-adjust .go'));
    edit.addEventListener('submit',event=>{
      event.preventDefault();
      const at = Date.parse(date.value+'T'+time.value+':00Z');
      if (!Number.isFinite(at)||at<=now()) {
        step(3,'.mio-adjust input');
        guide('请选择未来的时间。原提醒尚未更改。','不能把已过去的时间作为新的提醒时刻。');
        return;
      }
      task.at=at;
      showTask('待提醒','已改到'+dayName(at)+' '+clock(at)+'。');
    });
    return {reset};
  }

  function setupWorkbench(box, guide, step) {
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
    let policy, drafts, approved, previous, comparison;
    const signals=$('.pm-signal',box);
    function showSignals(){
      const baseline=previous?.criteria??options[policy].criteria;
      const list=caseTools.reviewSignals(baseline,field.value);
      if(previous&&previous.policy!==policy)list.unshift('处理规则已切换');
      signals.hidden=!list.length;
      signals.textContent=list.join(' · ');
      $('.pm-checks span',box).textContent=list.length?'已复核以上变化和验收标准':'验收标准符合我的要求';
    }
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
      step(key?2:1,key?'[data-pm=report]':'[data-policy]');
      action('report').setAttribute('aria-disabled',String(!key));
      if (!key) guide('先选一条规则，看看第二条待办会去哪。','原话里有两件事，但只有一条写了负责人和截止日。先明确怎么处理缺失信息，再验收需求文档。');
      else guide(key==='flag'?'两条都保留。核对预览后，点「验收当前阶段」。':'暂存了第二条。核对后，点「验收当前阶段」。',options[key].rule);
    }
    function reset() { previous=comparison=null; drafts = {}; show(0);choose(null); }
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
      showSignals();
      step(3,'.pm-checks input');
      guide('核对并勾选两项。验收标准可以改写。','选定的产品规则已写入需求草稿。改写后要重新确认标准，防止沿用旧版本的验收结果。');
    });
    function showReviewProgress() {
      const open = checks.filter(c=>!c.checked).length;
      const message = !field.value.trim() ? '请写下可以核对的验收标准。'
        : open ? '还有 '+open+' 项待核对。修改标准后，请重新确认。' : '两项已核对。确认后可以下载这份需求文档。';
      step(3, !field.value.trim()?'.pm-field textarea':open?'.pm-checks input:not(:checked)':'[data-pm=approve]');
      guide(message,'选定的规则和验收标准将一起写入本次 PRD。修改验收标准后，需要重新确认标准。');
    }
    for (const check of checks) check.addEventListener('change',showReviewProgress);
    field.addEventListener('input',()=>{
      drafts[policy]=field.value;
      showSignals();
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
        step(3,'.pm-checks input:not(:checked)');
        guide('还有 '+remaining.length+' 项未核对，确认后再进入下一阶段。','即使文档已经生成，流程也会等待你核对实际结果。');
        remaining[0].focus({preventScroll:true});
        return;
      }
      approved = caseTools.acceptCriteria(previous, policy, options[policy].rule, field.value);
      $('.pm-done h3',box).textContent='PRD 已确认 · V'+approved.revision;
      const changes=$('.changes',box);
      changes.hidden=!previous;
      changes.replaceChildren();
      if (previous) {
        changes.append(approved.ruleChanged?'处理规则已变。':'处理规则未变。');
        const different=approved.criteria!==previous.criteria;
        changes.append(different?'验收标准改动如下。':'验收标准未变。');
        if (different) {
          changes.append(document.createElement('br'));
          for (const {kind,text} of approved.delta) {
            const word=document.createElement(kind==='add'?'ins':kind==='remove'?'del':'span');
            word.textContent=text;
            changes.append(word);
          }
        }
      }
      comparison=previous;
      previous=approved;
      $('.pm-result',box).textContent=approved.rule;
      $('.pm-criteria',box).textContent=approved.criteria;
      show(2);
      step(0,'[data-pm=download]');
      guide('下载 PRD，或重新编辑并验收，对比两版。','本次验收只覆盖示例需求。返回修改会重新打开 PRD 体检，原先的勾选随之失效。');
    });
    action('revise').addEventListener('click',()=>{show(0);choose(policy);});
    action('download').addEventListener('click',()=>{
      if (!approved) return;
      const doc = ['# 访谈纪要助手 · PRD V'+approved.revision,'作品集本地练习 · 已确认需求，下一阶段为技术适配。','## 目标','帮助访谈人员把原话整理成有负责人和截止日的待办。','## 输入示例',$('.pm-quote',box).textContent,'## 处理规则',approved.rule,'## 待办预览','- 交新版原型 · 小林 · 周五',policy==='hold'?'- 待确认区 · 修改登录页文案':'- 修改登录页文案 · 待确认 · 待确认','## 验收标准',approved.criteria.split(/\r?\n/).map(line=>'    '+line).join('\n')].join('\n\n');
      const revisionNote=comparison?[
        '## 与 V'+comparison.revision+' 相比',
        approved.ruleChanged?'上一版处理规则\n\n'+comparison.rule:'处理规则未变。',
        approved.criteria===comparison.criteria?'验收标准未变。':'上一版验收标准\n\n'+comparison.criteria.split(/\r?\n/).map(line=>'    '+line).join('\n')
      ].join('\n\n'):'';
      const summary=signals.hidden?'':'\n\n## 已复核的关键变化\n\n'+signals.textContent;
      const exportDoc=(revisionNote?doc+'\n\n'+revisionNote:doc)+summary;
      const file = URL.createObjectURL(new Blob([exportDoc+'\n'],{type:'text/markdown;charset=utf-8'}));
      const anchor = document.createElement('a');
      anchor.href = file;
      anchor.download = '访谈纪要助手-PRD-V'+approved.revision+'.md';
      box.append(anchor); anchor.click(); anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(file),30000);
    });
    return {reset};
  }

  // Single order on night 2, prepped perfectly, no upgrades, wages or damage.
  // Keep cooking/manual timing local. The game's ServiceVerdict judges and settles it.
  function setupKitchen(box, guide, step) {
    // Stove effects and result badges from duskbell-tavern, game/cooking.js
    // and game/service-results.js. See assets/grill/LICENSE.txt.
    const heatPatterns = [
      [1,.65,.31],[.65,1,.31],[.31,.65,1],[.31,1,.65],[.65,.31,1],[1,.31,.65]
    ];
    function polygon(ctx, points, fill) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function stroke(ctx, points, paint, size = 1) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.strokeStyle = paint;
      ctx.lineWidth = size;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    const tableHearth = [[0,138],[15,121],[40,113],[64,117],[85,131],[105,166],[102,247],[86,246],[65,249],[53,258],[24,269],[0,276]];
    const burner = [[197,383],[221,382],[255,383],[273,385],[268,409],[256,413],[221,415],[198,409]];

    function flame(ctx, x, floor, width, height, time, seed) {
      const bend = Math.sin(time*8.2+seed)*.21 + Math.sin(time*13.7+seed)*.075;
      const peak = .87 + .12*Math.sin(time*9.7+seed) + .09*Math.sin(time*16.1+seed);
      ctx.save();
      ctx.translate(x,floor);
      ctx.scale(width,height);
      polygon(ctx,[[-.55,0],[-.68,-.22],[-.48,-.54],[-.21+bend,-.43],[bend,-peak],[.21+bend,-.68],
        [.34,-.45],[.47+bend,-.62],[.58,-.25],[.45,0]],"#ec801c");
      polygon(ctx,[[-.51,0],[-.55,-.24],[-.31,-.48],[-.16,-.30],[bend*.8,-peak*.91],
        [.19,-.51],[.21,-.33],[.42+bend*.5,-.51],[.44,-.20],[.32,0]],"#ffac26");
      polygon(ctx,[[-.33,0],[-.42,-.15],[-.21,-.35],[-.09,-.20],[bend*.52,-peak*.66],[.15,-.31],
        [.34,-.25],[.27,0]],"#ffdb64");
      ctx.restore();
    }

    function drawHearth(ctx, time) {
      const x=32,floor=273;
      const glow = .10 + .08*(1 + Math.sin(time*5.8)*Math.cos(time*2.7));
      const light = ctx.createRadialGradient(x,floor-42,3,x,floor-40,150);
      light.addColorStop(0,`rgba(255,166,48,${glow})`);
      light.addColorStop(.57,`rgba(240,87,23,${glow*.34})`);
      light.addColorStop(1,"rgba(230,69,22,0)");
      ctx.fillStyle=light;
      ctx.fillRect(0,floor-190,185,303);
      ctx.save();
      polygon(ctx,tableHearth,"#120f19");
      ctx.clip();
      const heat = ctx.createLinearGradient(0,floor-102,0,floor);
      heat.addColorStop(0,"#140e18");
      heat.addColorStop(1,"#462020");
      ctx.fillStyle=heat;
      ctx.fillRect(0,floor-180,190,195);
      flame(ctx,x-26,floor,41,91,time,2.7);
      flame(ctx,x+27,floor,40,101,time,4.2);
      flame(ctx,x+1,floor,55,133,time,1.1);
      for (let i=0;i<6;i++) {
        const life=(time*(.56+i*.047)+i*.173)%1;
        const px=x+(i-2.5)*9+Math.sin(time*4+i)*7+life*5;
        const py=floor-19-life*(97+i*8);
        ctx.globalAlpha=Math.sin(life*Math.PI)*.76;
        polygon(ctx,[[px,py-4],[px+2,py],[px-1,py+3],[px-2,py]],i%3===0?"#e98955":"#ffd280");
      }
      ctx.restore();

      ctx.save();
      polygon(ctx,burner,"#5b2620");
      ctx.clip();
      flame(ctx,231,414,29,31,time,1.6);
      flame(ctx,248,414,24,24,time,4.4);
      ctx.restore();
      polygon(ctx,[[304,271],[299,250],[329,230],[315,224],[308,214],[312,202],[338,192],
        [346,179],[354,190],[350,204],[327,213],[350,229],[346,243],[321,258],[316,274]],"#090a19");
      drawVapor(ctx,313,271,time,.60,3,21,66);
    }

    const grillLanes = [
      {x:513,y:309,width:223},{x:512,y:330,width:258},{x:512,y:353,width:242}
    ];

    function grillTemperature(time) {
      return heatPatterns[Math.floor(time/1550)%heatPatterns.length];
    }

    function drawGrate(ctx, time, lane) {
      const temperatures=grillTemperature(time);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(512,330,140,44,0,0,Math.PI*2);
      ctx.clip();
      polygon(ctx,[[364,276],[659,276],[659,374],[364,374]],"#20141a");
      for(let i=0;i<grillLanes.length;i++) {
        const {x,y,width}=grillLanes[i];
        const temperature=temperatures[i];
        const glow=temperature===1?"#ffa13c":temperature>.5?"#e4bd7d":"#8cabac";
        const core=temperature===1?"#8d421e":temperature>.5?"#604128":"#354147";
        const left=x-width/2-16,right=x+width/2+16;
        const fill=ctx.createLinearGradient(x,y-12,x,y+12);
        fill.addColorStop(0,"#251a22");
        fill.addColorStop(.54,core);
        fill.addColorStop(1,"#20171e");
        ctx.fillStyle=fill;
        ctx.fillRect(left,y-12,right-left,24);
        for(const offset of [-7,0,7]){
          stroke(ctx,[[left,y+offset],[right,y+offset]],"#1a161b",4);
          stroke(ctx,[[left,y+offset-1],[right,y+offset-1]],glow,1.65);
        }
        if(i===lane){
          stroke(ctx,[[left,y-10],[right,y-10]],"#ffe6a4",2);
          stroke(ctx,[[left,y+10],[right,y+10]],"#ffe6a4",2);
        }
      }
      ctx.restore();
    }

    function drawVapor(ctx, x, y, time, intensity, count, spread, height) {
      ctx.save();
      for (let i=0;i<count;i++) {
        const life=(time*(.45+i*.039) + i*.231)%1;
        const start=x+((i*.618+.53)%1-.5)*spread;
        const bend=Math.sin(time*2.4+i)*13;
        const px=start+life*(17+bend);
        const py=y-life*height;
        const size=2+9*life;
        ctx.globalAlpha=Math.sin(life*Math.PI)*intensity*.63;
        polygon(ctx,[[px-1,py+size],[px+size,py+1],[px-.9*size,py-4],
          [px-1.1*size,py-9],[px+.6*size,py-17],[px+.4*size,py-10],[px+1.4*size,py-3],
          [px+1.6*size,py+2],[px+4,py+size]],"#e8bd9c");
        ctx.globalAlpha*=.45;
        polygon(ctx,[[px-1,py+size],[px+size,py+1],[px-.8*size,py-4],[px+.15*size,py],[px+1.25*size,py+3]],"#ffe4b9");
      }
      ctx.restore();
    }

    function emblem(kind){
      const center=kind==="failed"?'<path fill="#e4a18b" d="m42 28 18 18 18-18 6 6-18 18 18 18-6 6-18-18-18 18-6-6 18-18-18-18Z"/>':
        kind==="perfect"?'<path fill="#f8d58e" d="m26 42 17 9 17-27 17 27 17-9-8 37H34Z"/><path fill="#ffe6b0" d="m42 88 18-5 18 5-18 10Z"/>':
        '<path fill="#f0cf8a" d="m60 24 12 24 27 4-20 19 5 27-24-13-24 13 5-27-20-19 27-4Z"/>';
      return `<svg viewBox="0 0 120 124" aria-hidden="true"><path fill="#170e1d" stroke="#b7815c" stroke-width="2" d="m60 4 45 19-5 65-40 31-40-31-5-65Z"/><path fill="${kind==="failed"?"#6c2c40":"#6f4435"}" d="m60 11 37 17-4 55-33 27-33-27-4-55Z"/><path fill="#281726" d="m60 20 28 12-3 47-25 21-25-21-3-47Z"/>${center}</svg>`;
    }

    const canvas=$('.grill-fire',box);
    const stove=canvas.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function drawStove(heat) {
      if(!stove) return;
      const ms=reduced.matches ? 0 : performance.now();
      stove.clearRect(0,0,canvas.width,canvas.height);
      drawHearth(stove,ms/1000);
      drawGrate(stove,ms,1);
      if(heat>30) drawVapor(stove,509,296,ms/1000,heat/160,6,124,100);
    }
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
      const golden = n>=48 && n<=79;
      box.dataset.window=String(golden);
      drawStove(n);
      step(face+1,golden?'[data-cook=flip]':'#roast-heat');
      $('.grill-cook strong',box).textContent = face?'第二面':'第一面';
      $('output',box).textContent=n+' · '+desc;
      slider.setAttribute('aria-valuetext',n+'，'+desc);
      food.children[1].style.opacity=Math.min(1,Math.max(0,(n-10)/50));
      food.children[2].style.opacity=Math.min(1,Math.max(0,(n-79)/28));
      caption.textContent=face?'第一面 '+sides[0]+' · '+stage(sides[0])+'　/　第二面 '+n+' · '+desc:'第一面 · '+desc;
      flip.textContent=face?'起锅':'翻面';
      back.hidden=!face;
      const verb=face?'起锅':'翻面';
      guide(n<48 ? '拖到金黄区（48–79），再点「'+verb+'」。' : n<=79?'火候正好！现在点「'+verb+'」。':'火候过了，往左拖回金黄区。',face ? '两面都在 48 到 79 之间才算完美。哪怕只有一面烤焦，也会影响整份菜的评价。':'可以自己调火候，也可以按自动升温，趁指针进入金色区间时翻面。两面的火候会分别记录。');
    }
    function start() {
      pause();
      sides=[20,20]; face=0; slider.value=20;
      cook.hidden=food.hidden=false;
      plate.hidden=serve.hidden=bill.hidden=true;
      scene.hidden=false;
      scene.classList.remove('plated');
      renderHeat();
    }
    function selectTime(seconds) {
      wait=seconds;
      for (const t of times) t.setAttribute('aria-pressed',String(Number(t.dataset.wait)===seconds));
      step(3,'[data-cook=serve]');
      guide('已选 '+seconds+' 秒。可更换时间，再点「上菜结账」。','本次练习把客人的耐心设为 60 秒。等到一半时，小费减半。只剩四分之一时，客人不再给小费。');
    }
    function toServe(seconds) {
      pause();
      const low=Math.min(...sides), high=Math.max(...sides);
      grade=low>=48 && high<=79 ? 'perfect' : low>=30 && high<=105 ? 'good' : 'poor';
      serve.hidden=plate.hidden=false;
      cook.hidden=food.hidden=bill.hidden=true;
      scene.hidden=false;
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
      scene.hidden=true;
      $('.grill-reaction',bill).textContent='“'+text+'”';
      $('.grill-facts',bill).textContent=qualityName[grade]+' · 等待 '+wait+' 秒';
      $('.grill-emblem',bill).innerHTML=emblem(result.result);
      $('.score-track i',bill).style.width=result.score+'%';
      step(0,'[data-cook=compare]');

      $('.grill-data strong',bill).textContent=result.label;
      $('.grill-data b',bill).textContent=result.score;
      $('.grill-score',bill).setAttribute('aria-label','满意度 '+result.score+' / 100');
      const cols=all('dd',bill);
      cols[1].textContent=signed(tip);
      all('dt',bill)[2].textContent=result.penalty?'赔付':'奖金';
      cols[2].textContent=signed(result.bonus-result.penalty);
      cols[3].textContent=signed(net);
      const delta=last==null?'':net===last?'和上次持平。':('比上次'+(net>last?'多赚 ':'少赚 ')+Math.abs(net-last)+'。');
      guide((delta||'已结账。')+'换个上菜时间，比比净收益。',qualityName[grade]+'，客人等了 '+wait+' 秒。'+(result.penalty?'满意度低于 60，账本扣除了差评赔付。':result.score>=80?'全单送达，满意度达到 80，获得额外奖金。':'达到 60 分的合格线，获得基础奖金。'));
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
  function setupCamp(box, guide, step) {
    const choices = all('[data-job]', box);
    const main = $('.camp-next', box);
    const side = $('.camp-side', box);
    const scene = $('.camp-view img', box);
    let order;
    function draw(c) {
      const {phase:p,mode} = c;
      const craft = mode === 'craft';
      box.dataset.phase = p;
      for (const button of choices) {
        button.disabled = p !== 'plan';
        button.setAttribute('aria-pressed', String(button.dataset.job === mode));
      }
      const phases = {
        plan: [
          1, '待安排','assign','安排这项工作',craft?'主工做 6 份面包，助手负责送货。':'搬运只会取走现货。试试「制作并交付」。',
          craft?'主工和助手各一人。每份面包用 2 份面粉，制作 6 份需要 12 份面粉。':'玩家想新做 6 份面包。来源箱里正好有 7 份现货，你也可以先搬一次，再比较两种做法。'
        ],
        working: [
          2,'主工制作中','handoff','交给助手','试着和伙伴交谈，或直接交给助手。',
          '交谈会暂停工作，结束后继续。主工在工作台做好面包，放回来源箱，助手只领取这次新做的 6 份。'
        ],
        talking: [
          2,'工作已暂停','close','结束交谈','交谈期间暂停。结束后接着做。',
          '玩家可以随时找伙伴说话。交谈时保留当前任务，谈完继续，无须重新安排。'
        ],
        carrying: [
          3,craft?'助手配送中':'伙伴搬运中','deliver','送到目标箱',craft?'助手已接手 6 份。查看送达结果。':'取走现货 6 份。送达后对比库存。',
          craft?'主工用掉 12 份面粉，助手已取走这批新面包。目标箱还没收到，任务仍在进行。':'来源箱剩下 1 份面包，面粉没有减少。搬运只改变物品的位置。'
        ],
        done: [
          0,craft?'已交付 6 份':'已搬运 6 份',craft?'reload':'compare',craft?'读档核对':'改试制作',craft?'新做 6 份已到箱。读档再核对。':'送到 6 份，却没有新做。再试制作。',
          craft?'送达数和制作数都达到 6。网页将还原这张已完成的工单，核对库存和送达记录。':'只看目标箱也有 6 份。对照制作记录就会发现，原来的面包只剩 1 份。点「改试制作」恢复初始库存。'
        ],
        checked: [
          0,'读档已核对','restart','再试一次','新做 6 份，送达 6 份，原有 7 份还在。',
          '已完成的工单读档后仍然完成。制作只消耗了 12 份面粉，目标箱也没有重复入库。'
        ]
      };
      const [number,status,action,cta,tip,detail] = phases[p];
      const talking = p === 'talking';
      const source = talking ? 'assets/mosslume.webp' : 'assets/tours/camp-world.webp';
      if (scene.getAttribute('src') !== source) scene.src = source;
      scene.alt = talking ? '营地夜晚，玩家与林叔的实机对话示例' : '营地实机，海岛木屋前的工作台与储物箱';
      $('.camp-view span',box).textContent = talking ? '伙伴交谈 · 实机示例' : '营地事务 · 实机场景';
      $('.camp-recipe', box).textContent = !craft ? '搬运现有面包 6 份，面粉不变。' :
        '主工用 12 份面粉做面包，助手送货。';
      const counts=[c.flour,c.stock,c.crafted,c.delivered];
      all('.camp-stock dd',box).forEach((el,i)=>{el.textContent = String(counts[i]);});
      $('.camp-phase',box).textContent = status;
      main.dataset.action=action;
      main.textContent=cta;
      side.hidden=p!=='working';
      step(number,p==='plan'&&!craft?'[data-job=craft]':'.camp-next');
      guide(tip,detail);
    }
    function reset() {order=caseTools.campOrder();draw(order.read());}
    for (const button of choices) button.addEventListener('click',()=>draw(order.send('choose',button.dataset.job)));
    side.addEventListener('click',()=>{draw(order.send('talk'));main.focus({preventScroll:true});});
    main.addEventListener('click',()=>{
      const action=main.dataset.action;
      if (action==='restart') return reset();
      if (action==='compare') {
        order=caseTools.campOrder();
        return draw(order.send('choose','craft'));
      }
      draw(order.send(action));
    });
    return {reset};
  }
  setupPractice('mosslume',setupCamp);
  const clip=$('#mosslume .island-loop');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const playClip=()=>{
    if(clip.dataset.inview==='true'&&!reduced.matches&&!document.hidden&&!preview.open){
      clip.play().then(()=>{clip.hidden=false}).catch(()=>{clip.hidden=true});
    }else {clip.pause();clip.hidden=reduced.matches}
  };
  new IntersectionObserver(([e])=>{
    clip.dataset.inview=String(e.isIntersecting);playClip();
  }).observe(clip);
  reduced.addEventListener('change',playClip);
  document.addEventListener('visibilitychange',playClip);
  new MutationObserver(playClip).observe(preview,{attributes:true,attributeFilter:['open']});
  const islePanel=labs.get('mosslume');
  const island=$('.island-game',islePanel);
  const bread=$('.bread-game',islePanel);
  const game=createIslandGame(island,help=>{
    if(!island.hidden) explain(islePanel,help,'story');
  });
  $('.open-bread',islePanel).addEventListener('click',()=>{
    island.hidden=true;bread.hidden=false;
    $('.practice-reset',bread).click();
    $('.back-to-island',bread).focus({preventScroll:true});
  });
  $('.back-to-island',bread).addEventListener('click',()=>{
    island.hidden=false;bread.hidden=true;game.refresh();
    $('canvas',island).focus({preventScroll:true});
  });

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
  guideCaption();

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
