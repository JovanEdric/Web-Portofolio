const toggle = document.getElementById('toggle');
const label = document.getElementById('tlabel');
const title = document.getElementById('htitle');
const originalTitle = title.textContent;

function applyMode(jaehwan) {
  document.body.classList.toggle('mode-51', jaehwan);
  title.textContent = jaehwan ? title.dataset.alternate : originalTitle;
  label.textContent = jaehwan ? '51% — JAEHWAN' : '49% — DOKJA';
  toggle.setAttribute('aria-pressed', String(jaehwan));
  toggle.setAttribute('aria-label', jaehwan ? 'Switch to Dokja mode' : 'Switch to Jaehwan mode');
}

let isTransitioning = false;

// Map the document-length paper edge onto the currently visible viewport.
function viewportSeam() {
  const paper = document.body;
  const rect = paper.getBoundingClientRect();
  const edge = getComputedStyle(paper, '::before').clipPath;
  const vertices = Array.from(edge.matchAll(/([\d.]+)% ([\d.]+)(%|px)/g), m => ({
    x: rect.left + rect.width * Number(m[1]) / 100,
    y: rect.top + (m[3] === '%' ? rect.height * Number(m[2]) / 100 : Number(m[2]))
  })).slice(0, -2);
  if (vertices.length < 2) return [{x:innerWidth*.49,y:0},{x:innerWidth*.49,y:innerHeight}];
  const at = y => {
    let i = vertices.findIndex(v => v.y >= y);
    if (i < 0) i = vertices.length - 1;
    const end = vertices[Math.max(i, 1)], start = vertices[Math.max(i-1, 0)];
    return {x:start.x + (end.x-start.x)*(y-start.y)/(end.y-start.y), y};
  };
  return [at(0), ...vertices.filter(v => v.y > 0 && v.y < innerHeight), at(innerHeight)];
}

async function toggleDualityMode() {
  if (isTransitioning) return;
  isTransitioning = true;
  const isMode51 = !document.body.classList.contains('mode-51');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const panels = document.getElementById('seam-panels');
  const anchor = Array.from(document.querySelectorAll('main section, footer')).find(el => {
    const box = el.getBoundingClientRect();
    return box.top <= innerHeight*.5 && box.bottom > innerHeight*.5;
  });
  const top = anchor?.getBoundingClientRect().top;
  try {
    let edge = isMode51 && !reduced ? viewportSeam() : null;

    if (!reduced) {
      toggle.dataset.release = isMode51 ? 'thrust' : 'fracture';
      await title.animate([{opacity:1},{opacity:0}], {duration:90, fill:'none'}).finished;
    }
    applyMode(isMode51);
    if (anchor?.offsetHeight && scrollY > 0) window.scrollBy({top:anchor.getBoundingClientRect().top - top, behavior:'instant'});
    toggle.title = isMode51 ? 'Switch to Dokja' : 'Switch to Jaehwan';
    if (reduced) return;
    edge = edge || viewportSeam();
    const seam = edge.map(p => p.x+'px '+p.y+'px').join(',');
    panels.style.setProperty('--edge-left','polygon(0 0,'+seam+',0 100%)');
    panels.style.setProperty('--edge-right','polygon(100% 0,'+seam+',100% 100%)');
    document.body.classList.toggle('seam-closing', !isMode51);
    panels.dataset.direction = isMode51 ? 'open' : 'close';
    title.animate([{opacity:0},{opacity:1}],{duration:270,easing:'ease-out'});
    await Promise.all(panels.firstElementChild.getAnimations().map(a => a.finished));
  } finally {
    delete panels.dataset.direction;
    document.body.classList.remove('seam-closing');
    delete toggle.dataset.release;
    isTransitioning = false;
  }
}

toggle.addEventListener('click', toggleDualityMode);
