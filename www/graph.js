/* Graph editor bezier, preset easing, dan tombol salin/tempel keyframe. */
(function (g) {
  const STORE = 'me_easing_presets';
  const START = { linear: [1/3, 1/3, 2/3, 2/3], easeIn: [1/3, 0, 2/3, 1/3], easeOut: [1/3, 2/3, 2/3, 1], easeInOut: [.45, 0, .55, 1] };
  const BUILTIN = [{ name: 'Halus', v: [.25, .1, .25, 1] }, { name: 'Membal', v: [.34, 1.45, .64, 1] }, { name: 'Antisipasi', v: [.36, -.4, .66, 1] }];
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; } };
  const write = list => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const X = p => 20 + p * 160, Y = v => 150 - v * 100;
  const path = f => Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${X(i / 40)} ${Y(f(i / 40))}`).join('');
  const handles = v => [0, 1].map(i => `<line x1="${X(i)}" y1="${Y(i)}" x2="${X(v[2*i])}" y2="${Y(v[2*i+1])}" stroke="#888"/><circle data-h="${i}" cx="${X(v[2*i])}" cy="${Y(v[2*i+1])}" r="10" fill="#8b6cff"/>`).join('');
  const button = (a, label, extra = '') => `<button type="button" class="btn" data-action="${a}" ${extra}>${label}</button>`;
  function html(k, copied) {
    let out = `<div>${k ? button('kf-copy', 'Salin') : ''}${button('kf-copyall', 'Salin semua')}${button('kf-paste', 'Tempel', copied ? '' : 'disabled')}</div>`;
    if (!k) return out;
    const v = Array.isArray(k.ease) ? k.ease : START[k.ease] || START.linear;
    out += `<svg id="meGraph" viewBox="0 0 200 200" data-v="${v}" style="width:100%;max-width:260px;touch-action:none;border:1px solid #555;border-radius:8px" aria-label="Kurva easing">
      <path class="curve" d="${path(p => g.MEKeyframes.curve(k.ease, p))}" fill="none" stroke="currentColor" stroke-width="2"/><g>${handles(v)}</g></svg>
      ${button('kf-bezier', '', 'hidden')}<div>${[...BUILTIN, ...read()].map((p, i) => button('kf-preset', esc(p.name), `data-i="${i}"`)).join('')}</div>
      <div><input id="mePreset" maxlength="24" placeholder="Nama preset" aria-label="Nama preset">${button('kf-save', 'Simpan preset')}${read().length ? button('kf-unpreset', 'Hapus preset terakhir') : ''}</div>`;
    return out;
  }
  function run(el, clip, time, root) {
    const K = g.MEKeyframes, a = el.dataset.action.slice(3);
    if (a === 'add') K.set(clip, time);
    else if (a === 'del') K.remove(clip, time);
    else if (a === 'copy' || a === 'copyall') K.copy(clip, time, a === 'copyall');
    else if (a === 'paste') K.paste(clip, time);
    else if (a === 'bezier') K.ease(clip, time, root.querySelector('#meGraph').dataset.v.split(',').map(Number));
    else if (a === 'preset') K.ease(clip, time, [...[...BUILTIN, ...read()][el.dataset.i].v]);
    else if (a === 'unpreset') write(read().slice(0, -1));
    else if (a === 'save') {
      const name = root.querySelector('#mePreset').value.trim(), svg = root.querySelector('#meGraph');
      if (name) write([...read().filter(p => p.name !== name), { name, v: svg.dataset.v.split(',').map(Number) }]);
    }
  }
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest?.('#meGraph [data-h]');
    if (h) { drag = { svg: h.closest('svg'), i: Number(h.dataset.h) }; e.preventDefault(); }
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = drag.svg.getBoundingClientRect(), v = drag.svg.dataset.v.split(',').map(Number);
    const clamp = (n, lo, hi) => Math.round(Math.min(hi, Math.max(lo, n)) * 1000) / 1000;
    v[2 * drag.i] = clamp(((e.clientX - r.left) / r.width * 200 - 20) / 160, 0, 1);
    v[2 * drag.i + 1] = clamp((150 - (e.clientY - r.top) / r.height * 200) / 100, -.5, 1.5);
    drag.svg.dataset.v = v;
    drag.svg.querySelector('g').innerHTML = handles(v);
    drag.svg.querySelector('.curve').setAttribute('d', path(p => g.MEKeyframes.curve(v, p)));
    drag.moved = true;
  });
  const end = () => { if (drag?.moved) drag.svg.parentElement.querySelector('[data-action="kf-bezier"]').click(); drag = null; };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  g.MEGraph = { html, run };
})(window);
