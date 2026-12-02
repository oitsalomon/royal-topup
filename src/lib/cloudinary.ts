import { v2 as cloudinary } from 'cloudinary';

const cleanEnv = (val?: string) => (val || '').trim().replace(/^['"]|['"]$/g, '');

// Configure Cloudinary
cloudinary.config({
    cloud_name: cleanEnv(process.env.CLOUDINARY_CLOUD_NAME),
    api_key: cleanEnv(process.env.CLOUDINARY_API_KEY),
    api_secret: cleanEnv(process.env.CLOUDINARY_API_SECRET),
    secure: true,
});

export default cloudinary;
