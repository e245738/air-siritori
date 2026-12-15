/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 接続するサーバーのURL（例：ws://127.0.0.1:3000/ws）。frontend/.env.local で変えられる */
  readonly VITE_SERVER_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
