const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

// Keep the chosen theme between visits, including when the page opens offline.
const theme = find('#theme');
function useTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  theme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
  find('meta[name="theme-color"]').content = dark ? '#191916' : '#fbfaf5';
}
let saved;
try { saved = localStorage.getItem('vt-theme'); } catch {}
useTheme(saved === 'dark');
theme.hidden = false;
theme.addEventListener('click', () => {
  useTheme(document.documentElement.dataset.theme !== 'dark');
  try { localStorage.setItem('vt-theme', document.documentElement.dataset.theme); } catch {}
});

const menu = find('#menu');
const links = all('#nav a');
const sections = [...links.map(link => find(link.hash)), find('#contact')];
menu.hidden = false;
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) links[0].focus({preventScroll:true});
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});
matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));
function updateNav() {
  let visible = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= Math.min(225, window.innerHeight * .4)) visible = section;
  }
  for (const link of links) {
    if (link.hash === '#' + visible.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
updateNav();
window.addEventListener('scroll', updateNav, {passive:true});
window.addEventListener('resize', updateNav);

// Leadership details are inserted only when that part of the journey is requested.
const tabs = all('.journey-tabs button');
const panels = all('.panel');
function chooseJourney(id) {
  if (!panels.some(panel => panel.id === id)) return;
  const leadership = find('#leadership');
  if (id === 'leadership') leadership.replaceChildren(find('#service-roles').content.cloneNode(true));
  else leadership.replaceChildren();
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.getAttribute('aria-controls') === id));
  for (const panel of panels) panel.hidden = panel.id !== id;
}
find('.journey-tabs').hidden = false;
chooseJourney('education');
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    const id = tab.getAttribute('aria-controls');
    chooseJourney(id);
    history.replaceState(null, '', '#' + id);
  });
}
function checkHash() {
  const id = location.hash.slice(1);
  if (!panels.some(panel => panel.id === id)) {
    if (id === 'home' || id === 'about') chooseJourney('education');
    return;
  }
  chooseJourney(id);
  find('#journey').scrollIntoView();
}
window.addEventListener('hashchange', checkHash);

checkHash();

function filters(selector, items, matches) {
  const group = find(selector);
  const buttons = [...group.querySelectorAll('button')];
  const records = all(items);
  const status = document.createElement('span');
  status.className = 'visually-hidden';
  status.setAttribute('role','status');
  group.after(status);
  function choose(active) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
    for (const record of records) record.hidden = !matches(record, active.dataset.mode);
    status.textContent = records.filter(item => !item.hidden).length + ' results shown';
  }
  group.hidden = false;
  for (const button of buttons) button.addEventListener('click', () => choose(button));
  choose(buttons[0]);
}
filters('#project-filters', '.project', (item, mode) => mode === 'all' || !item.classList.contains('more'));
filters('#achievement-filters', '.milestone', (item, mode) => mode === 'all' || item.dataset.type === mode);

// The browser models the firmware at steady state, with the sensor already averaged.
function setupLighting() {
  const slider = find('#light');
  const occupied = find('#occupied');
  function update() {
    const fraction = slider.valueAsNumber / 100;
    const reading = Math.round(fraction * 4095);
    const duty = occupied.checked ? Math.max(3, 255 - Math.floor(reading * 255 / 4095)) : 0;
    const percent = Math.round(duty * 100 / 255);
    find('#power').value = percent + '%';
    find('#sunlight').textContent = slider.value + '%';
    slider.setAttribute('aria-valuetext', slider.value + '% daylight');
    find('#daylight').style.opacity = fraction * .8;
    find('#person').style.opacity = occupied.checked ? 1 : 0;
    find('#beam').style.opacity = .77 * duty / 255;
    find('#bulb').style.opacity = duty ? 1 : 0;
  }
  slider.addEventListener('input', update);
  occupied.addEventListener('change', update);
  update();
}

const details = find('#detail');
const photo = find('#photo');
if (typeof details.showModal === 'function') {
  find('#enlarge').addEventListener('click', () => photo.showModal());
  for (const link of all('[data-project]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const id = link.dataset.project;
      const primary = find('.project [data-project="' + id + '"]');
      find('#project-title').textContent = primary.textContent.trim();
      find('#project-category').textContent = primary.closest('article').querySelector('.category').textContent;
      find('#case').replaceChildren(document.getElementById(id).content.cloneNode(true));
      find('#source').href = primary.href;
      if (id === 'lighting') setupLighting();
      details.showModal();
      details.scrollTop = 0;
    });
  }
  for (const dialog of [details,photo]) {
    dialog.addEventListener('click', event => {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  }
}
