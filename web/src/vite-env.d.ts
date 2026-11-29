/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ROUTER?: 'memory' | 'browser';
  readonly VITE_START?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
