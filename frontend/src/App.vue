<script setup lang="ts">
import type { ConnectionCheckVM } from './viewmodels/ConnectionCheckVM';
import ConnectionCheckView from './views/ConnectionCheckView.vue';

// 今は接続確認画面だけを出している。
// 画面が増えたら、アプリVM（現在の画面）を見て、表示する画面を切り替える。

defineProps<{ connectionCheckVM: ConnectionCheckVM }>();
</script>

<template>
  <ConnectionCheckView :vm="connectionCheckVM" />
</template>
