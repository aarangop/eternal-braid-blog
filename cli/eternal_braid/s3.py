"""S3 module using boto3.

Contract: specifications/07_cli_tool/contract.md
"""
import boto3
from botocore.exceptions import ClientError


def get_s3_client(region: str):
    """Return a boto3 S3 client using the default credential chain."""
    return boto3.client("s3", region_name=region)


def upload_post(
    slug: str,
    content: bytes,
    bucket: str,
    region: str,
    s3_client=None,
) -> str:
    """
    Upload Markdown content to S3 at key posts/{slug}.md.

    Returns:
        The S3 key string: "posts/{slug}.md".

    Raises:
        RuntimeError: Wrapping any botocore.exceptions.ClientError.
    """
    client = s3_client if s3_client is not None else get_s3_client(region)
    key = f"posts/{slug}.md"
    try:
        client.put_object(
            Bucket=bucket,
            Key=key,
            Body=content,
            ContentType="text/markdown; charset=utf-8",
        )
    except ClientError as exc:
        raise RuntimeError(f"S3 error: {exc.response['Error']['Message']}") from exc
    return key


def delete_post(
    slug: str,
    bucket: str,
    region: str,
    s3_client=None,
) -> None:
    """
    Delete the S3 object at posts/{slug}.md.

    Raises:
        RuntimeError: Wrapping any botocore.exceptions.ClientError (non-NoSuchKey).
    """
    client = s3_client if s3_client is not None else get_s3_client(region)
    key = f"posts/{slug}.md"
    try:
        client.delete_object(Bucket=bucket, Key=key)
    except ClientError as exc:
        code = exc.response["Error"]["Code"]
        if code == "NoSuchKey":
            return
        raise RuntimeError(f"S3 error: {exc.response['Error']['Message']}") from exc
