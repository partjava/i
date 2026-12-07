import { describe, expect, it } from 'vitest';
import {
  buildBilibiliEmbedUrl,
  normalizeCoverUrl,
  parseBilibiliShareBatch,
  parseBilibiliShareText,
} from './video-courses';

const SAMPLE_SHARE_LINES = [
  '【数据结构_01：8大排序与查找全拆解】 https://www.bilibili.com/video/BV1pZkQzCEEo/?share_source=copy_web&vd_source=b7aba7197da71e71dc4dcb9051a9c195',
  '【数据结构_02：8大线性结构动画】 https://www.bilibili.com/video/BV1AZkQzCE4w/?share_source=copy_web&vd_source=b7aba7197da71e71dc4dcb9051a9c195',
  '【数据结构_03：8大树结构与旋转全拆解】 https://www.bilibili.com/video/BV1wZkQzCEDA/?share_source=copy_web&vd_source=b7aba7197da71e71dc4dcb9051a9c195',
  '【数据结构_04：8大图论搜索与寻路全解】 https://www.bilibili.com/video/BV1WZkQzCENF/?share_source=copy_web&vd_source=b7aba7197da71e71dc4dcb9051a9c195',
  '【数据结构_05：8大最小生成树与区间结构】 https://www.bilibili.com/video/BV1AZkQzCEPw/?share_source=copy_web&vd_source=b7aba7197da71e71dc4dcb9051a9c195',
  '【数据结构_06：8大字符串与动态规划全解】 https://www.bilibili.com/video/BV1AZkQzCEGx/?share_source=copy_web&vd_source=b7aba7197da71e71dc4dcb9051a9c195',
];

describe('Bilibili share text parser', () => {
  it('parses structured Bilibili share text into courseName, order, clean title, and bvid', () => {
    const parsed = parseBilibiliShareText(SAMPLE_SHARE_LINES[0]);
    expect(parsed).not.toBeNull();
    expect(parsed?.courseName).toBe('数据结构');
    expect(parsed?.lessonOrder).toBe(1);
    expect(parsed?.title).toBe('8大排序与查找全拆解');
    expect(parsed?.rawTitle).toBe('数据结构_01：8大排序与查找全拆解');
    expect(parsed?.bvid).toBe('BV1pZkQzCEEo');
    expect(parsed?.pageNum).toBe(1);
    expect(parsed?.sourceUrl).toBe('https://www.bilibili.com/video/BV1pZkQzCEEo');
  });

  it('parses all 6 Data Structures share lines and preserves sorted order even when pasted out of order', () => {
    const shuffled = [
      SAMPLE_SHARE_LINES[4],
      SAMPLE_SHARE_LINES[1],
      SAMPLE_SHARE_LINES[2],
      SAMPLE_SHARE_LINES[0],
      SAMPLE_SHARE_LINES[5],
      SAMPLE_SHARE_LINES[3],
    ].join('\n');

    const batch = parseBilibiliShareBatch(shuffled);
    expect(batch).toHaveLength(6);
    expect(batch.map((b) => b.lessonOrder)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(batch.map((b) => b.bvid)).toEqual([
      'BV1pZkQzCEEo',
      'BV1AZkQzCE4w',
      'BV1wZkQzCEDA',
      'BV1WZkQzCENF',
      'BV1AZkQzCEPw',
      'BV1AZkQzCEGx',
    ]);
    expect(batch.every((b) => b.courseName === '数据结构')).toBe(true);
  });

  it('handles multi-P page numbers and ASCII colons cleanly', () => {
    const parsed = parseBilibiliShareText(
      '[操作系统-03: 虚拟内存分页置换] https://www.bilibili.com/video/BV1xx411c7mD?p=3'
    );
    expect(parsed?.courseName).toBe('操作系统');
    expect(parsed?.lessonOrder).toBe(3);
    expect(parsed?.title).toBe('虚拟内存分页置换');
    expect(parsed?.pageNum).toBe(3);
    expect(parsed?.sourceUrl).toBe('https://www.bilibili.com/video/BV1xx411c7mD?p=3');
  });

  it('builds safe HTTPS embed and hdslb cover URLs', () => {
    expect(buildBilibiliEmbedUrl('BV1pZkQzCEEo', 2)).toBe(
      'https://player.bilibili.com/player.html?bvid=BV1pZkQzCEEo&page=2&high_quality=1&danmaku=0&autoplay=0'
    );
    expect(normalizeCoverUrl('http://i0.hdslb.com/bfs/archive/abc.jpg')).toBe(
      'https://i0.hdslb.com/bfs/archive/abc.jpg'
    );
  });
});
