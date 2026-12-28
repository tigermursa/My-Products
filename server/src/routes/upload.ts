import { Router } from 'express';
import type { UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import cloudinary, { cloudinaryConfigured } from '../config/cloudinary';
import { upload, sniffImageType } from '../middleware/upload';
import { requireAuth } from '../middleware/auth';
import { uploadLimiter } from '../middleware/rateLimit';

const router = Router();

// POST /api/upload — accepts multipart/form-data with an `image` field,
// streams it to Cloudinary and returns { url }. Requires a signed-in user.
router.post(
  '/',
  requireAuth,
  uploadLimiter,
  (req, res, next) => {
    // Multer fileFilter errors surface here; keep the 400 { message } shape.
    upload.single('image')(req, res, (err) => {
      if (err) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Image must be 5 MB or smaller.'
            : err.message || 'Invalid image upload.';
        res.status(400).json({ message });
        return;
      }
      next();
    });
  },
  async (req, res) => {
    if (!cloudinaryConfigured()) {
      res.status(503).json({ message: 'Image uploads are not configured on the server.' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No image provided. Send a file in the "image" field.' });
      return;
    }

    // Verify the actual bytes match an allowed image type (magic bytes),
    // regardless of the client-declared mimetype/extension.
    if (!sniffImageType(req.file.buffer)) {
      res.status(400).json({ message: 'Only JPEG, PNG, or WebP images are allowed.' });
      return;
    }

    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'product-vault' },
          (error: UploadApiErrorResponse | undefined, uploaded: UploadApiResponse | undefined) => {
            if (error || !uploaded) {
              reject(error ?? new Error('Cloudinary upload failed.'));
            } else {
              resolve(uploaded);
            }
          },
        );
        stream.end(req.file!.buffer);
      });

      res.status(201).json({ url: result.secure_url });
    } catch (err) {
      console.error('[upload] Cloudinary error:', err);
      res.status(500).json({ message: 'Image upload failed.' });
    }
  },
);

export default router;
