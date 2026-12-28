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
    index = (index + step + slides.length) % slides.length;
    const card = slides[index];
    const image = $('img', card);
    const category = $('.meta', card).cloneNode(true);
    $('span', category)?.remove();
    $('small', category)?.remove();
    $('#case-kind').textContent = category.textContent.trim();
    $('#share-case span').textContent = '复制链接';
    if (location.hash.startsWith('#case-')) history.replaceState(history.state, '', '#case-' + card.id);
    const info = $('template', card);
    const isFilm = card.id === 'cinepilot';
    $('#switcher').hidden = !isFilm;
    changeShot(image.src, image.alt, isFilm ? 'story' : '');
    if (!isFilm) $('#original').href = $('#full-size').href = $('.stage', card).href;
    preview.dataset.project = card.id;
    $('#position').textContent = (index + 1) + ' / ' + slides.length;
    $('#project-name').textContent = $('h3', card).textContent;
    const description = $('#description');
    description.replaceChildren(info ? info.content.cloneNode(true) : $('p', card).cloneNode(true));
    if (isFilm) $('.rewrite', description).textContent = film[frame].dataset.note;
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
    const dst = '#case-' + card.id;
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
  function changeShot(src, caption, selection) {
    const story = selection === 'story';
    $('#original').hidden = $('#full-size').hidden = story;
    $('#case-film').hidden = $('#try-shot').hidden = !story;
    if (story) {
      const scene = $('#case-story .still');
      scene.dataset.scene = film[frame].dataset.still;
      scene.setAttribute('aria-label', film[frame].dataset.alt);
      $('.scene-label span').textContent = '0' + (frame + 1);
      $('#case-line').textContent = form.hidden ? captions[frame] : field.value;
    } else {
      $('#screen').src = src;
      $('#screen').alt = caption;
      $('#original').href = $('#full-size').href = src;
    }
    for (const button of shots) button.setAttribute('aria-pressed', String(selection === button.dataset.shot));
  }
  for (const button of shots) button.addEventListener('click', () => {
    changeShot('assets/' + button.dataset.shot, 'CinePilot · ' + button.textContent, button.dataset.shot);
  });
  $('#try-shot').addEventListener('click', () => {
    history.replaceState(null, '', '#about');
    preview.close();
    $('.studio').scrollIntoView({block:'center',behavior:'instant'});
    if (form.hidden) {
      edit.click();
      field.value = film[frame].dataset.line;
      previewCaption();
      $('#editing-shot').textContent = '示例预览 · 未保存';
      field.select();
    } else {
      field.focus();
    }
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
    $('#editing-shot').textContent = '分镜 0' + (frame + 1) + ' · 本页预览';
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
    $('#editing-shot').textContent = '分镜 0' + (frame + 1) + ' · 本页预览';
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
  $('#cancel').addEventListener('click', () => endEdit(false));
  undo.addEventListener('click', () => {
    captions[frame] = film[frame].dataset.caption;
    $('#edit-status').textContent = '当前分镜字幕已恢复';
    drawCaption();
    edit.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  $('.case-teaser').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPreview($('#cinepilot'));
  });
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
      record.open = true;
      $('summary', record).focus({preventScroll:true});
      record.scrollIntoView({block: 'start'});
    }
  }));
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
    if (!form.hidden && event.key === 'Escape' && !preview.open && !palette.open) {
      event.preventDefault();
      endEdit(false);
      return;
    }
    if (event.target.matches('input:not([type=range]),textarea,[contenteditable]')) return;
    if (event.key === 'Escape' && nav.classList.contains('shown')) {
      showMenu(false);
      menu.focus();
      return;
    }
    if (preview.open) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (event.key === 'ArrowLeft') renderSlide(-1);
      if (event.key === 'ArrowRight') renderSlide(1);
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
    link.hash = 'case-' + slides[index].id;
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
    const chosen = cards.find(item => '#case-' + item.id === location.hash);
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
      slides[index]?.scrollIntoView({block: 'center', behavior: 'instant'});
    }
  });
  addEventListener('hashchange', showLinkedCase);
  showLinkedCase();
})();
