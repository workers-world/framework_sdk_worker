/**
 * 从纯文本 / HTML 抽取 http(s) URL（通用入站；不做业务 skip-host）。
 */

export const MAX_URL_EXTRACT_SOURCE_CHARS = 120_000;

const URL_REGEX = /https?:\/\/[^\s<>"')\]]+/gi;

function stripTrailingPunct(raw: string): string {
    return raw.replace(/[),.]+$/g, '').replace(/&amp;/gi, '&');
}

function normalizeUrl(raw: string): string | null {
    try {
        const cleaned = stripTrailingPunct(raw);
        const url = new URL(cleaned);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            return null;
        }
        return url.toString();
    } catch {
        return null;
    }
}

function capSource(text: string, html: string): { text: string; html: string } {
    const total = text.length + html.length;
    if (total <= MAX_URL_EXTRACT_SOURCE_CHARS) {
        return { text, html };
    }
    let budget = MAX_URL_EXTRACT_SOURCE_CHARS;
    const htmlCap = Math.min(html.length, budget);
    budget -= htmlCap;
    const textCap = Math.min(text.length, budget);
    return { text: text.slice(0, textCap), html: html.slice(0, htmlCap) };
}

export function extractHttpUrls(params: {
    text?: string;
    html?: string;
    /** 额外排除的主机（小写）；空则不过滤 */
    skipHosts?: Iterable<string>;
}): string[] {
    const { text, html } = capSource(params.text ?? '', params.html ?? '');
    const skip = new Set(
        [...(params.skipHosts ?? [])].map((h) => h.trim().toLowerCase()).filter(Boolean),
    );
    const found: string[] = [];
    const seen = new Set<string>();
    const blob = `${html}\n${text}`;
    for (const match of blob.matchAll(URL_REGEX)) {
        const raw = match[0];
        if (!raw) {
            continue;
        }
        const url = normalizeUrl(raw);
        if (!url || seen.has(url)) {
            continue;
        }
        if (skip.size > 0) {
            try {
                const host = new URL(url).hostname.toLowerCase();
                let blocked = false;
                for (const s of skip) {
                    if (host === s || host.endsWith(`.${s}`)) {
                        blocked = true;
                        break;
                    }
                }
                if (blocked) {
                    continue;
                }
            } catch {
                continue;
            }
        }
        seen.add(url);
        found.push(url);
    }
    return found;
}
