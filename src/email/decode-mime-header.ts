/** 解码 RFC 2047 编码的邮件头（如 =?utf-8?Q?...?=） */

/** encoded-word 形态，与下方解码 replace 保持一致 */
const ENCODED_WORD = /=\?[^?]+\?[BbQq]\?[^?]*\?=/;

/**
 * RFC 2047：相邻 encoded-word 之间的线性空白必须删除再拼接。
 * 长中文主题常被拆成多段 =?utf-8?B?...?=，若保留空格会变成「中 国」导致规则 miss。
 */
function joinAdjacentEncodedWords(value: string): string {
    // (?=encoded) 保留下一段起点；循环直到不再有「?= + 空白 + =?」
    const between = new RegExp(
        `(${ENCODED_WORD.source})(?:[ \\t]*(?:\\r\\n)?[ \\t]*)+(?=\\=\\?)`,
        'g',
    );
    let prev = '';
    let joined = value;
    while (prev !== joined) {
        prev = joined;
        joined = joined.replace(between, '$1');
    }
    return joined;
}

function decodeEncodedWord(match: string, charset: string, encoding: string, text: string): string {
    try {
        const normalizedCharset = charset.trim().toLowerCase();
        if (encoding.toUpperCase() === 'B') {
            const binary = atob(text.replace(/\s/g, ''));
            const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
            return new TextDecoder(normalizedCharset).decode(bytes);
        }
        const qp = text.replace(/_/g, ' ');
        const bytes: number[] = [];
        for (let i = 0; i < qp.length; i++) {
            if (qp[i] === '=' && i + 2 < qp.length) {
                const hex = qp.slice(i + 1, i + 3);
                if (/^[0-9a-fA-F]{2}$/.test(hex)) {
                    bytes.push(Number.parseInt(hex, 16));
                    i += 2;
                    continue;
                }
                // 跟随字符非 hex（如 "=x1"）：按字面 '=' 保留，不做静默归零
                bytes.push(qp.charCodeAt(i));
                continue;
            }
            bytes.push(qp.charCodeAt(i));
        }
        return new TextDecoder(normalizedCharset).decode(new Uint8Array(bytes));
    } catch {
        return match;
    }
}

export function decodeMimeHeader(value: string): string {
    if (!value.trim()) {
        return '';
    }

    const joined = joinAdjacentEncodedWords(value);
    const decoded = joined.replace(
        /=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g,
        (match, charset: string, encoding: string, text: string) =>
            decodeEncodedWord(match, charset, encoding, text),
    );

    return decoded.replace(/\s+/g, ' ').trim();
}
