import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { githubUser } from '../data/projects';

export interface Day {
  date: string; // YYYY-MM-DD
  level: number; // 0-4, GitHub's own bucketing
  count: number;
}

export interface Contributions {
  total: number;
  days: Day[];
}

const CACHE = join(process.cwd(), 'src/data/.cache/contributions.json');

// Parses the public https://github.com/users/<user>/contributions fragment.
// Needs no token. Each day is a <td data-date data-level id> with a matching <tool-tip for=id>.
export function parseContributions(html: string): Contributions {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = /^(\d[\d,]*)\s+contribution/.exec(m[2].trim());
    counts.set(m[1], n ? Number(n[1].replace(/,/g, '')) : 0);
  }
  const days: Day[] = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const td = m[0];
    const level = Number(/\bdata-level="(\d)"/.exec(td)?.[1] ?? 0);
    const id = /\bid="([^"]+)"/.exec(td)?.[1] ?? '';
    days.push({ date: m[1], level: Math.min(4, Math.max(0, level)), count: counts.get(id) ?? 0 });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  const totalMatch = /([\d,]+)\s+contributions?\s+in the last year/.exec(html.replace(/\s+/g, ' '));
  const total = totalMatch
    ? Number(totalMatch[1].replace(/,/g, ''))
    : days.reduce((s, d) => s + d.count, 0);
  return { total, days };
}

// Never throws. Falls back to the committed cache, then to null (the section is hidden).
export async function getContributions(): Promise<Contributions | null> {
  try {
    const res = await fetch(`https://github.com/users/${githubUser}/contributions`, {
      headers: { 'User-Agent': 'portfolio-build' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = parseContributions(await res.text());
    if (data.days.length < 300) throw new Error(`only ${data.days.length} days parsed`);
    try {
      await mkdir(dirname(CACHE), { recursive: true });
      await writeFile(CACHE, JSON.stringify(data) + '\n');
    } catch (err) {
      console.warn(`[contributions] could not write cache: ${(err as Error).message}`);
    }
    return data;
  } catch (err) {
    try {
      const cached = JSON.parse(await readFile(CACHE, 'utf8')) as Contributions;
      console.warn(`[contributions] ${(err as Error).message}, using cache`);
      return cached;
    } catch {
      console.warn(`[contributions] ${(err as Error).message}, skipped`);
      return null;
    }
  }
}
