import {
  get,
  onValue,
  ref,
  remove,
  set,
  update,
  Unsubscribe,
} from 'firebase/database';
import { db, ensureAnonymousAuth } from './firebase';
import {
  HostRoundSecret,
  PrivatePrompt,
  QuestionPair,
  RoomData,
  RoomPlayer,
  RoomSettings,
} from '../types';
import {
  computeRoundResult,
  generateRoomCode,
  maxImpostorsFor,
  pickQuestion,
  selectImpostors,
} from '../utils/scoring';

function requireDb() {
  if (!db) {
    throw new Error('Firebase Realtime Database is not configured.');
  }
  return db;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  mode: 'multi',
  totalRounds: 5,
  impostorCount: 1,
  answerTimerSec: 45,
  selectedPacks: ['random'],
};

export async function createRoom(
  playerName: string,
  colorIndex: number
): Promise<{ code: string; uid: string }> {
  const database = requireDb();
  const uid = await ensureAnonymousAuth();

  let code = generateRoomCode();
  for (let attempt = 0; attempt < 6; attempt++) {
    const existing = await get(ref(database, `rooms/${code}`));
    if (!existing.exists()) break;
    code = generateRoomCode();
  }

  const now = Date.now();
  const hostPlayer: RoomPlayer = {
    id: uid,
    name: playerName.trim().slice(0, 18),
    colorIndex,
    joinedAt: now,
    score: 0,
    impostorTurns: 0,
    correctVotes: 0,
    impostorSurvivals: 0,
  };

  const room: RoomData = {
    code,
    hostId: uid,
    createdAt: now,
    status: 'lobby',
    settings: { ...DEFAULT_ROOM_SETTINGS },
    players: { [uid]: hostPlayer },
    usedQuestionIds: [],
    customQuestions: [],
    round: null,
  };

  await set(ref(database, `rooms/${code}`), room);
  return { code, uid };
}

export async function joinRoom(
  rawCode: string,
  playerName: string,
  colorIndex: number
): Promise<{ code: string; uid: string }> {
  const database = requireDb();
  const uid = await ensureAnonymousAuth();
  const code = rawCode.trim().toUpperCase();

  if (code.length !== 4) {
    throw new Error('Room code must be 4 characters.');
  }

  const snap = await get(ref(database, `rooms/${code}`));
  if (!snap.exists()) {
    throw new Error(`Room "${code}" not found. Double-check the code!`);
  }

  const room = snap.val() as RoomData;
  const existingPlayer = room.players?.[uid];

  if (existingPlayer) {
    // Rejoining seamlessly (e.g. after refresh or screen lock)
    await update(ref(database, `rooms/${code}/players/${uid}`), {
      name: playerName.trim().slice(0, 18) || existingPlayer.name,
      colorIndex,
    });
    return { code, uid };
  }

  if (room.status !== 'lobby') {
    throw new Error('This room is mid-game. Wait for the host to return to lobby!');
  }

  const playerCount = Object.keys(room.players ?? {}).length;
  if (playerCount >= 12) {
    throw new Error('Room is full (max 12 players).');
  }

  const newPlayer: RoomPlayer = {
    id: uid,
    name: playerName.trim().slice(0, 18),
    colorIndex,
    joinedAt: Date.now(),
    score: 0,
    impostorTurns: 0,
    correctVotes: 0,
    impostorSurvivals: 0,
  };

  await set(ref(database, `rooms/${code}/players/${uid}`), newPlayer);
  return { code, uid };
}

export async function leaveRoom(
  code: string,
  uid: string,
  room: RoomData | null
): Promise<void> {
  const database = requireDb();
  const players = Object.values(room?.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const remaining = players.filter((p) => p.id !== uid);

  if (room && room.hostId === uid) {
    if (remaining.length === 0) {
      // Last player leaving: clean up room
      await remove(ref(database, `rooms/${code}`)).catch(() => {});
      await remove(ref(database, `roomSecrets/${code}`)).catch(() => {});
      await Promise.all(
        players.map((p) =>
          remove(ref(database, `roomPrivate/${code}/${p.id}`)).catch(() => {})
        )
      );
      return;
    }
    // Transfer host to next earliest player before removing self
    await update(ref(database, `rooms/${code}`), {
      hostId: remaining[0].id,
    });
  }

  await remove(ref(database, `rooms/${code}/players/${uid}`));
}

export async function kickPlayer(code: string, targetUid: string): Promise<void> {
  const database = requireDb();
  await remove(ref(database, `rooms/${code}/players/${targetUid}`));
}

export async function updateRoomSettings(
  code: string,
  patch: Partial<RoomSettings>
): Promise<void> {
  const database = requireDb();
  await update(ref(database, `rooms/${code}/settings`), patch);
}

export async function saveCustomQuestions(
  code: string,
  customQuestions: QuestionPair[]
): Promise<void> {
  const database = requireDb();
  await set(ref(database, `rooms/${code}/customQuestions`), customQuestions);
}

export async function startRound(
  room: RoomData,
  builtInQuestions: QuestionPair[],
  options?: { resetMatch?: boolean }
): Promise<void> {
  const database = requireDb();
  const players = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );

  if (players.length < 3) {
    throw new Error('Need at least 3 players to start!');
  }

  const resetMatch = Boolean(options?.resetMatch);
  const workingPlayers: RoomPlayer[] = resetMatch
    ? players.map((p) => ({
        ...p,
        score: 0,
        impostorTurns: 0,
        correctVotes: 0,
        impostorSurvivals: 0,
      }))
    : players;

  // Build eligible question pool
  const custom = room.customQuestions ?? [];
  const allQuestions = [...builtInQuestions, ...custom];
  const selected = room.settings.selectedPacks ?? ['random'];
  const eligible = selected.includes('random')
    ? allQuestions
    : allQuestions.filter((q) => selected.includes(q.pack));

  const pool = eligible.length > 0 ? eligible : builtInQuestions;
  const { question, resetUsed } = pickQuestion(pool, room.usedQuestionIds ?? []);

  const safeImpostorCount = Math.min(
    room.settings.impostorCount,
    maxImpostorsFor(workingPlayers.length)
  );
  const impostorIds = selectImpostors(workingPlayers, safeImpostorCount);
  const impostorSet = new Set(impostorIds);

  const nextRoundNumber = resetMatch ? 1 : (room.round?.number ?? 0) + 1;
  const now = Date.now();
  const timerSec = room.settings.answerTimerSec ?? 45;
  const answerDeadline = timerSec > 0 ? now + timerSec * 1000 : null;

  // 1. Write private prompts per player (matches roomPrivate/$roomCode/$uid rule)
  await Promise.all(
    workingPlayers.map((p) => {
      const prompt: PrivatePrompt = {
        roundNumber: nextRoundNumber,
        question: impostorSet.has(p.id)
          ? question.impostorQuestion
          : question.realQuestion,
        hint: question.hint,
        answerType: question.answerType,
      };
      return set(ref(database, `roomPrivate/${room.code}/${p.id}`), prompt);
    })
  );

  // 2. Write host-only secret (cannot be read by non-hosts)
  const secret: HostRoundSecret = {
    roundNumber: nextRoundNumber,
    questionId: question.id,
    realQuestion: question.realQuestion,
    impostorQuestion: question.impostorQuestion,
    impostorIds,
  };
  await set(ref(database, `roomSecrets/${room.code}`), secret);

  // 3. Update public room state (no impostorIds, no realQuestion yet)
  const nextUsed = resetUsed
    ? [question.id]
    : [...(room.usedQuestionIds ?? []), question.id];

  const updates: Record<string, unknown> = {
    status: 'answering',
    usedQuestionIds: nextUsed,
    round: {
      number: nextRoundNumber,
      startedAt: now,
      answerDeadline,
      answerType: question.answerType,
      hint: question.hint,
      pack: question.pack,
    },
  };

  if (resetMatch) {
    const resetPlayersMap: Record<string, RoomPlayer> = {};
    for (const p of workingPlayers) {
      resetPlayersMap[p.id] = p;
    }
    updates.players = resetPlayersMap;
  }

  await update(ref(database, `rooms/${room.code}`), updates);
}

export async function submitAnswer(
  code: string,
  uid: string,
  answer: string
): Promise<void> {
  const database = requireDb();
  const clean = answer.trim().slice(0, 36);
  if (!clean) return;
  await set(ref(database, `rooms/${code}/round/answers/${uid}`), clean);
}

export async function triggerRevealQuestion(code: string): Promise<void> {
  const database = requireDb();
  const secretSnap = await get(ref(database, `roomSecrets/${code}`));
  if (!secretSnap.exists()) return;
  const secret = secretSnap.val() as HostRoundSecret;

  await update(ref(database, `rooms/${code}`), {
    status: 'reveal_question',
    'round/realQuestion': secret.realQuestion,
  });
}

export async function startDiscussion(code: string): Promise<void> {
  const database = requireDb();
  await update(ref(database, `rooms/${code}`), {
    status: 'discuss',
  });
}

export async function startVoting(code: string): Promise<void> {
  const database = requireDb();
  await update(ref(database, `rooms/${code}`), {
    status: 'voting',
  });
}

export async function submitVote(
  code: string,
  uid: string,
  targetUid: string
): Promise<void> {
  const database = requireDb();
  await set(ref(database, `rooms/${code}/round/votes/${uid}`), targetUid);
}

export async function resolveVoting(room: RoomData): Promise<void> {
  const database = requireDb();
  const secretSnap = await get(ref(database, `roomSecrets/${room.code}`));
  if (!secretSnap.exists()) return;
  const secret = secretSnap.val() as HostRoundSecret;

  const players = Object.values(room.players ?? {});
  const votes = room.round?.votes ?? {};

  const result = computeRoundResult(
    players,
    votes,
    secret.impostorIds,
    secret.impostorQuestion
  );

  const impostorSet = new Set(secret.impostorIds);
  const updatedPlayers: Record<string, RoomPlayer> = {};

  for (const p of players) {
    const delta = result.pointDeltas[p.id] ?? 0;
    const isImp = impostorSet.has(p.id);
    updatedPlayers[p.id] = {
      ...p,
      score:
        room.settings.mode === 'multi'
          ? (p.score ?? 0) + delta
          : p.score ?? 0,
      impostorTurns: (p.impostorTurns ?? 0) + (isImp ? 1 : 0),
      correctVotes: (p.correctVotes ?? 0) + (!isImp && delta > 0 ? 1 : 0),
      impostorSurvivals:
        (p.impostorSurvivals ?? 0) + (isImp && delta === 3 ? 1 : 0),
    };
  }

  await update(ref(database, `rooms/${room.code}`), {
    status: 'round_result',
    players: updatedPlayers,
    'round/result': result,
  });
}

export async function finishMatch(code: string): Promise<void> {
  const database = requireDb();
  await update(ref(database, `rooms/${code}`), {
    status: 'match_over',
  });
}

export async function returnToLobby(room: RoomData): Promise<void> {
  const database = requireDb();
  const resetPlayers: Record<string, RoomPlayer> = {};
  for (const p of Object.values(room.players ?? {})) {
    resetPlayers[p.id] = {
      ...p,
      score: 0,
      impostorTurns: 0,
      correctVotes: 0,
      impostorSurvivals: 0,
    };
  }
  await update(ref(database, `rooms/${room.code}`), {
    status: 'lobby',
    players: resetPlayers,
    round: null,
  });
}

export function subscribeRoom(
  code: string,
  callback: (room: RoomData | null) => void
): Unsubscribe {
  const database = requireDb();
  return onValue(ref(database, `rooms/${code}`), (snap) => {
    callback(snap.exists() ? (snap.val() as RoomData) : null);
  });
}

export function subscribePrivatePrompt(
  code: string,
  uid: string,
  callback: (prompt: PrivatePrompt | null) => void
): Unsubscribe {
  const database = requireDb();
  return onValue(ref(database, `roomPrivate/${code}/${uid}`), (snap) => {
    callback(snap.exists() ? (snap.val() as PrivatePrompt) : null);
  });
}
