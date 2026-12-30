const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const publicId = 'preview_2bed57bf-ae24-4d01-b74f-175e572e0718';

async function test() {
  try {
    const result = await cloudinary.api.resource(publicId, {
      resource_type: 'video',
      media_metadata: true,
    });

    console.log('CLOUDINARY LOOKUP SUCCESS');
    console.log({
      public_id: result.public_id,
      resource_type: result.resource_type,
      type: result.type,
      format: result.format,
      bytes: result.bytes,
      duration: result.duration,
      secure_url: result.secure_url,
    });
  } catch (error) {
    console.error('CLOUDINARY LOOKUP FAILED');

    console.dir(error, {
      depth: 5,
      colors: true,
    });

    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    } else {
      console.error('Error value:', String(error));
    }
  }
}

test();
