(() => {
  const pair = (tag, en, ja) => {
    const node = document.createElement(tag);
    node.textContent = en;
    const jp = document.createElement('span');
    jp.lang = 'ja';
    jp.textContent = ja;
    node.append(jp);
    return node;
  };
  const places = {
    tour: ['miyakojima-tours.html#ilove-miyakojima', 'I Love Miyakojima', 'アイラブ宮古島', 'images/ilove-miyakojima-yabiji.jpg', 'Explore the sea with Patric.', '海を楽しむ。'],
    stay: ['toppuri.html', 'TOPPURI', 'とっぷり', 'images/toppuri-aerial-sunset-web-640.webp', 'Leave room for a slower stay.', 'ゆっくり泊まる島時間。'],
    food: ['hirochan.html', 'Hirochan', 'ひろちゃん', 'images/hirochan-soba.jpg', 'Make time for an island meal.', '島のごはんを楽しむ。'],
    glass: ['guruguru-glass.html', 'Guru Guru Glass', 'グルグルグラス', 'images/guruguru-hero-maker.jpg', 'Meet a local maker.', '島のつくり手に出会う。'],
    pono: ['lomilomi-pono.html', 'Hawaiian Lomi Lomi Pono', 'ハワイアンロミロミ ポノ', 'images/lomilomi-pono-footbath.jpg', 'A little time to unwind.', 'ひと息つける時間を。'],
    hitotsuki: ['hitotsuki.html', 'Hitotsuki', '日と月', 'images/hitotsuki-dining-1.jpg', 'An izakaya evening.', '居酒屋で過ごす島の夜。'],
    sweet: ['gare-385.html', 'Galle 385', 'ガレ385', 'images/gare-385-sweets-table.jpeg', 'Something sweet along the way.', '寄り道に、甘いものを。']
  };
  const plans = { sea: ['tour','food','stay'], slow: ['pono','glass','stay'], taste: ['sweet','food','hitotsuki'] };
  const results = document.getElementById('island-plan-results');
  if (results) {
    const buttons = [...document.querySelectorAll('[data-plan-mood]')];
    const status = document.getElementById('island-plan-status');
    const save = document.getElementById('save-island-plan');
    let saved;
    try { saved = localStorage.getItem('mm-island-plan'); } catch {}
    const requested = new URLSearchParams(location.search).get('plan');
    let mood = Object.hasOwn(plans, requested) ? requested : Object.hasOwn(plans, saved) ? saved : 'sea';
    const message = (en, ja) => { status.replaceChildren(pair('span', en, ja)); };
    function render() {
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.planMood === mood)));
      results.replaceChildren(...plans[mood].map(key => {
        const [href,en,ja,src,description,descriptionJa] = places[key];
        const link = document.createElement('a');
        link.className = 'plan-result';
        link.href = href;
        const image = document.createElement('img');
        image.src = src;
        image.alt = `${en} / ${ja}`;
        image.width = 640;
        image.height = 480;
        image.loading = 'lazy';
        link.append(image, pair('strong', en, ja), pair('p', description, descriptionJa));
        return link;
      }));
      status.replaceChildren();
      save.replaceChildren(pair('span', saved === mood ? 'Plan saved' : 'Save this plan', saved === mood ? '保存済み' : 'このプランを保存'));
    }
    buttons.forEach(button => button.addEventListener('click', () => { mood = button.dataset.planMood; render(); }));
    buttons.forEach((button, index) => button.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      mood = buttons[next].dataset.planMood;
      render();
      buttons[next].focus();
    }));
    save.addEventListener('click', () => {
      try { localStorage.setItem('mm-island-plan', mood); saved = mood; render(); message('Saved on this device.', 'この端末に保存しました。'); }
      catch { message('Saving is unavailable in this browser.', 'このブラウザでは保存できません。'); }
    });
    document.getElementById('share-island-plan').addEventListener('click', async () => {
      const url = new URL('https://mymiyakojima.com/');
      url.searchParams.set('plan', mood);
      url.hash = 'island-plan-title';
      try {
        if (navigator.share) await navigator.share({ title: 'My Miyakojima · Island plan', url: url.href });
        else if (navigator.clipboard) { await navigator.clipboard.writeText(url.href); message('Plan link copied.', 'プランのリンクをコピーしました。'); }
        else throw new Error('No sharing API');
      } catch (error) {
        if (error.name !== 'AbortError') message('Sharing is unavailable in this browser.', 'このブラウザでは共有できません。');
      }
    });
    render();
  }

  const search = document.getElementById('event-search-input');
  if (search) {
    const cards = [...document.querySelectorAll('.events-grid .events-card')];
    const status = document.getElementById('event-search-status');
    function filter() {
      const query = search.value.trim().toLocaleLowerCase();
      let count = 0;
      cards.forEach(card => {
        const matches = !card.hidden && card.textContent.toLocaleLowerCase().includes(query);
        card.classList.toggle('event-filter-hidden', !matches);
        if (matches) count++;
      });
      status.replaceChildren(pair('span', count ? `${count} island dates` : 'No matching current dates.', count ? `${count}件の島の予定` : '該当する現在の予定はありません。'));
    }
    search.addEventListener('input', filter);
    const observer = new MutationObserver(filter);
    cards.forEach(card => observer.observe(card, { attributes: true, attributeFilter: ['hidden'] }));
    window.addEventListener('pageshow', filter);
    filter();
  }

  const yearTabs = [...document.querySelectorAll('.next-year-tabs [role="tab"]')];
  if (yearTabs.length) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const panels = [...document.querySelectorAll('.next-year-panel')];
    let transition;
    function selectYear(tab) {
      transition?.cancel();
      yearTabs.forEach(item => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      const id = tab.getAttribute('aria-controls');
      panels.forEach(panel => { panel.hidden = panel.id !== id; });
      const panel = document.getElementById(id);
      if (panel && !reduced.matches && panel.animate) {
        transition = panel.animate([{opacity:.85, translate:'0 6px'}, {opacity:1, translate:'0 0'}], {duration:260,easing:'ease-out'});
        transition.id = 'year-preview';
      }
      document.dispatchEvent(new Event('island:contentchange'));
    }
    yearTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectYear(tab));
      tab.addEventListener('keydown', event => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? yearTabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + yearTabs.length) % yearTabs.length;
        selectYear(yearTabs[next]);
        yearTabs[next].focus();
      });
    });
    reduced.addEventListener('change', () => transition?.cancel());
    window.addEventListener('pageshow', () => transition?.cancel());
  }

  const photos = [...document.querySelectorAll('.akira-photo img, .hitotsuki-gallery img, .wedding-wide img')].filter(image => !image.closest('a'));
  if (photos.length && typeof HTMLDialogElement !== 'undefined') {
    const dialog = document.createElement('dialog');
    dialog.className = 'photo-viewer';
    dialog.setAttribute('aria-label', 'Photo viewer / 写真を見る');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close photo / 写真を閉じる');
    const full = document.createElement('img');
    const caption = document.createElement('p');
    dialog.append(close, full, caption);
    document.body.append(dialog);
    let origin;
    function open(image) {
      origin = image;
      full.src = image.currentSrc || image.src;
      full.alt = image.alt;
      caption.textContent = image.alt;
      dialog.showModal();
    }
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => origin?.focus({ preventScroll: true }));
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
    photos.forEach(image => {
      image.classList.add('zoomable-photo');
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-haspopup', 'dialog');
      image.setAttribute('aria-label', `Enlarge photo / 写真を拡大: ${image.alt}`);
      image.addEventListener('click', () => open(image));
      image.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(image); } });
    });
  }
})();
