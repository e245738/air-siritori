// フロントエンドとサーバーで共通の、通信メッセージの型。
// server/README.md の「通信仕様（暫定）」と、server/src の実装（2026-12-15時点）に合わせている。
// 形式を変えるときは、フロントエンド担当とサーバー担当の両方に知らせること。
//
// メモ：server/src/protocol.ts にも同じ定数（COLORS・SHAPES）と型の一部がある。
// サーバー側がこのファイルを使うように切り替えるかどうかは、サーバー担当が決める。

// ---- 定数 ----

/** プレイヤーが選べるアイコンの色 */
export const COLORS = ['#e76f51', '#3974c9', '#38a169', '#9b59b6', '#e5a329', '#d95691'] as const;
/** プレイヤーが選べるアイコンの形 */
export const SHAPES = ['●', '▲', '■', '♥', '★', '◆'] as const;
/** サーバーが受け付けるリアクション（暫定。UIの「すごい・おもしろい・わかった」とはまだ対応していない） */
export const REACTIONS = ['👍', '👏', '❤️'] as const;

export type Reaction = (typeof REACTIONS)[number];

// ---- ゲームの設定とプレイヤー ----

export type Mode = 'normal' | 'battle';
export type Difficulty = 'easy' | 'normal' | 'hard';

export type Settings = {
  mode: Mode;
  difficulty: Difficulty;
  /** 1人あたりの描く回数 */
  rounds: 2 | 3 | 4;
  /** 描く時間（秒） */
  drawSeconds: 30 | 45 | 60;
};

export type Profile = {
  /** 1〜20文字 */
  name: string;
  /** COLORS のどれか。部屋の中で重複不可 */
  color: string;
  /** SHAPES のどれか */
  shape: string;
};

export type PlayerInfo = Profile & { id: string };

// ---- 軌跡 ----

export type Point = { x: number; y: number };
/** 軌跡は1本の線分ずつ送る（座標系・送る頻度はフロントとサーバーで要相談） */
export type Segment = { from: Point; to: Point };

// ---- ゲームの状態（サーバー → クライアントの state に入る） ----

export type Judgment = { ok: boolean; reason: string };
export type TurnPhase = 'ready' | 'drawing' | 'answer' | 'finished';
/** ゲーム全体の段階。全ターンが終わると 'result' になる */
export type GamePhase = TurnPhase | 'result';

type GameBase = {
  gameId: string;
  phase: GamePhase;
  /** 0始まり */
  turnIndex: number;
  totalTurns: number;
  drawerId: string | null;
  /** 締め切り（Unixミリ秒）。締め切りがない段階では null */
  deadline: number | null;
  /** 戦闘モードでない場合は null */
  maxHP: number | null;
};

export type PreviousTurn = {
  index: number;
  playerId: string;
  /** 回答の文字数。今の描画者にだけ届く */
  length?: number;
};

/** ゲーム中の状態 */
export type PlayingGame = GameBase & {
  /** 最初のターンだけ、最初の文字が入る */
  initial: string | null;
  /** しりとりの参照元のターン番号（なければ -1） */
  referenceIndex: number;
  /** 直前のターンを飛ばして参照するとき true（「ん」や未回答のとき） */
  skipPrevious: boolean;
  previous: PreviousTurn[];
};

export type TurnResult = {
  index: number;
  playerId: string;
  name?: string;
  answer: string;
  judgment: Judgment | null;
  damage: number;
  /** このターンのあとのボスのHP。戦闘モードでない場合は null */
  hp: number | null;
};

/** 全ターン終了後の状態 */
export type FinishedGame = GameBase & {
  phase: 'result';
  results: TurnResult[];
  bossHP: number | null;
  defeated: boolean | null;
};

export type GameState = PlayingGame | FinishedGame;

/** マッチング中（ロビー）の部屋 */
export type LobbyRoom = {
  number: string;
  hostId: string;
  players: PlayerInfo[];
  settings: Settings;
  game: null;
};

/** ゲーム開始後の部屋 */
export type InGameRoom = {
  players: PlayerInfo[];
  settings: Settings;
  game: GameState;
};

export type RoomState = LobbyRoom | InGameRoom;

// ---- メッセージ ----

/** ゲーム開始後のターン操作に必ず付ける情報 */
type TurnRef = { gameId: string; turnIndex: number };

/** クライアント → サーバー */
export type ClientMessage =
  | { type: 'createRoom'; profile: Profile }
  | { type: 'joinRoom'; roomNumber: string; profile: Profile }
  | { type: 'profile'; profile: Profile }
  /** ホストのみ。一部だけ変えてもよい */
  | { type: 'settings'; settings: Partial<Settings> }
  /** ホストのみ。2〜4人 */
  | { type: 'start' }
  | ({ type: 'drawStart' } & TurnRef)
  | ({ type: 'drawEnd' } & TurnRef)
  | ({ type: 'line'; strokeId: string; segment: Segment } & TurnRef)
  | ({ type: 'erase'; strokeId: string } & TurnRef)
  | ({ type: 'clear' } & TurnRef)
  | ({ type: 'answer'; answer: string } & TurnRef)
  /** 観戦者のみ */
  | ({ type: 'reaction'; emoji: Reaction } & TurnRef)
  /** 結果画面からの再プレイ投票 */
  | { type: 'replay'; gameId: string }
  | { type: 'leave' };

/** サーバー → クライアント */
export type ServerMessage =
  | { type: 'connected' }
  | { type: 'joined'; playerId: string }
  | { type: 'state'; room: RoomState }
  /** 送った本人にも届くので、二重に描かないよう注意 */
  | ({ type: 'line'; strokeId: string; segment: Segment } & TurnRef)
  | ({ type: 'erase'; strokeId: string } & TurnRef)
  | ({ type: 'clear' } & TurnRef)
  | ({ type: 'reaction'; emoji: string; name: string } & TurnRef)
  | { type: 'replayVotes'; count: number; total: number }
  | { type: 'notice'; message: string }
  | { type: 'gameAborted'; message: string }
  | { type: 'left' }
  | { type: 'error'; message: string };

export type ServerMessageType = ServerMessage['type'];
/** type から、そのメッセージの型を取り出す（例：ServerMessageOf<'joined'>） */
export type ServerMessageOf<T extends ServerMessageType> = Extract<ServerMessage, { type: T }>;
