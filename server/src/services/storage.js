const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const config = require('../config/config');

const c = config.cloudinary;
/** Cloudinary is used when all three credentials are present; otherwise files live on disk. */
const useCloudinary = Boolean(c.cloudName && c.apiKey && c.apiSecret);

let cloudinary = null;
if (useCloudinary) {
  // Lazy require so the SDK is optional (kept out of the dependency tree when unused locally).
  const { v2: cloudinaryV2 } = require('cloudinary');
  cloudinary = cloudinaryV2;
  cloudinary.config({
    cloud_name: c.cloudName,
    api_key: c.apiKey,
    api_secret: c.apiSecret,
    secure: true,
  });
}

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

async function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    await fsp.mkdir(UPLOAD_DIR, { recursive: true });
  }
}

/** Sanitize the original filename for logging / display; storage key is always random. */
function safeDisplayName(originalName, fallbackExt) {
  let name = (originalName || '').replace(/\\/g, '/').split('/').pop() || 'material';
  name = name.replace(/[\u0000-\u001f<>:"|?*]/g, '').trim();
  if (!name.toLowerCase().endsWith(fallbackExt)) {
    name += fallbackExt;
  }
  return name.slice(0, 150) || `material${fallbackExt}`;
}

/**
 * Upload a validated file buffer. Returns storage metadata to embed in the Material doc.
 * storage: 'cloudinary' { publicId }  |  storage: 'local' { storageKey }
 */
async function uploadFile({ buffer, displayName /* safe ext name */, fileType }) {
  const ext = `.${fileType}`;
  if (useCloudinary) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: c.folder,
          resource_type: 'raw',
          type: 'authenticated', // only reachable through signed, backend-generated URLs
          use_filename: false,
          unique_filename: true,
          filename_override: safeDisplayName(displayName, ext),
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            storage: 'cloudinary',
            publicId: result.public_id,
            originalName: safeDisplayName(displayName, ext),
            format: result.format || fileType,
          });
        }
      );
      Readable.from(buffer).pipe(stream);
    });
  }

  await ensureUploadDir();
  const storageKey = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  await fsp.writeFile(path.join(UPLOAD_DIR, storageKey), buffer);
  return { storage: 'local', storageKey, originalName: safeDisplayName(displayName, ext) };
}

/** Delete a stored file (best effort — cleanup should never break the response). */
async function deleteFile(file) {
  try {
    if (!file) return;
    if (file.storage === 'cloudinary' && file.publicId) {
      await cloudinary.uploader.destroy(file.publicId, { resource_type: 'raw', type: 'authenticated' });
    } else if (file.storage === 'local' && file.storageKey) {
      const target = path.join(UPLOAD_DIR, path.basename(file.storageKey)); // basename: never trust stored path
      if (fs.existsSync(target)) await fsp.unlink(target);
    }
  } catch (err) {
    console.error('[storage] Failed to delete file (continuing):', err.message);
  }
}

/**
 * Produce a secure, expiring download URL for Cloudinary files, or null for
 * local files (the backend streams those through an authorized route).
 */
function getSecureFileUrl(file, { download = false, filename = 'material' } = {}) {
  if (!file || file.storage !== 'cloudinary' || !file.publicId) return null;
  if (download) {
    // private_download_url issues a short-lived signed URL with attachment semantics
    const safeName = (file.originalName || `material.${file.fileType || 'pdf'}`)
      .replace(/[[\]<>:"|?*\\]/g, '');
    return cloudinary.utils.private_download_url(
      file.publicId,
      file.format || path.parse(file.originalName || 'x.pdf').ext.replace('.', '') || 'raw',
      {
        resource_type: 'raw',
        type: 'authenticated',
        expires_at: Math.floor(Date.now() / 1000) + 300, // 5 minutes
        attachment: true,
        file_name: path.parse(safeName).ext ? safeName : `${safeName}`,
      }
    );
  }
  // Inline preview: signed authenticated-asset delivery URL.
  return cloudinary.utils.url(file.publicId, {
    resource_type: 'raw',
    type: 'authenticated',
    secure: true,
    sign_url: true,
    file_name: encodeURIComponent(file.originalName || 'material'),
    delivery_type: 'upload',
  });
}

/** Stream a locally-stored file through an authorized backend route. */
async function getLocalFileStream(file) {
  if (!file || file.storage !== 'local' || !file.storageKey) return null;
  const safe = path.basename(file.storageKey); // block traversal
  const filePath = path.join(UPLOAD_DIR, safe);
  if (!fs.existsSync(filePath)) return null;
  return fsp.readFile(filePath);
}

module.exports = {
  useCloudinary,
  uploadFile,
  deleteFile,
  getSecureFileUrl,
  getLocalFileStream,
  safeDisplayName,
};
