const cloudinary = require('cloudinary').v2;
const { Readable } = require('stream');
const fs = require('fs');

// Configure cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a Buffer to Cloudinary (for small files: images, thumbnails, docs).
 */
function uploadToCloudinary(buffer, folder, originalname, mimetype) {
  return new Promise((resolve, reject) => {
    const ext = originalname.split('.').pop().toLowerCase();

    let resourceType = 'raw';
    if (['jpg','jpeg','png','gif','webp','bmp','svg'].includes(ext)) {
      resourceType = 'image';
    } else if (['mp4','avi','mov','wmv','flv','mkv','webm','mp3','wav','aac'].includes(ext)) {
      resourceType = 'video';
    }

    const timestamp = Date.now();
    const safeName = originalname.replace(/[^a-zA-Z0-9._-]/g, '_');

    const uploadOptions = {
      folder,
      public_id: `${timestamp}-${safeName.replace(/\.[^.]+$/, '')}`,
      resource_type: resourceType,
      ...(resourceType === 'raw' && { use_filename: true, unique_filename: true }),
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id, resourceType: result.resource_type });
      }
    );

    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
}

/**
 * Upload a file from disk path to Cloudinary using a read stream.
 * This avoids loading the entire file into RAM — safe for large videos.
 * Uses chunk_size for reliable large file uploads.
 */
function uploadFileToCloudinary(filePath, folder, originalname) {
  return new Promise((resolve, reject) => {
    const ext = originalname.split('.').pop().toLowerCase();

    let resourceType = 'raw';
    if (['jpg','jpeg','png','gif','webp','bmp','svg'].includes(ext)) {
      resourceType = 'image';
    } else if (['mp4','avi','mov','wmv','flv','mkv','webm','mp3','wav','aac'].includes(ext)) {
      resourceType = 'video';
    }

    const timestamp = Date.now();
    const safeName = originalname.replace(/[^a-zA-Z0-9._-]/g, '_');

    cloudinary.uploader.upload(
      filePath,
      {
        folder,
        public_id: `${timestamp}-${safeName.replace(/\.[^.]+$/, '')}`,
        resource_type: resourceType,
        chunk_size: 6 * 1024 * 1024, // 6MB chunks — enables large file uploads
        timeout: 120000,              // 2 minute timeout
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id, resourceType: result.resource_type });
      }
    );
  });
}

/**
 * Delete a file from Cloudinary by its public_id.
 */
async function deleteFromCloudinary(publicId, resourceType = 'image') {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (e) {
    console.warn('Cloudinary delete failed:', e.message);
  }
}

/**
 * Check if Cloudinary is configured in the environment.
 */
function isCloudinaryConfigured() {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

module.exports = { uploadToCloudinary, uploadFileToCloudinary, deleteFromCloudinary, isCloudinaryConfigured };
