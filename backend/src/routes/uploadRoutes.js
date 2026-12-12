
import { Router } from 'express';
import cloudinary from '../config/cloudinary.js';
import { requireAdmin } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = Router();

router.post(
  '/image',
  requireAdmin,
  upload.single('image'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'Please select an image.',
        });
      }

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'astronomy-club/events',
            resource_type: 'image',
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(req.file.buffer);
      });

      res.status(200).json({
        message: 'Image uploaded successfully.',
        imageUrl: result.secure_url,
        publicId: result.public_id,
      });
    } catch (error) {
      console.error('Image upload error:', error);

      res.status(500).json({
        message: 'Image upload failed.',
      });
    }
  }
);

export default router;
