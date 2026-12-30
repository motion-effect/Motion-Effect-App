require('./www/keyframes.js'); const K = globalThis.MEKeyframes, assert = require('assert');
const c = { start: 2, duration: 4 };
K.set(c, 2, { x: 0 }); K.set(c, 6, { x: 40 });
assert.equal(K.at(c, 4).x, 20);
K.set(c, 2, { ease: 'easeIn' }); assert.equal(K.at(c, 4).x, 10);
const t = { ...c, start: 4, duration: 2 }; K.split(c, t, 2); c.duration = 2;
assert.equal(K.at(t, 4).x, 10); assert.equal(K.at(t, 6).x, 40); assert.equal(K.at(c, 4).x, 10);
K.remove(c, 2); K.remove(c, 4); assert.equal(c.keyframes.length, 0);
console.log('LULUS');
// split tidak boleh mengubah bentuk animasi, untuk semua jenis easing
for (const e of ['easeIn', 'easeInOut', [.34, 1.45, .64, 1]]) {
  const h = { start: 0, duration: 4 }; K.set(h, 0, { x: 0 }); K.set(h, 4, { x: 100 }); K.ease(h, 0, e);
  const whole = [.5, 1, 2, 3].map(t => K.at(h, t).x), tail = { ...h, start: 1.5, duration: 2.5 };
  K.split(h, tail, 1.5); h.duration = 1.5;
  [.5, 1, 2, 3].forEach((t, i) => assert(Math.abs(K.at(t < 1.5 ? h : tail, t).x - whole[i]) < 1e-6));
}
const s = { start: 0, duration: 4 }, d = { start: 0, duration: 4 };
K.set(s, 0, { x: 5 }); K.set(s, 1, { x: 9 }); K.copy(s, 0, true); K.paste(d, 2);
assert.deepStrictEqual(d.keyframes.map(k => [k.t, k.x]), [[2, 5], [3, 9]]);
console.log('LULUS split+salin/tempel');
