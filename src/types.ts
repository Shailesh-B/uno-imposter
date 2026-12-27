export type RoomStatus =
  | 'lobby'
  | 'answering'
  | 'reveal_question'
  | 'discuss'
  | 'voting'
  | 'round_result'
  | 'match_over';

export type GameMode = 'single' | 'multi';

export type PackId =
  | 'random'
  | 'chaos'
  | 'desi'
  | 'room'
  | 'numbers'
  | 'life'
  | 'custom';

export type AnswerType =
  | 'text'
  | 'food'
  | 'place'
  | 'number'
  | 'scale'
  | 'player';

export interface PackMeta {
  id: PackId;
  name: string;
  emoji: string;
  tagline: string;
}

export interface QuestionPair {
  id: string;
  pack: Exclude<PackId, 'random'>;
  answerType: AnswerType;
  hint: string;
  realQuestion: string;
  impostorQuestion: string;
}

export interface RoomSettings {
  mode: GameMode;
  totalRounds: number; // used when mode === 'multi' (3, 5, 7, 10)
  impostorCount: number; // 1 or 2
  answerTimerSec: number; // 0 = off, else 30, 45, 60
  selectedPacks: PackId[];
}

export interface RoomPlayer {
  id: string;
  name: string;
  colorIndex: number;
  joinedAt: number;
  score: number;
  impostorTurns: number;
  correctVotes: number;
  impostorSurvivals: number;
}

export interface PrivatePrompt {
  roundNumber: number;
  question: string;
  hint: string;
  answerType: AnswerType;
}

export interface HostRoundSecret {
  roundNumber: number;
  questionId: string;
  realQuestion: string;
  impostorQuestion: string;
  impostorIds: string[];
}

export interface RoundResult {
  impostorIds: string[];
  impostorQuestion: string;
  voteCounts: Record<string, number>;
  mostVotedIds: string[];
  outcome: 'civilians' | 'impostors' | 'tie';
  pointDeltas: Record<string, number>;
}

export interface ActiveRound {
  number: number;
  startedAt: number;
  answerDeadline: number | null;
  answerType: AnswerType;
  hint: string;
  pack: Exclude<PackId, 'random'>;
  realQuestion?: string; // written only once answering ends
  answers?: Record<string, string>;
  votes?: Record<string, string>;
  result?: RoundResult;
}

export interface RoomData {
  code: string;
  hostId: string;
  createdAt: number;
  status: RoomStatus;
  settings: RoomSettings;
  players: Record<string, RoomPlayer>;
  usedQuestionIds?: string[];
  customQuestions?: QuestionPair[];
  round?: ActiveRound | null;
}
