const toggle = document.querySelector('.topbar button');
const scrim = document.querySelector('.scrim');
const schedule = document.querySelector('#schedule');
function setDrawer(open) {
  document.body.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? '關閉課表' : '打開課表');
  scrim.hidden = !open;
  if (open) (schedule.querySelector('[aria-current]') || schedule.querySelector('a')).focus();
}
toggle.addEventListener('click', () => setDrawer(!document.body.classList.contains('open')));
scrim.addEventListener('click', () => { setDrawer(false); toggle.focus(); });
schedule.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setDrawer(false)));
document.addEventListener('keydown', event => {
  if (!document.body.classList.contains('open')) return;
  if (event.key === 'Escape') { setDrawer(false); toggle.focus(); }
  if (event.key === 'Tab') {
    const links = [...schedule.querySelectorAll('a')];
    const first = links[0], last = links.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
matchMedia('(min-width:768px)').addEventListener('change', event => { if (event.matches) setDrawer(false); });
document.querySelectorAll('.copy').forEach(button => button.addEventListener('click', async () => {
  const pre = button.parentElement.querySelector('pre');
  try {
    await navigator.clipboard.writeText(pre.textContent);
    button.textContent = '已複製';
    clearTimeout(button.copyTimer);
    button.copyTimer = setTimeout(() => { button.textContent = '複製'; }, 1200);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
}));
const tocLinks = [...document.querySelectorAll('.toc a')];
const targets = tocLinks.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
let pinned = null; // 點目錄後固定亮那一項，直到使用者自己捲動（頁尾的短段落捲不到上方，光看位置會亮錯）
function markSection() {
  const visible = targets.filter(target => target.getClientRects().length);
  if (pinned && pinned.y !== null && Math.abs(scrollY - pinned.y) > 4) pinned = null;
  const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const active = pinned?.target || (atEnd ? visible.at(-1) : visible.filter(target => target.getBoundingClientRect().top <= innerHeight * .3).at(-1)) || visible[0];
  tocLinks.forEach(a => {
    const on = active && a.hash === `#${active.id}`;
    a.classList.toggle('on', !!on);
    if (on) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
let markQueued = false;
function queueMark() {
  if (markQueued) return;
  markQueued = true;
  requestAnimationFrame(() => { markQueued = false; markSection(); });
}
addEventListener('scroll', queueMark, { passive: true });
addEventListener('resize', queueMark);
document.querySelectorAll('.toc a').forEach(a => a.addEventListener('click', () => {
  const target = document.getElementById(a.hash.slice(1));
  for (let parent = target?.parentElement; parent; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true;
  if (!target) return;
  const pin = pinned = { target, y: null };
  markSection();
  requestAnimationFrame(() => requestAnimationFrame(() => { pin.y = scrollY; }));
}));
markSection();
// Tab choices apply to every group on the current page.
document.documentElement.classList.add('js');
function showTab(value, focusGroup) {
  document.querySelectorAll('.tabs').forEach(group => {
    group.querySelectorAll('[role="tab"]').forEach(tab => {
      const on = tab.dataset.tab === value;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && group === focusGroup) tab.focus();
    });
    group.querySelectorAll('.tab').forEach(panel => { panel.hidden = panel.dataset.tab !== value; });
  });
  markSection();
}
document.querySelectorAll('.tabs [role="tab"]').forEach(tab => {
  tab.addEventListener('click', () => {
    const group = tab.closest('.tabs'), top = group.getBoundingClientRect().top;
    showTab(tab.dataset.tab);
    scrollBy(0, group.getBoundingClientRect().top - top);
  });
  tab.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const group = tab.closest('.tabs'), buttons = [...group.querySelectorAll('[role="tab"]')];
    const next = buttons[(buttons.indexOf(tab) + step + buttons.length) % buttons.length];
    next.click();
    showTab(next.dataset.tab, group);
  });
});
showTab('1');
