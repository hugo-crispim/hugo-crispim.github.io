const copyButton = document.getElementById('copy-email');
let statusTimeout;
copyButton.addEventListener('click', async () => {
  const status = document.getElementById('copy-status');
  clearTimeout(statusTimeout);
  try {
    await navigator.clipboard.writeText('hugocrispim.writer@gmail.com');
    status.textContent = 'Copied!';
  } catch {
    status.textContent = 'Select the email above to copy it.';
  }
  statusTimeout = setTimeout(() => { status.textContent = ''; }, 5000);
});

// A sample or case study keeps its own shareable URL. Switching tabs should
// still leave just a single Back step to return to the original page position.
const viewers = [...document.querySelectorAll('.work-viewer')];
const links = [...document.querySelectorAll('.work-link, .skill-work, .case-link')];
let returnToLink;
const tabHash = tab => '#' + tab.id.slice(4);

const projects = [...document.querySelectorAll('.project-picker a')];

function syncViewer() {
  const project = projects.find(link => link.hash === location.hash);
  const sectionHash = project ? '#creative' : location.hash;
  if (project) {
    for (const link of projects) {
      if (project === link) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      document.getElementById(link.getAttribute('aria-controls')).hidden = link !== project;
    }
  }
  const tab = viewers.flatMap(viewer => [...viewer.querySelectorAll('[role="tab"]')])
    .find(item => tabHash(item) === sectionHash);
  const viewer = tab?.closest('dialog');
  for (const other of viewers) {
    if (other !== viewer && other.open) other.close();
  }
  if (!viewer) return;
  for (const item of viewer.querySelectorAll('[role="tab"]')) {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
  }
  viewer.querySelector('.viewer-body').scrollTop = 0;
  if (!viewer.open) {
    returnToLink = links.find(link => link === document.activeElement) ||
      document.querySelector('.impact-card[href="' + tabHash(tab) + '"]') ||
      links.find(link => link.hash === location.hash);
    viewer.showModal();
  }
  if (!project || document.activeElement !== project) tab.focus({ preventScroll: true });
}

function dismissViewer(viewer) {
  if (history.state?.fromWorkLink) {
    history.back();
    return;
  }
  // Visitors arriving from a shared case study return to the case study grid.
  const section = viewer.id === 'case-viewer' ? '#impact' : '';
  history.replaceState(null, '', location.pathname + location.search + section);
  viewer.close();
  if (section) document.querySelector(section).scrollIntoView({ behavior: 'instant' });
}

if (viewers.length && viewers.every(viewer => typeof viewer.showModal === 'function')) {
  document.documentElement.classList.add('has-work-viewer');
  for (const choice of projects) {
    choice.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      choice.focus({ preventScroll: true });
      history.replaceState(history.state, '', choice.hash);
      syncViewer();
    });
  }
  for (const link of links) {
    if (link.dataset.sample) link.href = '#' + link.dataset.sample;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      link.focus({ preventScroll: true });
      history.pushState({ fromWorkLink: true }, '', link.hash);
      syncViewer();
    });
  }
  for (const viewer of viewers) {
    const tabs = [...viewer.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        history.replaceState(history.state, '', tabHash(tab));
        syncViewer();
      });
      tab.addEventListener('keydown', event => {
        const count = tabs.length;
        const next = {
          ArrowLeft: (index + count - 1) % count,
          ArrowRight: (index + 1) % count,
          Home: 0,
          End: count - 1
        }[event.key];
        if (!Number.isInteger(next)) return;
        event.preventDefault();
        tabs[next].click();
      });
    });
    viewer.querySelector('.viewer-close').addEventListener('click', () => dismissViewer(viewer));
    viewer.addEventListener('cancel', event => {
      event.preventDefault();
      dismissViewer(viewer);
    });
    viewer.addEventListener('click', event => {
      if (event.target === viewer) dismissViewer(viewer);
    });
    viewer.addEventListener('close', () => {
      if (!viewer.open && document.activeElement === document.body) returnToLink?.focus({ preventScroll: true });
    });
  }
  window.addEventListener('popstate', syncViewer);
  window.addEventListener('hashchange', syncViewer);
  syncViewer();
}

// As an earlier role collapses, keep the newly selected summary in view.
document.querySelectorAll('.job').forEach(job => {
  job.addEventListener('toggle', () => {
    if (!job.open) return;
    const rect = job.getBoundingClientRect();
    if (rect.top < 0 || rect.top > window.innerHeight * .74) {
      job.scrollIntoView({ block: 'start' });
    }
  });
});

// Scenario controls only affect the example in their own panel.
document.querySelectorAll('[data-switcher]').forEach(board => {
  const controls = board.querySelectorAll('button[aria-controls]');
  controls.forEach(button => button.addEventListener('click', () => {
    controls.forEach(item => {
      const active = item === button;
      item.setAttribute('aria-pressed', String(active));
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    });
  }));
});
