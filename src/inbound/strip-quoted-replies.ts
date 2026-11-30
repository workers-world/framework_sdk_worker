/**
 * 去掉邮件引用行（以 > 开头），供入站命令/链接抽取。
 */
export function stripQuotedReplies(text: string | undefined): string {
    if (!text) {
        return '';
    }
    return text
        .split('\n')
        .filter((line) => !line.trim().startsWith('>'))
        .join('\n')
        .trim();
}
