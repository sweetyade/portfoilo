/* ==============================
   모든 페이지 공통: 메뉴, 마우스 포인터
   (메인 페이지에만 쓰는 효과는 js/main.js)
============================== */

/* 마우스를 쓰는 화면이고, 움직임 줄이기를 켜지 않았을 때만 아래 효과를 사용 */
const useMouse = matchMedia('(hover: hover) and (pointer: fine)').matches
  && !matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 태블릿, 모바일 메뉴: 버튼을 누르면 왼쪽에서 밀려 나옴 */
(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.header__toggle');
  const nav = document.querySelector('.header__nav');

  const setOpen = (open) => {
    root.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };

  toggle.addEventListener('click', () => setOpen(!root.classList.contains('is-menu-open')));
  document.querySelector('.header__dim').addEventListener('click', () => setOpen(false));
  document.querySelector('.header__logo').addEventListener('click', () => setOpen(false));
  nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !root.classList.contains('is-menu-open')) return;
    setOpen(false);
    toggle.focus();
  });
  // 화면이 넓어져 PC 메뉴로 돌아가면 닫음 (너비는 CSS의 1024px과 같게)
  matchMedia('(min-width: 1025px)').addEventListener('change', () => setOpen(false));
})();

/* 마우스 포인터: 점은 바로, 원은 조금 늦게 따라옴 */
if (useMouse) {
  const cursor = document.querySelector('.cursor');
  const ring = cursor.querySelector('.cursor__ring');
  const dot = cursor.querySelector('.cursor__dot');
  const workArea = '.work-card__thumb, .list-card__thumb, .slide__image';
  let x = 0, y = 0, targetX = 0, targetY = 0, frame = 0;

  document.documentElement.classList.add('has-cursor');

  const put = (el, a, b) => { el.style.transform = `translate3d(${a}px, ${b}px, 0)`; };

  const step = () => {
    x += (targetX - x) * 0.18;
    y += (targetY - y) * 0.18;
    put(ring, x, y);
    const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.2;
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  const setState = (target) => {
    const work = target?.closest?.(workArea);
    cursor.classList.toggle('is-work', !!work);
    cursor.classList.toggle('is-empty', !!work && !work.querySelector('img'));
    cursor.classList.toggle('is-link', !work && !!target?.closest?.('a, button'));
  };

  document.addEventListener('pointermove', (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    if (!cursor.classList.contains('is-on')) {
      x = targetX;
      y = targetY;
      cursor.classList.add('is-on');
    }
    put(dot, targetX, targetY);
    setState(event.target);
    if (!frame) frame = requestAnimationFrame(step);
  });

  document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));

  // 마우스는 그대로 두고 스크롤만 해도 상태가 바뀌게 함
  window.addEventListener('scroll', () => {
    if (cursor.classList.contains('is-on')) setState(document.elementFromPoint(targetX, targetY));
  }, { passive: true });
}

/* 아직 주소를 넣지 않은 링크(href="#")를 눌렀을 때 화면이 맨 위로 튀지 않게 함 */
document.addEventListener('click', (event) => {
  if (event.target.closest('a[href="#"]')) event.preventDefault();
});

/* 새 창 링크: <a>에 class를 붙이면 정해진 크기의 새 창으로 열림
   link-mobile: 375 x 812 / link-tablet: 768 x 1024 */
document.addEventListener('click', (event) => {
  const link = event.target.closest('a.link-mobile, a.link-tablet');
  if (!link || link.getAttribute('href') === '#') return;
  const size = link.classList.contains('link-tablet') ? 'width=768,height=1024' : 'width=375,height=812';
  const popup = window.open(link.href, '_blank', `popup=yes,${size},resizable=no,scrollbars=yes`);
  if (popup) event.preventDefault(); // 새 창이 막혀 있으면 새 탭으로 열림
});


/* 상세 페이지 미리보기: 마우스가 없는 화면에서는 이미지가 화면에 들어오면 저절로 내려감 */
(() => {
  const preview = document.querySelector('.detail__preview');
  if (!preview || !matchMedia('(hover: none)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= 0.8) preview.classList.add('is-view');
    else if (!entry.isIntersecting) preview.classList.remove('is-view');
  }, { threshold: [0, 0.8] }).observe(preview);
})();
