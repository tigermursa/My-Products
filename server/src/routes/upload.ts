import { Router } from 'express';
import type { UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import cloudinary, { cloudinaryConfigured } from '../config/cloudinary';
import { upload } from '../middleware/upload';
import { requireAuth } from '../middleware/auth';

const router = Router();

// POST /api/upload — accepts multipart/form-data with an `image` field,
// streams it to Cloudinary and returns { url }. Requires a signed-in user.
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  if (!cloudinaryConfigured()) {
    res.status(500).json({ error: 'Cloudinary is not configured on the server.' });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: 'No image provided. Send a file in the "image" field.' });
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
    res.status(500).json({ error: 'Image upload failed.' });
  }
});

export default router;
