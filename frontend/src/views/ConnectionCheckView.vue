<script setup lang="ts">
import type { ConnectionCheckVM } from '../viewmodels/ConnectionCheckVM';

// 接続確認画面（動作確認用。本番の画面ができたら消してよい）
// ビューは、ビューモデルの状態を表示して、操作をビューモデルに伝えるだけ。

const props = defineProps<{ vm: ConnectionCheckVM }>();
const { serverUrl, log, statusLabel, isConnected, lastError, connect, disconnect, tryCreateRoom } = props.vm;
</script>

<template>
  <main class="check">
    <h1>空中絵しりとり：接続確認</h1>

    <label class="url">
      サーバーのURL
      <input v-model="serverUrl" :disabled="isConnected" />
    </label>

    <p class="status" :data-connected="isConnected">{{ statusLabel }}</p>
    <p v-if="lastError" class="error">{{ lastError }}</p>

    <div class="buttons">
      <button v-if="!isConnected" @click="connect">つなぐ</button>
      <button v-else @click="disconnect">切る</button>
      <button :disabled="!isConnected" @click="tryCreateRoom">試しに部屋を作る</button>
    </div>

    <h2>受け取ったメッセージ</h2>
    <ul class="log">
      <li v-for="(line, i) in log" :key="i">{{ line }}</li>
      <li v-if="log.length === 0" class="empty">まだありません</li>
    </ul>
  </main>
</template>

<style scoped>
.check {
  max-width: 640px;
  margin: 40px auto;
  padding: 0 16px;
  font-family: 'Hiragino Sans', sans-serif;
  line-height: 1.6;
}
.url {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.url input {
  padding: 8px;
  font-size: 16px;
}
.status {
  font-weight: bold;
}
.status[data-connected='true'] {
  color: #2f855a;
}
.error {
  color: #c53030;
}
.buttons {
  display: flex;
  gap: 8px;
}
.buttons button {
  padding: 8px 16px;
  white-space: nowrap;
  font-size: 16px;
}
.log {
  padding-left: 20px;
  font-family: ui-monospace, monospace;
  font-size: 14px;
}
.empty {
  color: #888;
}
</style>
