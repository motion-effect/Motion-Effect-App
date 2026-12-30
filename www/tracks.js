/* Multi-track: daftar track disimpan di project.tracks, klip menunjuk lewat clip.track. */
(function (g) {
  const NAMES = { visual: 'Video', audio: 'Audio', text: 'Text' };
  const kind = c => c.type === 'audio' || c.type === 'text' ? c.type : 'visual';
  const list = p => p.tracks || (p.tracks = Object.keys(NAMES).map(k => ({ id: k, kind: k })));
  const of = (p, c) => list(p).find(t => t.id === c.track) || list(p).find(t => t.id === kind(c));
  // Track paling atas di timeline digambar paling akhir (lapisan teratas).
  const shown = (p, clips) => clips.filter(c => !of(p, c).hidden)
    .sort((a, b) => list(p).indexOf(of(p, b)) - list(p).indexOf(of(p, a)));
  const volume = (p, c) => of(p, c).muted || of(p, c).hidden ? 0 : Math.max(0, Math.min(1, Number(c.volume ?? 1)));
  function guard(p, before, clips) {
    const locked = arr => JSON.stringify(arr.filter(c => of(p, c).locked));
    if (locked(before) !== locked(clips)) throw new Error('Track terkunci');
  }
  function action(p, name, id) {
    const all = list(p);
    if (name === 'trk-add') all.splice(all.findIndex(t => t.kind === id), 0, { id: id + Date.now().toString(36), kind: id });
    else if (name === 'trk-del') all.splice(all.findIndex(t => t.id === id), 1);
    else {
      const t = all.find(x => x.id === id), key = { 'trk-hide': 'hidden', 'trk-mute': 'muted', 'trk-lock': 'locked' }[name];
      t[key] = !t[key];
    }
  }
  function html(p, clips, bar) {
    const all = list(p);
    const btn = (a, id, icon, label, on) => `<button type="button" class="trk${on ? ' on' : ''}" data-action="${a}" data-track="${id}" title="${label}" aria-label="${label}" aria-pressed="${!!on}">${icon}</button>`;
    return all.map(t => {
      const items = clips.filter(c => of(p, c) === t);
      const no = all.filter(x => x.kind === t.kind);
      return `<div class="ve-track" data-id="${t.id}" data-kind="${t.kind}"><div class="ve-track-head">${NAMES[t.kind]} ${no.length - no.indexOf(t)}<br>
        ${t.kind !== 'audio' ? btn('trk-hide', t.id, '👁', 'Sembunyikan', t.hidden) : ''}${t.kind !== 'text' ? btn('trk-mute', t.id, '🔇', 'Bisukan', t.muted) : ''}${btn('trk-lock', t.id, '🔒', 'Kunci', t.locked)}${t.id !== t.kind && !items.length ? btn('trk-del', t.id, '✕', 'Hapus track') : ''}</div>
        <div class="ve-track-content">${items.map(bar).join('')}</div></div>`;
    }).join('') + `<div class="ve-track-head">${Object.keys(NAMES).map(k => btn('trk-add', k, '＋' + NAMES[k], 'Tambah track ' + NAMES[k])).join(' ')}</div>`;
  }
  function drop(p, clip, root, y) {
    for (const row of root.querySelectorAll('.ve-track')) {
      const r = row.getBoundingClientRect();
      if (y < r.top || y > r.bottom || row.dataset.kind !== kind(clip)) continue;
      const t = list(p).find(x => x.id === row.dataset.id);
      if (!t.locked && t !== of(p, clip)) clip.track = t.id;
    }
  }
  g.METracks = { list, of, shown, volume, guard, action, html, drop };
})(window);
