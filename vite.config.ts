import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Bản build là một file HTML duy nhất (dist/index.html), mở trực tiếp là chơi được.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
});
