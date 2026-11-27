const crypto = require('crypto');

/** Minimal valid PDF buffer satisfying the %PDF signature check. */
function fakePdf() {
  return Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF\n', 'utf8');
}

/** Minimal Z ElliPpe (pptx) signature buffer — valid OOXML container magic bytes. */
function fakePptx() {
  return Buffer.concat([
    Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]),
    crypto.randomBytes(32),
  ]);
}

/** Legacy ppt: OLE2 signature. */
function fakePpt() {
  return Buffer.concat([
    Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
    crypto.randomBytes(16),
  ]);
}

module.exports = { fakePdf, fakePptx, fakePpt };
