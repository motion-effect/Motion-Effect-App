
/* Motion Effect OTA Update Center
 * Capacitor Live Update 9.2.0
 */
(function (g) {
  'use strict';

  const BASE = 'https://motion-effect-app.web.app/updates/';
  const STORAGE = {
    history: 'me_update_history',
    previous: 'me_update_prev',
    pending: 'me_update_pending'
  };

  const VERSION = String(g.ME_VERSION || '1.0.0');
  const VERSION_RE = /^\d+\.\d+\.\d+$/;
  const BUNDLE_RE = /^[a-zA-Z0-9._-]+$/;
  const CHECKSUM_RE = /^[a-f0-9]{64}$/;
  const SIGNATURE_RE = /^[A-Za-z0-9+/]+={0,2}$/;

  const newer = (a, b) =>
    a.localeCompare(b, undefined, { numeric: true }) > 0;

  function read(store, key, fallback) {
    try {
      const value = JSON.parse(store.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  }

  function write(store, key, value) {
    store.setItem(key, JSON.stringify(value));
  }

  function create({ plugin, fetcher, store, version }) {
    const get = (key, fallback) => read(store, key, fallback);
    const put = (key, value) => write(store, key, value);

    function history() {
      const items = get(STORAGE.history, []);
      return Array.isArray(items) ? items : [];
    }

    function log(version, status) {
      const entry = {
        version,
        status,
        at: new Date().toISOString()
      };

      put(STORAGE.history, [entry, ...history()].slice(0, 30));
    }

    function validateManifest(m) {
      if (!m || typeof m !== 'object') {
        throw new Error('Manifest tidak valid.');
      }

      if (!VERSION_RE.test(m.version || '')) {
        throw new Error('Format versi tidak valid.');
      }

      if (!BUNDLE_RE.test(m.bundleId || '') ||
          m.bundleId === 'public') {
        throw new Error('Bundle ID tidak valid.');
      }

      if (m.bundleId !== m.version) {
        throw new Error('Bundle ID tidak cocok dengan versi.');
      }

      let url;

      try {
        url = new URL(m.url);
      } catch {
        throw new Error('URL bundle tidak valid.');
      }

      const base = new URL(BASE);

      if (
        url.origin !== base.origin ||
        !url.pathname.startsWith(base.pathname) ||
        !/^bundle-[\d.]+\.zip$/.test(
          url.pathname.slice(base.pathname.length)
        ) ||
        url.search ||
        url.hash
      ) {
        throw new Error('Alamat bundle tidak diizinkan.');
      }

      if (!CHECKSUM_RE.test(m.checksum || '')) {
        throw new Error('Checksum tidak valid.');
      }

      if (
        typeof m.signature !== 'string' ||
        !SIGNATURE_RE.test(m.signature) ||
        m.signature.length < 100
      ) {
        throw new Error('Signature tidak valid.');
      }

      if (
        !Number.isSafeInteger(m.minimumNativeVersion) ||
        m.minimumNativeVersion < 1
      ) {
        throw new Error('Minimum native version tidak valid.');
      }

      if (
        !Number.isSafeInteger(m.size) ||
        m.size <= 0
      ) {
        throw new Error('Ukuran bundle tidak valid.');
      }

      if (
        typeof m.releaseDate !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(m.releaseDate)
      ) {
        throw new Error('Tanggal rilis tidak valid.');
      }

      if (
        typeof m.releaseNotes !== 'string' ||
        m.releaseNotes.length > 2000
      ) {
        throw new Error('Catatan rilis tidak valid.');
      }

      if (typeof m.mandatory !== 'boolean') {
        throw new Error('Status mandatory tidak valid.');
      }

      return m;
    }

    async function check() {
      const response = await fetcher(
        BASE + 'manifest.json?t=' + Date.now(),
        { cache: 'no-store' }
      );

      if (!response.ok) {
        throw new Error('Server menjawab ' + response.status);
      }

      const manifest = validateManifest(await response.json());

      const nativeResult = await plugin.getVersionCode();
      const nativeVersion = Number(nativeResult.versionCode);

      if (!Number.isSafeInteger(nativeVersion) || nativeVersion < 1) {
        throw new Error('Versi native tidak dapat dibaca.');
      }

      return {
        ...manifest,
        available: newer(manifest.version, version),
        needsApk: nativeVersion < manifest.minimumNativeVersion
      };
    }

    async function download(manifest, onProgress) {
      if (!manifest || !manifest.available) {
        throw new Error('Tidak ada pembaruan yang tersedia.');
      }

      if (manifest.needsApk) {
        throw new Error('Pembaruan ini membutuhkan APK baru.');
      }

      let listener = null;

      try {
        listener = await plugin.addListener(
          'downloadBundleProgress',
          event => {
            if (typeof event.progress === 'number') {
              onProgress?.(
                Math.max(0, Math.min(1, event.progress))
              );
            }
          }
        );

        const downloaded = await plugin.getDownloadedBundles();

        if (!downloaded.bundleIds.includes(manifest.bundleId)) {
          await plugin.downloadBundle({
            url: manifest.url,
            bundleId: manifest.bundleId,
            checksum: manifest.checksum,
            signature: manifest.signature
          });
        }

        // Simpan bundle yang sedang digunakan sebagai pemulihan.
        const current = await plugin.getCurrentBundle();

        put(STORAGE.previous, current.bundleId);
        put(STORAGE.pending, manifest.version);

        await plugin.setNextBundle({
          bundleId: manifest.bundleId
        });

        log(manifest.version, 'diunduh');
        return true;

      } catch (error) {
        log(manifest.version, 'gagal: ' + error.message);
        throw error;

      } finally {
        if (listener) {
          try {
            await listener.remove();
          } catch (error) {
            console.warn('[Motion Effect OTA] Listener cleanup:', error);
          }
        }
      }
    }

    async function ready() {
      const result = await plugin.ready();
      const pending = get(STORAGE.pending, null);

      if (result.rollback) {
        log(pending || '?', 'gagal dijalankan, rollback otomatis');

        put(STORAGE.pending, null);

      } else if (pending === version) {
        log(version, 'berhasil dipasang');

        put(STORAGE.pending, null);
      }

      // Jangan menghapus bundle pemulihan.
      const keep = new Set([
        result.currentBundleId,
        get(STORAGE.previous, null)
      ].filter(Boolean));

      const downloaded = await plugin.getDownloadedBundles();

      for (const id of downloaded.bundleIds) {
        if (!keep.has(id)) {
          try {
            await plugin.deleteBundle({ bundleId: id });
          } catch (error) {
            console.warn(
              '[Motion Effect OTA] Gagal membersihkan bundle:',
              id,
              error
            );
          }
        }
      }

      return result;
    }

    async function rollback() {
      const previous = get(STORAGE.previous, null);

      if (previous === undefined) {
        throw new Error('Tidak ditemukan bundle pemulihan.');
      }

      await plugin.setNextBundle({
        bundleId: previous
      });

      put(STORAGE.pending, null);
      log(version, 'rollback manual');

      await plugin.reload();
    }

    async function apply() {
      await plugin.reload();
    }

    return {
      check,
      download,
      ready,
      rollback,
      apply,
      history
    };
  }

  g.MEUpdate = { create };

  if (typeof document === 'undefined') return;

  const native = g.Capacitor?.isNativePlatform?.() === true;
  const plugin = native ? g.MELiveUpdate : null;

  let updater = null;
  let readyPromise = null;

  if (plugin) {
    try {
      updater = create({
        plugin,
        fetcher: (...args) => g.fetch(...args),
        store: g.localStorage,
        version: VERSION
      });

      // Panggil segera setelah bootstrap aplikasi selesai.
      // Jangan menunggu event load atau keberadaan VideoEditor.
      readyPromise = updater.ready().catch(error => {
        console.error('[Motion Effect OTA] Startup error:', error);
        throw error;
      });

    } catch (error) {
      console.error('[Motion Effect OTA] Initialization error:', error);
    }
  }

  const el = (tag, text, onClick) => {
    const element = document.createElement(tag);
    element.textContent = text;

    if (onClick) {
      element.className = 'btn';
      element.type = 'button';
      element.addEventListener('click', onClick);
    }

    return element;
  };

  let latest = null;
  let box = null;
  let status = null;
  let actions = null;
  let historyList = null;
  let checking = false;
  let bannerTimer = null;

  const editing = () => {
    const editor = document.getElementById('editor');
    return !!editor && !!editor.offsetParent;
  };

  function drawHistory() {
    if (!historyList || !updater) return;

    const items = updater.history();

    historyList.replaceChildren(
      ...items.map(item => {
        const date = String(item.at || '').slice(0, 10);
        const version = item.version || '?';
        const state = item.status || '';

        return el(
          'li',
          `${date} · ${version} · ${state}`
        );
      })
    );
  }

  function showError(message) {
    if (status) {
      status.textContent = message;
    }
  }

  async function check() {
    if (!updater || checking) return;

    checking = true;

    if (status) status.textContent = 'Memeriksa pembaruan…';
    if (actions) {
      actions.replaceChildren(
        el('button', 'Memeriksa…')
      );
    }

    try {
      await readyPromise;

      latest = await updater.check();

      if (!latest.available) {
        showError('Motion Effect sudah menggunakan versi terbaru.');

        actions?.replaceChildren(
          el('button', 'Periksa lagi', check)
        );

      } else {
        showError(
          `Versi ${latest.version} tersedia. ` +
          `${(latest.size / 1048576).toFixed(1)} MB. ` +
          `${latest.releaseDate}. ${latest.releaseNotes}`
        );

        if (latest.needsApk) {
          showError(
            'Pembaruan ini membutuhkan APK baru. ' +
            'Update web tidak dapat diterapkan pada versi native ini.'
          );

          actions?.replaceChildren();

        } else {
          actions?.replaceChildren(
            el('button', 'Unduh pembaruan', download)
          );
        }
      }

    } catch (error) {
      showError('Gagal memeriksa pembaruan: ' + error.message);

      actions?.replaceChildren(
        el('button', 'Coba lagi', check)
      );

    } finally {
      checking = false;
    }
  }

  async function download() {
    if (!updater || !latest) return;

    if (editing()) {
      showError(
        'Selesaikan pekerjaan editor terlebih dahulu sebelum mengunduh update.'
      );
      return;
    }

    actions?.replaceChildren();

    const progress = document.createElement('progress');
    progress.max = 1;
    progress.value = 0;
    actions?.append(progress);

    try {
      await readyPromise;

      await updater.download(latest, value => {
        progress.value = value;
        showError(
          `Mengunduh pembaruan: ${Math.round(value * 100)}%`
        );
      });

      showError(
        'Pembaruan berhasil diunduh dan siap diterapkan.'
      );

      actions?.replaceChildren(
        el('button', 'Pasang sekarang', apply)
      );

    } catch (error) {
      showError('Unduhan gagal: ' + error.message);

      actions?.replaceChildren(
        el('button', 'Coba lagi', download)
      );
    }

    drawHistory();
  }

  async function apply() {
    if (!updater) return;

    if (editing()) {
      showError(
        'Update ditunda karena editor masih digunakan. ' +
        'Simpan proyek dan tutup editor terlebih dahulu.'
      );
      return;
    }

    if (!g.confirm(
      'Terapkan pembaruan sekarang? ' +
      'Halaman akan dimuat ulang. Pastikan pekerjaan sudah disimpan.'
    )) return;

    try {
      await updater.apply();
    } catch (error) {
      showError('Gagal menerapkan update: ' + error.message);
    }
  }

  async function manualRollback() {
    if (!updater) return;

    if (editing()) {
      showError('Tutup editor sebelum melakukan rollback.');
      return;
    }

    if (!g.confirm(
      'Kembalikan Motion Effect ke bundle sebelumnya?'
    )) return;

    try {
      await updater.rollback();
    } catch (error) {
      showError('Rollback gagal: ' + error.message);
    }
  }

  function removeBanner() {
    document.getElementById('meUpdateBanner')?.remove();

    if (bannerTimer) {
      clearTimeout(bannerTimer);
      bannerTimer = null;
    }
  }

  function banner() {
    if (!latest?.available || !box) return;

    if (editing()) {
      bannerTimer = setTimeout(banner, 5000);
      return;
    }

    if (document.getElementById('meUpdateBanner')) return;

    const element = el(
      'div',
      `Pembaruan Motion Effect ${latest.version} tersedia.`
    );

    element.id = 'meUpdateBanner';

    element.style.cssText =
      'position:fixed;left:12px;right:12px;bottom:90px;' +
      'z-index:9999;padding:14px;border-radius:12px;' +
      'background:#2a1d52;color:#fff;' +
      'box-shadow:0 8px 30px rgba(0,0,0,.25)';

    element.append(
      el('button', 'Lihat pembaruan', () => {
        removeBanner();
        g.navigate?.('settings');
        showError(
          `Versi ${latest.version} tersedia. Buka pusat pembaruan untuk mengunduhnya.`
        );
      })
    );

    if (!latest.mandatory) {
      element.append(
        el('button', 'Nanti', removeBanner)
      );
    }

    document.body.append(element);
  }

  function initializeCenter() {
    box = document.getElementById('meUpdateCenter');

    if (!box) return;

    status = el(
      'p',
      updater
        ? 'Pusat pembaruan siap.'
        : 'Pembaruan OTA hanya tersedia pada aplikasi Android.'
    );

    actions = el('div', '');
    historyList = el('ul', '');

    box.append(
      el('h2', 'Pembaruan aplikasi'),
      el('p', 'Versi saat ini: ' + VERSION),
      status,
      actions,
      el('h3', 'Riwayat pembaruan'),
      historyList
    );

    if (!updater) return;

    actions.append(
      el('button', 'Periksa pembaruan', check),
      el('button', 'Kembali ke versi sebelumnya', manualRollback)
    );

    drawHistory();
  }

  g.addEventListener('load', async () => {
    initializeCenter();

    if (!updater) return;

    try {
      await readyPromise;

      drawHistory();

      // Pengecekan otomatis hanya bila pusat pembaruan tersedia.
      if (box) {
        await check();

        if (latest?.available) {
          banner();
        }
      }

    } catch (error) {
      showError(
        'Inisialisasi pembaruan gagal: ' + error.message
      );
    }
  });

})(typeof window === 'undefined' ? globalThis : window);
