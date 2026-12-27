import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';

export function cloudinaryConfigured() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME);
}

export function cloudinaryCredentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !/^[a-zA-Z0-9_-]+$/.test(cloudName)) {
    const error = new Error('Set CLOUDINARY_CLOUD_NAME to enable Cloudinary uploads.');
    error.status = 503;
    throw error;
  }
  return { cloudName, apiKey, apiSecret };
}

export function signMediaUpload(kind) {
  const formats = { image: 'jpg,png,webp', video: 'mp4,webm', resume: 'pdf' };
  const resourceTypes = { image: 'image', video: 'video', resume: 'raw' };
  if (!Object.hasOwn(formats, kind)) {
    const error = new Error('Invalid upload type.');
    error.status = 400;
    throw error;
  }
  const { cloudName, apiKey, apiSecret } = cloudinaryCredentials();
  if (!apiKey || !apiSecret) {
    const error = new Error('Set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to enable Cloudinary uploads.');
    error.status = 503;
    throw error;
  }
  // Cloudinary excludes resource_type from the string it verifies, so it
  // must not be part of the signed params. It only selects the upload URL.
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: `portfolio/${crypto.randomBytes(32).toString('hex')}`,
    allowed_formats: formats[kind],
    overwrite: 'false'
  };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  return { cloudName, apiKey, params, resourceType: resourceTypes[kind], signature };
}

export async function deleteCloudinaryMedia(publicId, resourceType) {
  const { cloudName, apiKey, apiSecret } = cloudinaryCredentials();
  if (!apiKey || !apiSecret) {
    // Cannot delete via API without credentials; return gracefully
    return { result: 'not found' };
  }
  const result = await cloudinary.uploader.destroy(publicId, {
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    resource_type: resourceType,
    invalidate: true
  });
  if (result.result !== 'ok' && result.result !== 'not found') throw new Error('Cloudinary could not delete the media.');
}
