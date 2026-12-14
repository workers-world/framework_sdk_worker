import { describe, expect, it } from 'vitest';
import { chunkArray, mapInSqlChunks } from '../../src/d1/sql-in-chunks.js';

describe('sql-in-chunks', () => {
    it('chunks by size', () => {
        expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
        expect(chunkArray([], 10)).toEqual([]);
    });

    it('mapInSqlChunks concatenates', async () => {
        const out = await mapInSqlChunks(
            [1, 2, 3, 4],
            async (chunk) => chunk.map((n) => n * 10),
            2,
        );
        expect(out).toEqual([10, 20, 30, 40]);
    });
});
