/* 1. 헤더: 현재 보고 있는 섹션의 메뉴를 프라이머리 색상으로 표시 */
(() => {
  const header = document.querySelector('.header');
  const links = [...document.querySelectorAll('.header__menu a')];
  const sections = links.map((link) => document.querySelector(link.getAttribute('href')));

  let locked = false; // 메뉴를 클릭해 이동하는 동안 중간 섹션이 켜지지 않게 함
  let ticking = false;

  const setActive = (index) => {
    links.forEach((link, i) => {
      link.parentElement.classList.toggle('is-active', i === index);
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  const update = () => {
    ticking = false;
    if (locked) return;

    // 헤더 아래로 화면의 30% 지점에 걸린 섹션을 현재 위치로 봄
    const line = header.offsetHeight + window.innerHeight * 0.3;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) current = i;
    });

    // 맨 아래에 닿으면 마지막 메뉴(문의)
    const isBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (window.scrollY > 0 && isBottom) current = sections.length - 1;

    setActive(current);
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  // 페이지 안의 이동 링크를 클릭하면 도착할 메뉴를 바로 표시
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const index = links.findIndex((item) => item.getAttribute('href') === link.getAttribute('href'));
    if (index === -1) return;
    locked = true;
    setActive(index);
  });

  // 직접 스크롤하면 다시 위치에 따라 표시
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((type) => {
    window.addEventListener(type, () => { locked = false; }, { passive: true });
  });

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();
})();

/* 손가락으로 옆으로 밀면 이전(-1), 다음(1)으로 넘김 */
const onSwipe = (element, callback) => {
  let start = null;
  element.addEventListener('pointerdown', (event) => {
    start = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY };
  });
  element.addEventListener('pointerup', (event) => {
    if (!start) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    start = null;
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) callback(x < 0 ? 1 : -1);
  });
  element.addEventListener('pointercancel', () => { start = null; });
};

/* 2. 메인 비주얼: 마우스를 따라오는 블러 색상과 제목 글자색 */
if (useMouse) {
  const hero = document.querySelector('.hero');
  const glow = document.querySelector('.hero__glow');
  const title = document.querySelector('.hero__title');

  hero.addEventListener('pointermove', (event) => {
    const rect = hero.getBoundingClientRect();
    const move = `translate3d(${event.clientX - rect.left}px, ${event.clientY - rect.top}px, 0)`;

    // 제목 글자색이 물드는 위치
    const titleRect = title.getBoundingClientRect();
    title.style.setProperty('--title-x', `${event.clientX - titleRect.left}px`);
    title.style.setProperty('--title-y', `${event.clientY - titleRect.top}px`);

    if (!glow.classList.contains('is-on')) {
      // 처음 들어왔을 때는 마우스 자리에서 바로 나타나게 함
      glow.style.transition = 'none';
      glow.style.transform = move;
      glow.getBoundingClientRect();
      glow.style.transition = '';
      glow.classList.add('is-on');
      return;
    }
    glow.style.transform = move;
  });
  hero.addEventListener('pointerleave', () => glow.classList.remove('is-on'));
}

/* 3. 메인 슬라이드: 바가 오른쪽 끝에 닿으면 다음 슬라이드로 넘어감 (시간은 CSS의 --slide-time) */
(() => {
  const slide = document.querySelector('.slide');
  const texts = [...slide.querySelectorAll('.slide__text')];
  const photos = [...slide.querySelectorAll('.slide__photo')];
  const bar = slide.querySelector('.slide__progress');
  const pause = slide.querySelector('.slide__pause');
  let current = 0;

  const show = (index) => {
    current = (index + texts.length) % texts.length;
    [texts, photos].forEach((list) => {
      list.forEach((item, i) => item.classList.toggle('is-active', i === current));
    });
    // 바를 처음부터 다시 시작
    bar.style.animation = 'none';
    bar.getBoundingClientRect();
    bar.style.animation = '';
  };

  bar.addEventListener('animationend', () => show(current + 1));
  slide.querySelector('.slide__prev').addEventListener('click', () => show(current - 1));
  slide.querySelector('.slide__next').addEventListener('click', () => show(current + 1));
  onSwipe(slide.querySelector('.slide__inner'), (direction) => show(current + direction));

  pause.addEventListener('click', () => {
    const paused = slide.classList.toggle('is-paused');
    pause.setAttribute('aria-label', paused ? '재생' : '일시정지');
    pause.querySelector('img').src = paused ? 'images/play.svg' : 'images/pause.svg';
  });
})();

/* 4. 키워드 띠: 끊김 없이 이어지도록 목록을 복사해 붙임 */
(() => {
  const list = document.querySelector('.rolling__list');
  for (let i = 0; i < 4; i += 1) {
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    list.parentElement.append(copy);
  }
})();

/* 5. 소개: 제목 두 줄은 양옆에서 제자리로 모이고, 문장은 읽는 만큼 진해짐 */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const title = document.querySelector('.intro__title');
  const lines = [...title.children]; // 첫 줄은 왼쪽에서, 둘째 줄은 오른쪽에서
  const text = document.querySelector('.intro__text');
  const clamp = (value) => Math.min(1, Math.max(0, value));

  // 화면 낭독기용 원문을 남기고, 보이는 글자는 한 글자씩 나눔
  const copy = document.createElement('p');
  copy.className = 'sr-only';
  copy.textContent = text.innerHTML.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
  text.before(copy);
  text.setAttribute('aria-hidden', 'true');

  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    const parts = [...node.textContent].map((char) => {
      if (char === ' ') return document.createTextNode(char);
      const letter = document.createElement('i');
      letter.textContent = char;
      return letter;
    });
    node.replaceWith(...parts);
  });
  const letters = [...text.querySelectorAll('i')];

  let offset = 1; // 제목이 벌어진 정도: 1이면 바깥, 0이면 제자리
  let goal = 1;
  let frame = 0;

  const paint = () => {
    lines[0].style.transform = `translateX(${offset * -16}vw)`;
    lines[1].style.transform = `translateX(${offset * 16}vw)`;
  };

  // 휠로 스크롤해도 끊기지 않도록 목표 위치까지 부드럽게 따라감
  const step = () => {
    offset += (goal - offset) * 0.12;
    if (Math.abs(goal - offset) < 0.0005) offset = goal;
    paint();
    frame = offset === goal ? 0 : requestAnimationFrame(step);
  };

  const update = () => {
    const height = window.innerHeight;
    const rest = 1 - clamp((height - title.getBoundingClientRect().top) / (height * 0.6));
    goal = rest * rest;

    const rect = text.getBoundingClientRect();
    const read = clamp((height * 0.82 - rect.top) / (rect.height + height * 0.3));
    letters.forEach((letter, i) => letter.classList.toggle('is-on', i < read * letters.length));

    if (!frame && goal !== offset) frame = requestAnimationFrame(step);
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
  offset = goal;
  paint();
})();

/* 7. 대표 작업: 휠을 내리면 화면에 고정된 채 옆으로 넘어가고, 화면 가운데 선을 넘어온 작업이 진해짐 */
(() => {
  const work = document.querySelector('.work');
  const pin = work.querySelector('.work__pin');
  const group = work.closest('.work-group');
  const skill = group.querySelector('.skill');
  const list = work.querySelector('.work__list');
  const cards = [...list.children];
  const pager = [...work.querySelectorAll('.work__pager li')];
  const headerHeight = () => document.querySelector('.header').offsetHeight - 1; // 1px: 선 겹침
  const pinned = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  let cardWidth = 0;
  let top = 0;      // 고정이 시작되는 스크롤 위치
  let hold = 0;     // 첫 작업과 마지막 작업에서 잠시 머무는 스크롤 거리
  let position = 0; // 지금 위치
  let goal = 0;     // 따라갈 위치
  let frame = 0;

  const paint = () => {
    list.style.transform = `translate3d(${-position}px, 0, 0)`;
    // 다음 카드의 왼쪽 선이 화면 가운데를 넘어 왼쪽으로 오면 그 카드로 바뀜
    const current = Math.min(cards.length - 1, Math.round(position / cardWidth));
    cards.forEach((card, i) => card.classList.toggle('is-active', i === current));
    pager.forEach((item, i) => item.classList.toggle('is-active', i === current));
  };

  const step = () => {
    position += (goal - position) * 0.12;
    if (Math.abs(goal - position) < 0.3) position = goal;
    paint();
    frame = position === goal ? 0 : requestAnimationFrame(step);
  };

  const update = () => {
    goal = Math.min(cardWidth * (cards.length - 1), Math.max(0, window.scrollY - top - hold));
    if (!frame && goal !== position) frame = requestAnimationFrame(step);
  };

  const resize = () => {
    cardWidth = cards[1].offsetLeft - cards[0].offsetLeft;
    group.style.setProperty('--skill-height', `${skill.offsetHeight}px`);
    if (!pinned) return;
    // 양 끝 여백: 첫 작업과 마지막 작업도 화면 가운데에 오게 함
    list.style.paddingInline = `${Math.max(0, (document.documentElement.clientWidth - cardWidth) / 2)}px`;
    hold = cardWidth * 0.3;
    const distance = cardWidth * (cards.length - 1) + hold * 2; // 고정된 채 스크롤하는 거리
    work.style.height = `${pin.offsetHeight + distance}px`;
    group.style.setProperty('--work-pin', `${pin.offsetHeight}px`);
    group.style.setProperty('--work-scroll', `${distance}px`);
    top = work.getBoundingClientRect().top + window.scrollY - headerHeight();
    update();
    position = goal;
    paint();
  };

  const move = (index) => {
    if (pinned) window.scrollTo({ top: top + hold + cardWidth * index, behavior: 'smooth' });
    else list.scrollTo({ left: cardWidth * index });
  };
  pager.forEach((item, i) => item.addEventListener('click', () => move(i)));

  if (pinned) {
    work.classList.add('is-pinned');
    window.addEventListener('scroll', update, { passive: true });
    onSwipe(list, (direction) => {
      const current = Math.round(goal / cardWidth);
      move(Math.min(cards.length - 1, Math.max(0, current + direction)));
    });
    // 키보드(Tab)로 이동해도 해당 작업이 보이게 함
    list.addEventListener('focusin', (event) => {
      if (event.target.matches(':focus-visible')) move(cards.indexOf(event.target.closest('.work-card')));
    });
  } else {
    list.addEventListener('scroll', () => {
      const current = Math.min(cards.length - 1, Math.round(list.scrollLeft / cardWidth));
      pager.forEach((item, i) => item.classList.toggle('is-active', i === current));
    }, { passive: true });
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('load', resize);
  document.fonts.ready.then(resize);
})();

/* 8. 스킬: 이 영역에 도착하면 막대가 왼쪽부터 각자의 값만큼 채워짐. 화면에서 완전히 벗어나면 비워 두었다가 다시 채움 */
(() => {
  const right = document.querySelector('.skill__right');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  right.classList.add('is-waiting');
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= 0.5) right.classList.remove('is-waiting');
    else if (!entry.isIntersecting) right.classList.add('is-waiting');
  }, { threshold: [0, 0.5] }).observe(right);
})();

/* 9. 전체 작업: 탭으로 거르고, 더보기가 화면에 보이면 여섯 개씩 자동으로 더 보임 (눌러도 됨) */
(() => {
  const STEP = 6; // 처음에, 그리고 더보기마다 보이는 개수
  const tabs = [...document.querySelectorAll('.list__tabs button')];
  const grid = document.querySelector('.list__grid');
  const cards = [...grid.children];
  const more = document.querySelector('.list__more');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let filter = 'all';
  let count = STEP;
  let leaveTimer = 0;
  let heightTimer = 0;

  const matched = () => cards.filter((card) => filter === 'all' || card.dataset.category.split(' ').includes(filter));

  // from번째부터 새로 나타나는 카드는 차례로 페이드인
  const render = (from) => {
    const before = grid.offsetHeight;
    const list = matched();
    const visible = list.slice(0, count);

    cards.forEach((card) => {
      card.hidden = !visible.includes(card);
      if (visible.indexOf(card) < from) return;
      card.classList.remove('is-enter');
      card.style.setProperty('--i', visible.indexOf(card) - from);
    });
    more.classList.toggle('is-end', count >= list.length);

    // 목록 높이도 부드럽게 늘어나고 줄어들게 함
    grid.style.height = 'auto';
    const after = grid.offsetHeight;
    grid.style.height = `${before}px`;
    grid.classList.remove('is-leaving');
    void grid.offsetHeight;
    grid.style.height = `${after}px`;
    visible.slice(from).forEach((card) => card.classList.add('is-enter'));
    clearTimeout(heightTimer);
    heightTimer = setTimeout(() => {
      grid.style.height = '';
      autoMore(); // 더보기가 아직 화면에 보이면 이어서 더 보여줌
    }, reduced ? 0 : 650);
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    if (tab.dataset.filter === filter) return;
    filter = tab.dataset.filter;
    count = STEP;
    tabs.forEach((item) => {
      item.parentElement.classList.toggle('is-active', item === tab);
      item.setAttribute('aria-pressed', item === tab);
    });
    cards.forEach((card) => card.classList.remove('is-enter'));
    // 모바일: 옆으로 밀리는 탭에서 누른 탭이 가운데로 오게 함
    bar.scrollTo({ left: tab.parentElement.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    grid.classList.add('is-leaving');
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => render(0), reduced ? 0 : 250);
  }));

  const showMore = () => {
    if (grid.classList.contains('is-leaving')) return;
    const from = Math.min(count, matched().length);
    count += STEP;
    render(from);
  };
  more.addEventListener('click', showMore);

  // 더보기가 화면에 보이면 자동으로 더 보여줌
  let inView = false;
  let paused = location.hash === '#contact'; // 문의로 바로 이동할 때는 목록이 늘어나 문의가 밀리지 않게 잠시 멈춤
  let autoTimer = 0;
  let lastY = window.scrollY;

  function autoMore() {
    clearTimeout(autoTimer);
    if (!inView || paused) return;
    autoTimer = setTimeout(() => {
      const growing = grid.style.height !== ''; // 늘어나는 중이면 끝난 뒤 render가 다시 부름
      if (inView && !paused && !growing && count < matched().length) showMore();
    }, 200);
  }

  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    autoMore();
  }).observe(more);

  document.querySelectorAll('a[href$="#contact"]').forEach((link) => {
    link.addEventListener('click', () => { paused = true; });
  });
  window.addEventListener('scroll', () => {
    if (paused && window.scrollY < lastY - 2) { // 문의에서 위로 올라오면 다시 시작
      paused = false;
      autoMore();
    }
    lastY = window.scrollY;
  }, { passive: true });

  // 모바일: 옆으로 밀면 탭이 더 있는 쪽 끝을 흐리게 표시
  const bar = document.querySelector('.list__tabs');
  const markMore = () => {
    bar.classList.toggle('is-more-left', bar.scrollLeft > 2);
    bar.classList.toggle('is-more-right', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 2);
  };
  bar.addEventListener('scroll', markMore, { passive: true });
  window.addEventListener('resize', markMore);
  document.fonts.ready.then(markMore);
  markMore();

  // 처음에는 효과 없이 여섯 개만 표시
  cards.forEach((card, i) => { card.hidden = i >= STEP; });
  more.classList.toggle('is-end', cards.length <= STEP);
})();

/* 10. 문의: 메일 주소에서 마우스 가까이의 글자가 물결처럼 떠오름 */
if (useMouse) {
  const mail = document.querySelector('.contact__mail');
  const text = mail.textContent;
  mail.setAttribute('aria-label', text);
  mail.innerHTML = [...text].map((char) => `<i aria-hidden="true">${char}</i>`).join('');
  const letters = [...mail.children];

  mail.addEventListener('pointermove', (event) => {
    const range = parseFloat(getComputedStyle(mail).fontSize) * 2.4; // 물결이 퍼지는 폭
    letters.forEach((letter) => {
      const box = letter.getBoundingClientRect();
      const near = Math.max(0, 1 - Math.abs(event.clientX - box.x - box.width / 2) / range);
      letter.style.transform = `translateY(${-near * 22}%)`;
    });
  });
  mail.addEventListener('pointerleave', () => {
    letters.forEach((letter) => { letter.style.transform = ''; });
  });
}

/* 상세 페이지에서 메뉴를 눌러 들어왔을 때 해당 섹션으로 정확히 이동 */
window.addEventListener('load', () => {
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (target) document.fonts.ready.then(() => requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' })));
});
