/* Mesin keyframe. keyframes: [{t (detik dari awal klip), ease, x, y, scale, rotation, opacity}] */
(function (g) {
  const D = { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 };
  const E = { linear: p => p, easeIn: p => p * p, easeOut: p => p * (2 - p),
    easeInOut: p => p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p) };
  const EPS = 0.05;
  // Cubic bezier [x1,y1,x2,y2]: cari parameter u untuk waktu p, lalu ambil nilai y.
  function bezier([x1, y1, x2, y2], p) {
    const at = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const u = (lo + hi) / 2; if (at(x1, x2, u) < p) lo = u; else hi = u; }
    return at(y1, y2, (lo + hi) / 2);
  }
  const curve = (ease, p) => Array.isArray(ease) ? bezier(ease, p) : (E[ease] || E.linear)(p);
  // range = potongan kurva asli yang dipakai setelah klip di-split.
  function eased(k, p) {
    if (!k.range) return curve(k.ease, p);
    const [u0, u1] = k.range, a = curve(k.ease, u0), d = curve(k.ease, u1) - a;
    return Math.abs(d) < 1e-6 ? p : (curve(k.ease, u0 + (u1 - u0) * p) - a) / d;
  }
  const base = c => Object.fromEntries(Object.keys(D).map(k => [k, Number(c[k] ?? D[k])]));
  function sample(c, t) {
    const f = c.keyframes;
    if (!f || !f.length) return base(c);
    let i = f.findIndex(k => k.t > t);
    const a = i < 0 ? f[f.length - 1] : f[Math.max(0, i - 1)], b = i < 0 ? a : f[i];
    const p = a === b ? 0 : eased(a, (t - a.t) / (b.t - a.t));
    const v = Object.fromEntries(Object.keys(D).map(k => [k, a[k] + (b[k] - a[k]) * p]));
    v.opacity = Math.min(1, Math.max(0, v.opacity)); v.scale = Math.max(0, v.scale);
    return v;
  }
  const local = (c, time) => Math.min(c.duration, Math.max(0, time - c.start));
  const find = (c, t) => (c.keyframes || []).find(k => Math.abs(k.t - t) < EPS);
  function set(c, time, patch = {}) {
    const t = local(c, time), old = find(c, t);
    const next = { ...sample(c, t), t: old ? old.t : t, ease: old?.ease || 'linear', ...patch };
    c.keyframes = [...(c.keyframes || []).filter(k => k !== old), next].sort((a, b) => a.t - b.t);
  }
  function remove(c, time) {
    const old = find(c, local(c, time));
    if (!old) return;
    if (c.keyframes.length === 1) Object.assign(c, sample(c, old.t));
    c.keyframes = c.keyframes.filter(k => k !== old);
  }
  function split(head, tail, at) {
    if (!head.keyframes?.length) return;
    const a = head.keyframes.filter(k => k.t < at).pop(), b = head.keyframes.find(k => k.t >= at);
    const cut = { ...sample(head, at), ease: a?.ease || 'linear' };
    let before = a;
    if (a && b) {
      const [r0, r1] = a.range || [0, 1], m = r0 + (r1 - r0) * (at - a.t) / (b.t - a.t);
      cut.range = [m, r1]; before = { ...a, range: [r0, m] };
    }
    tail.keyframes = [{ ...cut, t: 0 }, ...head.keyframes.filter(k => k.t > at).map(k => ({ ...k, t: k.t - at }))];
    head.keyframes = [...head.keyframes.filter(k => k.t < at).map(k => k === a ? before : k), { ...cut, t: at }];
  }
  let clipboard = [];
  function copy(c, time, all) {
    const one = find(c, local(c, time)), src = all ? c.keyframes || [] : one ? [one] : [];
    if (src.length) clipboard = src.map(k => ({ ...k, t: k.t - src[0].t }));
  }
  function paste(c, time) {
    const from = local(c, time);
    for (const k of clipboard) {
      const t = from + k.t;
      if (t > c.duration + EPS) continue;
      c.keyframes = [...(c.keyframes || []).filter(o => Math.abs(o.t - t) >= EPS), { ...k, t }].sort((a, b) => a.t - b.t);
    }
  }
  const ease = (c, time, value) => find(c, local(c, time)) && set(c, time, { ease: value, range: undefined });
  const at = (c, time) => c && ({ ...c, ...sample(c, local(c, time)) });
  function panel(c, time) {
    const k = find(c, local(c, time)), s = sample(c, local(c, time));
    const slider = (n, l) => `<label class="ve-field">${l} <output>${Math.round(s[n])}%</output><input type="range" min="-100" max="100" data-field="${n}" value="${s[n]}"></label>`;
    return `<section class="ve-field">${slider('x', 'Posisi X')}${slider('y', 'Posisi Y')}
      <button type="button" class="btn" data-action="kf-add">◆ Pasang keyframe</button>
      <button type="button" class="btn" data-action="kf-del" ${k ? '' : 'disabled'}>Hapus keyframe</button>
      ${g.MEGraph ? g.MEGraph.html(k, clipboard.length) : ''}
      ${k ? `<select data-field="ease" aria-label="Easing">${Object.keys(E).map(n => `<option ${n === k.ease ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}
      <small>${(c.keyframes || []).length} keyframe</small></section>`;
  }
  g.MEKeyframes = { D, sample, set, remove, split, at, panel, copy, paste, ease, curve, find: (c, time) => find(c, local(c, time)) };
})(typeof window === 'undefined' ? globalThis : window);
