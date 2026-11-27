/**
 * File validation: extension + MIME whitelist, magic-byte signature checks and
 * server-configured size limit. Never trust the client-provided filename.
 */
const SUPPORTED = {
  pdf: { ext: '.pdf', mimes: ['application/pdf'] },
  ppt: { ext: '.ppt', mimes: ['application/vnd.ms-powerpoint'] },
  pptx: {
    ext: '.pptx',
    mimes: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  },
};

function detectSignature(buffer) {
  // PDF: starts with "%PDF-"
  if (buffer.subarray(0, 4).toString('latin1').includes('%PDF')) return 'pdf';
  // ZIP container (pptx/OOXML): "PK\x03\x04"
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && (buffer[2] === 0x03 || buffer[2] === 0x05)) {
    return 'pptx';
  }
  // Legacy OLE2 container (old .ppt): D0 CF 11 E0
  if (buffer.subarray(0, 4).toString('hex') === 'd0cf11e0') return 'ppt';
  return null;
}

/**
 * Validates an uploaded multipart file.
 * Returns { error: string } on failure, or { fileType } on success.
 */
function validateUpload(file, maxSizeMb) {
  if (!file) return { error: 'No file was uploaded.' };

  const safeName = (file.originalname || '').replace(/\\/g, '/');
  const baseName = safeName.split('/').pop() || '';
  const dot = baseName.lastIndexOf('.');
  const ext = dot > 0 ? baseName.slice(dot).toLowerCase() : '';

  const matched = Object.entries(SUPPORTED).find(([, def]) => def.ext === ext);
  if (!matched) {
    return { error: 'Unsupported file type. Only PDF, PPT and PPTX files are allowed.' };
  }
  const [fileType, def] = matched;

  // Client-declared MIME must be plausible for the claimed type.
  if (file.mimetype && def.mimes.length > 0 && !def.mimes.includes(file.mimetype)) {
    // Some browsers/platforms send generic application/octet-stream — allow that, but
    // reject a mime that clearly contradicts the extension.
    if (file.mimetype !== 'application/octet-stream') {
      return { error: 'The file content does not match its extension.' };
    }
  }

  const sig = detectSignature(file.buffer || Buffer.alloc(0));
  if (!sig || sig !== fileType) {
    return { error: 'File failed the content signature check. It may be corrupted or renamed.' };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return { error: `File is too large. Maximum allowed size is ${maxSizeMb} MB.` };
  }
  if (file.size === 0) {
    return { error: 'The uploaded file is empty.' };
  }

  return { fileType, baseName };
}

module.exports = { validateUpload, SUPPORTED };
