import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class UploadsService {
    /**
     * Generates a pre-signed S3/Cloudinary upload URL for product images.
     */
    createSignedUploadUrl(filename: string, contentType: string) {
        const bucket = process.env.S3_BUCKET || 'supermade-media';
        const endpoint = process.env.S3_ENDPOINT || 'https://s3.eu-west-3.amazonaws.com';
        const key = `products/${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const expires = Math.floor(Date.now() / 1000) + 900;
        const signature = crypto
            .createHmac('sha256', process.env.S3_SECRET_KEY || 'dev_secret')
            .update(`${bucket}:${key}:${contentType}:${expires}`)
            .digest('hex');

        return {
            uploadUrl: `${endpoint}/${bucket}/${key}?X-Amz-Expires=900&X-Amz-Signature=${signature}`,
            publicUrl: `${endpoint}/${bucket}/${key}`,
            key,
            expiresAt: new Date(expires * 1000).toISOString(),
        };
    }
}
