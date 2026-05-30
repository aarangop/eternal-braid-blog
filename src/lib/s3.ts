/**
 * AWS S3 utilities for content storage
 * Contract: specifications/04_frontend_backend_integration/contract.md
 */

import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import {
  AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY,
  AWS_REGION,
  S3_BUCKET_NAME
} from '$env/static/private';

const s3Client = new S3Client({
  region: AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY
  }
});

/**
 * Get object content from S3 as string
 *
 * @param key - S3 object key
 * @returns Object content as UTF-8 string
 * @throws Error if object doesn't exist or fetch fails
 */
export async function getObject(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: key
  });

  try {
    const response = await s3Client.send(command);

    if (!response.Body) {
      throw new Error('Empty response body');
    }

    // Convert stream to string
    const bodyContents = await response.Body.transformToString('utf-8');
    return bodyContents;
  } catch (err) {
    console.error(`S3 getObject failed for key ${key}:`, err);
    throw err;
  }
}

/**
 * Put object content into S3
 *
 * @param key - S3 object key
 * @param content - Content to store as UTF-8 string
 * @throws Error if upload fails
 */
export async function putObject(key: string, content: string): Promise<void> {
  const command = new PutObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: key,
    Body: content,
    ContentType: 'text/markdown; charset=utf-8'
  });

  try {
    await s3Client.send(command);
  } catch (err) {
    console.error(`S3 putObject failed for key ${key}:`, err);
    throw err;
  }
}

/**
 * Delete object from S3
 *
 * @param key - S3 object key
 * @throws Error if deletion fails
 */
export async function deleteObject(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: key
  });

  try {
    await s3Client.send(command);
  } catch (err) {
    console.error(`S3 deleteObject failed for key ${key}:`, err);
    throw err;
  }
}
