/**
 * S3 getObject helper tests for frontend-backend integration
 * Contract: specifications/04_frontend_backend_integration/contract.md
 *
 * Tests the S3 helper function that fetches markdown content
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock AWS SDK
vi.mock('@aws-sdk/client-s3', () => {
  const mockSend = vi.fn();
  return {
    S3Client: vi.fn(() => ({
      send: mockSend
    })),
    GetObjectCommand: vi.fn((params) => params),
    mockSend // Export for test access
  };
});

import { getObject } from '$lib/s3';
import { S3Client } from '@aws-sdk/client-s3';

describe('S3 getObject Helper', () => {
  let mockS3Send: any;

  beforeEach(() => {
    vi.clearAllMocks();
    // Get the mock send function
    const s3Client = new S3Client({});
    mockS3Send = (s3Client as any).send;
  });

  it('should fetch object content as UTF-8 string', async () => {
    // Contract: getObject() - returns object content as UTF-8 string
    const mockContent = '# Test Post\n\nThis is test content.';
    const mockBody = {
      transformToString: vi.fn(async () => mockContent)
    };

    mockS3Send.mockResolvedValueOnce({
      Body: mockBody
    });

    const result = await getObject('posts/test-post.md');

    expect(result).toBe(mockContent);
    expect(mockBody.transformToString).toHaveBeenCalledWith('utf-8');
  });

  it('should use correct S3 bucket and key', async () => {
    // Contract: getObject() - uses S3Client with bucket and key
    const mockBody = {
      transformToString: vi.fn(async () => '# Content')
    };

    mockS3Send.mockResolvedValueOnce({
      Body: mockBody
    });

    await getObject('posts/test-post.md');

    // Verify GetObjectCommand was called with correct params
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    expect(GetObjectCommand).toHaveBeenCalledWith({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: 'posts/test-post.md'
    });
  });

  it('should throw error when object does not exist', async () => {
    // Contract: getObject() - throws Error if object doesn't exist
    mockS3Send.mockRejectedValueOnce(new Error('NoSuchKey: The specified key does not exist.'));

    await expect(getObject('posts/missing.md')).rejects.toThrow();
  });

  it('should throw error when response body is empty', async () => {
    // Contract: getObject() - throws when empty response body
    mockS3Send.mockResolvedValueOnce({
      Body: null
    });

    await expect(getObject('posts/test.md')).rejects.toThrow('Empty response body');
  });

  it('should log errors for debugging', async () => {
    // Contract: getObject() - logs errors for debugging
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    mockS3Send.mockRejectedValueOnce(new Error('S3 Error'));

    try {
      await getObject('posts/test.md');
    } catch (err) {
      // Expected to throw
    }

    expect(consoleSpy).toHaveBeenCalled();
    expect(consoleSpy.mock.calls[0][0]).toContain('S3 getObject failed');

    consoleSpy.mockRestore();
  });

  it('should handle stream conversion errors', async () => {
    // Contract: Edge case - stream conversion fails
    const mockBody = {
      transformToString: vi.fn(async () => {
        throw new Error('Stream conversion error');
      })
    };

    mockS3Send.mockResolvedValueOnce({
      Body: mockBody
    });

    await expect(getObject('posts/test.md')).rejects.toThrow('Stream conversion error');
  });

  it('should convert binary markdown to text correctly', async () => {
    // Contract: getObject() - converts stream to UTF-8 string
    const mockMarkdown = '# Post Title\n\n**Bold text** and *italic text*';
    const mockBody = {
      transformToString: vi.fn(async () => mockMarkdown)
    };

    mockS3Send.mockResolvedValueOnce({
      Body: mockBody
    });

    const result = await getObject('posts/formatted.md');

    expect(result).toBe(mockMarkdown);
    expect(result).toContain('**Bold text**');
    expect(result).toContain('*italic text*');
  });
});
