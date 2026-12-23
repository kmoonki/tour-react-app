import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // GitHub 저장소 이름으로 반드시 변경하세요 (예: '/tour-react-app/')
  base: '/tour-react-app/',
});