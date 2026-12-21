import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const bytes = path => readFileSync(new URL(path, root));

function pngSize(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(buffer.toString('ascii', 12, 16), 'IHDR');
  return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
}

function jpgSize(buffer) {
  assert.equal(buffer[0], 0xff);
  assert.equal(buffer[1], 0xd8);
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    let marker = buffer[offset + 1];
    offset += 2;
    while (marker === 0xff) {
      marker = buffer[offset];
      offset += 1;
    }
    if (marker === 0xc0 || marker === 0xc2) {
      return [buffer.readUInt16BE(offset + 5), buffer.readUInt16BE(offset + 3)];
    }
    offset += buffer.readUInt16BE(offset);
  }
  assert.fail('JPEG SOF header not found');
}

test('NEXUS mark uses Variant B vector geometry in the app without duplicate SVG IDs', () => {
  const source = read('static/nexus/src/ui.jsx');
  assert.match(source, /className="brand-mark" viewBox="0 0 100 100"/);
  assert.match(source, /fill="#4598b6"/);
  assert.match(source, /fill="#0c4e5e"/);
  assert.match(source, /fill="#8eceea"/);
  assert.doesNotMatch(source, /<linearGradient/);
  assert.equal((source.match(/<path d="M/g) ?? []).length, 3);
});

test('the standalone logo SVG is N-mark only while Devpost thumbnail SVG includes the horizontal lockup', () => {
  const source = read('assets/brand/nexus-logo.svg');
  assert.match(source, /<title[^>]*>NEXUS Logo/);
  assert.doesNotMatch(source, /<text/);
  assert.match(source, /#8eceea/);
  assert.match(source, /#4598b6/);
  assert.match(source, /#0c4e5e/);
  assert.doesNotMatch(source, /(?:href|src)="https?:/);
  const favicon = read('static/nexus/public/favicon.svg');
  assert.doesNotMatch(favicon, /<text/);
  assert.match(favicon, /#8eceea/);

  const thumb = read('assets/devpost/nexus-thumbnail.svg');
  assert.match(thumb, /viewBox="0 0 1200 800"/);
  assert.match(thumb, />NEXUS<\/text>/);
  assert.match(thumb, />Requirement Trace<\/text>/);
  assert.doesNotMatch(thumb, /(?:href|src)="https?:/);
});

test('multi-resolution standalone N PNGs and Devpost 3:2 PNGs/JPGs match exact dimensions', () => {
  for (const size of [16, 32, 48, 64, 128, 144, 180, 192, 256, 512, 1024, 2048]) {
    assert.deepEqual(pngSize(bytes(`assets/brand/nexus-logo-${size}.png`)), [size, size]);
  }
  assert.deepEqual(pngSize(bytes('static/nexus/public/favicon-16x16.png')), [16, 16]);
  assert.deepEqual(pngSize(bytes('static/nexus/public/favicon-32x32.png')), [32, 32]);
  assert.deepEqual(pngSize(bytes('static/nexus/public/apple-touch-icon.png')), [180, 180]);

  for (const [width, height] of [[1200, 800], [2400, 1600]]) {
    const png = bytes(`assets/devpost/nexus-thumbnail-${width}x${height}.png`);
    const jpg = bytes(`assets/devpost/nexus-thumbnail-${width}x${height}.jpg`);
    assert.deepEqual(pngSize(png), [width, height]);
    assert.deepEqual(jpgSize(jpg), [width, height]);
    assert.ok(png.length < 5_000_000);
    assert.ok(jpg.length < 5_000_000);
  }
  assert.deepEqual(pngSize(bytes('assets/devpost/nexus-cover-1920x1080.png')), [1920, 1080]);
});

test('multi-resolution WebP exports are valid and within safe expansion bounds', () => {
  const webps = [
    ['assets/brand/nexus-logo-512.webp', 512, 512],
    ['assets/brand/nexus-logo-1024.webp', 1024, 1024],
    ['assets/brand/nexus-logo-2048.webp', 2048, 2048],
    ['assets/devpost/nexus-cover-1920x1080.webp', 1920, 1080],
    ['assets/devpost/nexus-cover-3840x2160.webp', 3840, 2160],
  ];
  for (const [file, width, height] of webps) {
    const image = bytes(file);
    assert.equal(image.toString('ascii', 0, 4), 'RIFF');
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
    assert.ok(image.length < 1_000_000);
    assert.ok(width * height * 4 <= image.length * 1024);
  }
});

test('ICO bundles pack multi-resolution frames cleanly', () => {
  const webIco = bytes('static/nexus/public/favicon.ico');
  assert.equal(webIco.readUInt16LE(0), 0);
  assert.equal(webIco.readUInt16LE(2), 1);
  assert.equal(webIco.readUInt16LE(4), 3);

  const brandIco = bytes('assets/brand/nexus-logo.ico');
  assert.equal(brandIco.readUInt16LE(0), 0);
  assert.equal(brandIco.readUInt16LE(2), 1);
  assert.equal(brandIco.readUInt16LE(4), 4);
});

test('old NEXUS logo and rejected variants remain removed', () => {
  assert.equal(existsSync(new URL('assets/devpost/nexus-logo-simple.png', root)), false);
  assert.equal(existsSync(new URL('assets/devpost/nexus-thumbnail-stacked.svg', root)), false);
  assert.equal(existsSync(new URL('assets/brand/nexus-logo-dark.svg', root)), false);
});
