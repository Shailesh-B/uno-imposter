import { QuestionPair, RoomPlayer, RoundResult } from '../types';

export function maxImpostorsFor(playerCount: number): number {
  if (playerCount >= 6) return 2;
  return 1;
}

/**
 * Soft-bag impostor selection:
 * Keeps impostor turns balanced across players regardless of totalRounds (3, 5, 7, 10)
 * while still allowing a small chance of repeat so nobody can deduce the last round by elimination.
 */
export function selectImpostors(
  players: RoomPlayer[],
  requestedCount: number
): string[] {
  const count = Math.min(
    Math.max(1, requestedCount),
    maxImpostorsFor(players.length)
  );
  const minTurns = Math.min(...players.map((p) => p.impostorTurns ?? 0));

  const pool = players.map((p) => {
    const diff = (p.impostorTurns ?? 0) - minTurns;
    const weight = diff === 0 ? 10 : diff === 1 ? 1.5 : 0.25;
    return { id: p.id, weight };
  });

  const chosen: string[] = [];
  for (let i = 0; i < count; i++) {
    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    let pickedIdx = 0;
    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].weight;
      if (roll <= 0) {
        pickedIdx = j;
        break;
      }
    }
    chosen.push(pool[pickedIdx].id);
    pool.splice(pickedIdx, 1);
  }

  return chosen;
}

/**
 * Picks a random unused question from the eligible pool.
 * Automatically resets used history if the pool is exhausted.
 */
export function pickQuestion(
  eligible: QuestionPair[],
  usedIds: string[]
): { question: QuestionPair; resetUsed: boolean } {
  const usedSet = new Set(usedIds);
  const fresh = eligible.filter((q) => !usedSet.has(q.id));
  if (fresh.length > 0) {
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    return { question: pick, resetUsed: false };
  }
  const pick = eligible[Math.floor(Math.random() * eligible.length)];
  return { question: pick, resetUsed: true };
}

/**
 * EV-Symmetric Scoring across any round count & player count:
 * - Civilian: +2 pts for voting for an actual Impostor.
 * - Impostor:
 *    - Survives (not among most-voted): +3 pts
 *    - Ties for most-voted with a civilian: +1 pt
 *    - Caught (sole most-voted, or tied only with another impostor): 0 pts
 *
 * Expected value check (~60% catch rate):
 *   Civilian EV = 0.60 * 2 = 1.20 pts/round
 *   Impostor EV = 0.40 * 3 = 1.20 pts/round
 */
export function computeRoundResult(
  players: RoomPlayer[],
  votes: Record<string, string>,
  impostorIds: string[],
  impostorQuestion: string
): RoundResult {
  const impostorSet = new Set(impostorIds);
  const voteCounts: Record<string, number> = {};

  for (const p of players) {
    voteCounts[p.id] = 0;
  }

  for (const targetId of Object.values(votes)) {
    if (targetId && voteCounts[targetId] !== undefined) {
      voteCounts[targetId] += 1;
    }
  }

  const maxVotes = Math.max(0, ...Object.values(voteCounts));
  const mostVotedIds =
    maxVotes > 0
      ? Object.entries(voteCounts)
          .filter(([, c]) => c === maxVotes)
          .map(([id]) => id)
      : [];

  const mostVotedSet = new Set(mostVotedIds);
  const anyCivilianMostVoted = mostVotedIds.some((id) => !impostorSet.has(id));
  const anyImpostorMostVoted = mostVotedIds.some((id) => impostorSet.has(id));

  const pointDeltas: Record<string, number> = {};

  for (const p of players) {
    if (impostorSet.has(p.id)) {
      if (mostVotedSet.has(p.id)) {
        // Caught cleanly if no civilian shares the top vote count
        pointDeltas[p.id] = anyCivilianMostVoted ? 1 : 0;
      } else {
        // Survived!
        pointDeltas[p.id] = 3;
      }
    } else {
      const votedFor = votes[p.id];
      pointDeltas[p.id] = votedFor && impostorSet.has(votedFor) ? 2 : 0;
    }
  }

  let outcome: RoundResult['outcome'];
  if (anyImpostorMostVoted && !anyCivilianMostVoted) {
    outcome = 'civilians';
  } else if (anyImpostorMostVoted && anyCivilianMostVoted) {
    outcome = 'tie';
  } else {
    outcome = 'impostors';
  }

  return {
    impostorIds,
    impostorQuestion,
    voteCounts,
    mostVotedIds,
    outcome,
    pointDeltas,
  };
}

/**
 * Generates an easy-to-read 4-character room code (no ambiguous 0/O/1/I).
 */
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
