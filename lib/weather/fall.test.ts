import { expect, test } from 'bun:test';
import { cloudiness, isCloud } from './cloud';
import { fallBand } from './fall';
import { precipKind } from './forecast';

test('rain bands follow the AMS limits of 2.5 and 7.6 mm/h', () => {
  expect(fallBand('rain', 0.1).band).toBe('drizzle');
  expect(fallBand('rain', 0.49).band).toBe('drizzle');
  expect(fallBand('rain', 0.5).band).toBe('light');
  expect(fallBand('rain', 2.49).band).toBe('light');
  expect(fallBand('rain', 2.5).band).toBe('moderate');
  expect(fallBand('rain', 7.59).band).toBe('moderate');
  expect(fallBand('rain', 7.6).band).toBe('heavy');
  expect(fallBand('rain', 50).band).toBe('heavy');
});

test('particle count rises with intensity and stays within the cap', () => {
  const counts = [0.1, 1, 4, 10, 100].map((mm) => fallBand('rain', mm).count);
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
  expect(new Set(counts).size).toBe(counts.length);
  expect(counts.at(-1)).toBe(200);
  expect(fallBand('rain', 0).count).toBe(8);
  expect(fallBand('rain', -1).count).toBe(8);
});

test('rain falls faster and longer as it gets heavier', () => {
  const light = fallBand('rain', 1);
  const heavy = fallBand('rain', 10);
  expect(heavy.speed).toBeGreaterThan(light.speed);
  expect(heavy.length).toBeGreaterThan(light.length);
});

test('snow counts double the water equivalent and falls slower than rain', () => {
  expect(fallBand('snow', 1.25).band).toBe('moderate');
  expect(fallBand('snow', 1.25).count).toBe(fallBand('rain', 2.5).count);
  const snow = fallBand('snow', 1);
  expect(snow.snowSpeed).toBeLessThan(snow.speed);
});

test('cloudiness is 0 up to 1 okta, 1 from 7 oktas, linear between', () => {
  expect(cloudiness(0)).toBe(0);
  expect(cloudiness(12.5)).toBe(0);
  expect(cloudiness(50)).toBe(0.5);
  expect(cloudiness(87.5)).toBe(1);
  expect(cloudiness(100)).toBe(1);
  expect(cloudiness(-5)).toBe(0);
  expect(cloudiness(140)).toBe(1);
});

test('cloud cover is empty at 0 percent and full at 100 percent for any noise', () => {
  const samples = [0, 0.25, 0.5, 0.75, 1];
  for (const n of samples) for (const d of samples) {
    expect(isCloud(n, d, 0)).toBe(false);
    expect(isCloud(n, d, 100)).toBe(true);
  }
});

test('cloud cover grows with the fraction', () => {
  const covered = (pct: number) => {
    let count = 0;
    for (let i = 0; i < 100; i++) if (isCloud(i / 99, (i * 7 % 16) / 16, pct)) count++;
    return count;
  };
  expect(covered(25)).toBeLessThan(covered(50));
  expect(covered(50)).toBeLessThan(covered(75));
  expect(covered(75)).toBeLessThan(covered(100));
});

test('a rain-free symbol with measurable precipitation uses the temperature', () => {
  const base = { symbol: 'cloudy', precipitation: 0.5 };
  expect(precipKind({ ...base, temperatureC: -3 })).toBe('snow');
  expect(precipKind({ ...base, temperatureC: 0 })).toBe('snow');
  expect(precipKind({ ...base, temperatureC: 1 })).toBe('sleet');
  expect(precipKind({ ...base, temperatureC: 1.5 })).toBe('sleet');
  expect(precipKind({ ...base, temperatureC: 4 })).toBe('rain');
  expect(precipKind(base)).toBe('rain');
  expect(precipKind({ symbol: 'cloudy', precipitation: 0.05, temperatureC: -3 })).toBe('none');
  expect(precipKind({ symbol: 'rain', precipitation: 0.5, temperatureC: -3 })).toBe('rain');
});
