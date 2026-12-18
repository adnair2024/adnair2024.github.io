import { describe, expect, it } from 'vitest';
import { summarize } from '../src/lib/blog';

const post = (i: number, date: string) => ({
  title: `post ${i}`, url: `https://adnr.me/blog/post/p${i}.html`, date, words: 100 * i, blurb: `about ${i}.`, tags: ['go'],
});
const data = {
  posts: [post(4, '2026-12-01'), post(3, '2026-06-01'), post(2, '2026-01-01'), post(1, '2025-12-20')],
  tags: [{ name: 'go', url: 'https://adnr.me/blog/tags/go.html', count: 4 }],
};
const shown = [{ date: '2026-12-01', title: 'post 4', url: '/blog/post/p4.html', blurb: '' }];

describe('blog side windows', () => {
  it('counts posts and words and finds the first and last dates', () => {
    expect(summarize(data, shown).stats).toEqual({ posts: 4, words: 1000, first: '2025-12-20', last: '2026-12-01' });
  });
  it('links tags on the same site', () => {
    expect(summarize(data, shown).tags).toEqual([{ name: 'go', url: '/blog/tags/go.html', count: 4 }]);
  });
  it('picks the fortune from posts not already listed', () => {
    const urls = [0, 0.5, 0.999].map((r) => summarize(data, shown, () => r).fortune?.url);
    expect(urls).toEqual(['/blog/post/p3.html', '/blog/post/p2.html', '/blog/post/p1.html']);
  });
  it('falls back to older posts when every post is listed', () => {
    const all = data.posts.map((p) => ({ date: p.date, title: p.title, url: `/blog/post/p${p.title.slice(5)}.html`, blurb: '' }));
    expect(summarize(data, all, () => 0).fortune?.url).toBe('/blog/post/p3.html');
  });
  it('lists every post with its slug and tags for the shell', () => {
    const p = summarize(data, shown).posts[0];
    expect(p).toEqual({ date: '2026-12-01', title: 'post 4', url: '/blog/post/p4.html', blurb: 'about 4.', slug: 'p4', tags: ['go'] });
  });
  it('shows nothing when the data is missing', () => {
    expect(summarize({}, shown)).toEqual({ tags: [], stats: null, fortune: null, posts: [] });
  });
});
