import { createApp } from 'vue';
import App from './App.vue';
import { Communication } from './models/Communication';
import { ConnectionCheckVM } from './viewmodels/ConnectionCheckVM';

// アプリの組み立て場所。
// モデル → ビューモデルの順に1つずつ作り、ビューにはビューモデルだけを渡す。
// （ビューがモデルを直接作ったり触ったりしないようにするため）

const communication = new Communication();
const connectionCheckVM = new ConnectionCheckVM(communication);

createApp(App, { connectionCheckVM }).mount('#app');
