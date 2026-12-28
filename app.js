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
    $('#share-case span').textContent = '复制链接';
    if (location.hash.startsWith('#case-')) history.replaceState(null, '', '#case-' + card.id);
    const info = $('template', card);
    $('#screen').src = image.src;
    $('#screen').alt = image.alt;
    $('#original').href = image.src;
    $('#position').textContent = (index + 1) + ' / ' + slides.length;
    $('#project-name').textContent = $('h3', card).textContent;
    const description = $('#description');
    description.replaceChildren(info ? info.content.cloneNode(true) : $('p', card).cloneNode(true));
    const links = $('#project-links');
    links.replaceChildren(...all('.links a', card).map(a => a.cloneNode(true)));
    const proof = $('.proof', description);
    if (proof) links.insertBefore(proof, $('.source', links));
    $('#previous').hidden = $('#next').hidden = slides.length < 2;
    preview.scrollTop = 0;
  }
  function openPreview(card) {
    slides = cards.filter(item => !item.hidden && item.parentElement === card.parentElement);
    index = slides.indexOf(card);
    renderSlide(0);
    preview.showModal();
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

  // Switch between two original CinePilot screens without playing an animation.
  const frame = $('.frame');
  const shots = all('[data-shot]');
  for (const button of shots) {
    button.addEventListener('click', () => {
      for (const option of shots) option.setAttribute('aria-pressed', String(option === button));
      frame.href = 'assets/' + button.dataset.shot;
      $('img', frame).src = frame.href;
      $('img', frame).alt = 'CinePilot · ' + button.textContent;
      frame.setAttribute('aria-label', '查看 CinePilot ' + button.textContent + '原图');
    });
  }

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
    if (event.key === 'Escape' && nav.classList.contains('shown')) {
      showMenu(false);
      menu.focus();
      return;
    }
    if (preview.open) {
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
  root.classList.add('ready');
  updateSection();

  // A project link from the GitHub profile opens the relevant case directly.
  function showLinkedCase() {
    if (!location.hash.startsWith('#case-')) return;
    const chosen = cards.find(item => '#case-' + item.id === location.hash);
    if (!chosen) return;
    if (chosen.hidden) filterWorks('all');
    ($('.study', chosen) || $('.stage', chosen)).focus({preventScroll: true});
    chosen.scrollIntoView({block: 'center', behavior: 'instant'});
    openPreview(chosen);
  }
  preview.addEventListener('close', () => {
    if (location.hash.startsWith('#case-')) {
      const parent = slides[index]?.classList.contains('tool') ? '#tools' : '#works';
      history.replaceState(null, '', parent);
    }
  });
  addEventListener('hashchange', showLinkedCase);
  showLinkedCase();
})();
