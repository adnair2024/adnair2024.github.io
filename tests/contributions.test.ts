import { describe, expect, it } from 'vitest';
import { parseContributions } from '../src/lib/contributions';

const html = `
<h2 id="js-contribution-activity-description">
  1,468
  contributions
  in the last year
</h2>
<td tabindex="0" data-date="2025-11-23" id="contribution-day-component-0-1" data-level="0" class="ContributionCalendar-day"></td>
<td tabindex="0" data-date="2025-11-16" id="contribution-day-component-0-0" data-level="2" class="ContributionCalendar-day"></td>
<tool-tip for="contribution-day-component-0-0" class="sr-only">4 contributions on November 16th.</tool-tip>
<tool-tip for="contribution-day-component-0-1" class="sr-only">No contributions on November 23rd.</tool-tip>
`;

describe('parseContributions', () => {
  it('reads days in date order with level and count', () => {
    const r = parseContributions(html);
    expect(r.days).toEqual([
      { date: '2025-11-16', level: 2, count: 4 },
      { date: '2025-11-23', level: 0, count: 0 },
    ]);
  });

  it('reads the yearly total, including thousands separators', () => {
    expect(parseContributions(html).total).toBe(1468);
  });

  it('falls back to summing days when the total is missing', () => {
    const r = parseContributions(html.replace(/<h2[\s\S]*?<\/h2>/, ''));
    expect(r.total).toBe(4);
  });
});
