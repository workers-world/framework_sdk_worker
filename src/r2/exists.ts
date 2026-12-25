/**
 * R2 缺 key 用 list 探测，避免 GetObject/HeadObject 在 Observability 打 10007。
 */

export async function r2ObjectExists(bucket: R2Bucket, key: string): Promise<boolean> {
    const listed = await bucket.list({ prefix: key, limit: 1 });
    return listed.objects.some((object) => object.key === key);
}
