
// Motion Effect OTA Release Manager
//
// Buat kunci:
// node scripts/release.js keygen
//
// Buat rilis:
// node scripts/release.js 1.0.1 "Catatan rilis" 1
// node scripts/release.js 1.0.1 "Catatan rilis" 1 --mandatory

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');

const keyFile = process.env.ME_KEY ||
  path.resolve(root, '..', 'motioneffect-keys', 'private.pem');

const hostingDir = path.join(root, 'hosting', 'updates');
const wwwDir = path.join(root, 'www');
const configFile = path.join(root, 'capacitor.config.json');

const args = process.argv.slice(2);
const mandatory = args.includes('--mandatory');
const values = args.filter(arg => arg !== '--mandatory');

const [version, notes = '', min = '1'] = values;

function fail(message) {
  console.error('\n[Motion Effect Release] ' + message);
  process.exit(1);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail('Gagal membaca ' + file + ': ' + error.message);
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

function checkVersion(value) {
  return /^\d+\.\d+\.\d+$/.test(value || '');
}

// =====================================================
// KEY GENERATION
// =====================================================

if (version === 'keygen') {
  if (values.length !== 1) {
    fail('Gunakan: node scripts/release.js keygen');
  }

  if (fs.existsSync(keyFile)) {
    fail('Private key sudah ada. Tidak akan menimpa kunci lama.');
  }

  const cfg = readJson(configFile);

  if (!cfg.plugins) cfg.plugins = {};
  if (!cfg.plugins.LiveUpdate) cfg.plugins.LiveUpdate = {};

  let keys;

  try {
    keys = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicExponent: 0x10001
    });
  } catch (error) {
    fail('Gagal membuat pasangan kunci: ' + error.message);
  }

  fs.mkdirSync(path.dirname(keyFile), { recursive: true });

  fs.writeFileSync(
    keyFile,
    keys.privateKey.export({
      type: 'pkcs8',
      format: 'pem'
    }),
    { mode: 0o600, flag: 'wx' }
  );

  // Plugin membutuhkan public key dalam format PEM.
  cfg.plugins.LiveUpdate.publicKey =
    keys.publicKey.export({
      type: 'spki',
      format: 'pem'
    }).toString();

  writeJson(configFile, cfg);

  console.log('\n================================');
  console.log(' MOTION EFFECT - KEY GENERATION');
  console.log('================================');
  console.log('Private key :', keyFile);
  console.log('Public key  : capacitor.config.json');
  console.log('\nPENTING:');
  console.log('1. Simpan backup private.pem di tempat aman.');
  console.log('2. Jangan unggah private.pem ke GitHub.');
  console.log('3. Jangan kirim private.pem kepada siapa pun.');
  console.log('4. Jangan membuat keygen ulang setelah rilis.');
  console.log('\nBerikutnya: build APK baru setelah konfigurasi disinkronkan.');
  process.exit(0);
}

// =====================================================
// RELEASE VALIDATION
// =====================================================

if (!checkVersion(version)) {
  fail('Format versi salah. Contoh: 1.0.1');
}

if (values.length > 3) {
  fail('Argumen berlebih. Periksa format perintah rilis.');
}

if (!Number.isSafeInteger(Number(min)) || Number(min) < 1) {
  fail('minimumNativeVersion harus berupa bilangan bulat positif.');
}

if (typeof notes !== 'string' || notes.length > 2000) {
  fail('Catatan rilis maksimal 2000 karakter.');
}

if (!fs.existsSync(keyFile)) {
  fail('Private key belum ditemukan. Jalankan keygen terlebih dahulu.');
}

if (!fs.existsSync(wwwDir) || !fs.existsSync(configFile)) {
  fail('Folder www atau capacitor.config.json tidak ditemukan.');
}

const cfg = readJson(configFile);
const publicKey = cfg.plugins?.LiveUpdate?.publicKey;

if (
  typeof publicKey !== 'string' ||
  !publicKey.includes('BEGIN PUBLIC KEY')
) {
  fail('Public key PEM belum terpasang di capacitor.config.json.');
}

const privateKey = fs.readFileSync(keyFile, 'utf8');

try {
  crypto.createPrivateKey(privateKey);
} catch {
  fail('Private key tidak valid atau rusak.');
}

const outputName = `bundle-${version}.zip`;
const outputFile = path.join(hostingDir, outputName);
const manifestFile = path.join(hostingDir, 'manifest.json');

if (fs.existsSync(outputFile)) {
  fail('Bundle versi ini sudah ada. Gunakan nomor versi baru.');
}

// =====================================================
// UPDATE VERSION
// =====================================================

fs.writeFileSync(
  path.join(wwwDir, 'version.js'),
  `window.ME_VERSION = '${version}';\n`,
  'utf8'
);

// =====================================================
// CREATE ZIP
// =====================================================

fs.mkdirSync(hostingDir, { recursive: true });

try {
  if (process.platform === 'win32') {
    execFileSync(
      'tar',
      [
        '-a',
        '-cf',
        outputFile,
        '-C',
        wwwDir,
        '.'
      ],
      { stdio: 'inherit' }
    );
  } else {
    execFileSync(
      'zip',
      ['-qr', outputFile, '.'],
      { cwd: wwwDir, stdio: 'inherit' }
    );
  }
} catch (error) {
  fs.rmSync(outputFile, { force: true });
  fail('Gagal membuat ZIP: ' + error.message);
}

if (!fs.existsSync(outputFile)) {
  fail('File ZIP tidak berhasil dibuat.');
}

const data = fs.readFileSync(outputFile);

if (data.length === 0) {
  fs.rmSync(outputFile, { force: true });
  fail('File ZIP kosong.');
}

// =====================================================
// SIGN BUNDLE
// =====================================================

let signature;

try {
  signature = crypto.sign(
    'sha256',
    data,
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_PADDING
    }
  ).toString('base64');
} catch (error) {
  fs.rmSync(outputFile, { force: true });
  fail('Gagal menandatangani bundle: ' + error.message);
}

const checksum = crypto
  .createHash('sha256')
  .update(data)
  .digest('hex');

// =====================================================
// VERIFY SIGNATURE BEFORE RELEASE
// =====================================================

const verified = crypto.verify(
  'sha256',
  data,
  {
    key: publicKey,
    padding: crypto.constants.RSA_PKCS1_PADDING
  },
  Buffer.from(signature, 'base64')
);

if (!verified) {
  fs.rmSync(outputFile, { force: true });
  fail('Verifikasi signature gagal. Rilis dibatalkan.');
}

// =====================================================
// CREATE MANIFEST
// =====================================================

const manifest = {
  version,
  bundleId: version,
  releaseNotes: notes,
  url: `https://motion-effect-app.web.app/updates/${outputName}`,
  size: data.length,
  checksum,
  signature,
  minimumNativeVersion: Number(min),
  releaseDate: new Date().toISOString().slice(0, 10),
  mandatory
};

writeJson(manifestFile, manifest);

// =====================================================
// RELEASE SUMMARY
// =====================================================

console.log('\n================================');
console.log(' MOTION EFFECT - RELEASE READY');
console.log('================================');
console.log('Version       :', version);
console.log('Bundle        :', outputName);
console.log('Size          :', (data.length / 1048576).toFixed(2), 'MB');
console.log('Native minimum:', min);
console.log('Mandatory     :', mandatory);
console.log('Checksum      :', checksum);
console.log('Signature     : VERIFIED');
console.log('\nOutput:');
console.log(outputFile);
console.log(manifestFile);

console.log('\nBundle berhasil dibuat dan signature terverifikasi.');
console.log('Belum diunggah ke Firebase Hosting.');
