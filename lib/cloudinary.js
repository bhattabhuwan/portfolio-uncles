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
  if (!Object.hasOwn(formats, kind)) {
    const error = new Error('Invalid upload type.');
    error.status = 400;
    throw error;
  }
  const { cloudName, apiKey, apiSecret } = cloudinaryCredentials();
  const unsigned = !apiKey || !apiSecret;
  const params = {
    public_id: `portfolio/${crypto.randomBytes(32).toString('hex')}`,
    allowed_formats: formats[kind],
    overwrite: 'false',
    resource_type: kind === 'resume' ? 'raw' : 'image',
    upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET || 'ml_default'
  };
  let signature = null;
  if (!unsigned) {
    const signParams = { ...params, timestamp: Math.floor(Date.now() / 1000) };
    signature = cloudinary.utils.api_sign_request(signParams, apiSecret);
    params.timestamp = signParams.timestamp;
  }
  return { cloudName, apiKey, params, signature, unsigned };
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
