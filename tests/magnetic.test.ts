import { describe, expect, it } from 'vitest';
import { MAX_PULL, pull } from '../src/scripts/magnetic-core';

const box = { left: 100, top: 100, width: 120, height: 44 };
const rest = { x: 0, y: 0 };

describe('magnetic pull', () => {
  it('stays put at the centre', () => {
    expect(pull(160, 122, box, rest)).toEqual({ x: 0, y: 0 });
  });
  it('leans toward the cursor, up to the max at the edge', () => {
    expect(pull(220, 144, box, rest)).toEqual(MAX_PULL);
    expect(pull(100, 100, box, rest)).toEqual({ x: -MAX_PULL.x, y: -MAX_PULL.y });
    expect(pull(190, 122, box, rest)).toEqual({ x: MAX_PULL.x / 2, y: 0 });
  });
  it('never pulls past the max', () => {
    expect(pull(1000, -1000, box, rest)).toEqual({ x: MAX_PULL.x, y: -MAX_PULL.y });
  });
  it('measures from the resting centre, not the moved one', () => {
    const moved = { ...box, left: box.left + 3, top: box.top + 2 };
    expect(pull(160, 122, moved, { x: 3, y: 2 })).toEqual({ x: 0, y: 0 });
  });
  it('copes with a zero-size box', () => {
    expect(pull(5, 5, { left: 0, top: 0, width: 0, height: 0 }, rest)).toEqual({ x: 0, y: 0 });
  });
});
