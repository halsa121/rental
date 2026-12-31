import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('src/sim không đụng tới hiển thị, giờ thật hay Math.random', () => {
  const banned = /from ['"]phaser|from ['"]\.\.\/(game|ui|session)|Math\.random|\bDate\b|\bdocument\b|\bwindow\b|localStorage|performance\./;
  for (const file of readdirSync('src/sim')) {
    const code = readFileSync(`src/sim/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    expect(code.match(banned)?.[0], file).toBeUndefined();
  }
});
