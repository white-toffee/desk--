import { defineConfig, loadEnv } from 'vite';
import { modelBridge } from './server/model-bridge.ts';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [modelBridge(loadEnv(mode, process.cwd(), 'INN_AI_'))],
}));
