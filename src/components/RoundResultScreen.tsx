import {
  ArrowRight,
  Crown,
  Flame,
  RotateCcw,
  ShieldCheck,
  Skull,
  Trophy,
} from 'lucide-react';
import { RoomData } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface RoundResultScreenProps {
  room: RoomData;
  myUid: string;
  advancing: boolean;
  onNextRound: () => void;
  onFinishMatch: () => void;
  onReturnToLobby: () => void;
}

export function RoundResultScreen({
  room,
  myUid,
  advancing,
  onNextRound,
  onFinishMatch,
  onReturnToLobby,
}: RoundResultScreenProps) {
  const round = room.round!;
  const result = round.result!;
  const isHost = room.hostId === myUid;
  const players = Object.values(room.players ?? {});
  const playersById = room.players ?? {};
  const impostorSet = new Set(result.impostorIds);
  const impostors = result.impostorIds
    .map((id) => playersById[id])
    .filter(Boolean);

  const isMulti = room.settings.mode === 'multi';
  const isLastRound = isMulti && round.number >= room.settings.totalRounds;

  const sortedLeaderboard = [...players].sort((a, b) => b.score - a.score);

  const bannerConfig = {
    civilians: {
      icon: ShieldCheck,
      title: 'IMPOSTOR CAUGHT!',
      subtitle: 'The room saw right through the bluff.',
      bg: 'from-emerald-500/20 to-teal-500/10 border-emerald-400/40',
      text: 'text-emerald-300',
    },
    impostors: {
      icon: Skull,
      title: 'IMPOSTOR SURVIVED!',
      subtitle: 'Masterclass gaslighting. Nobody suspected a thing.',
      bg: 'from-rose-500/25 to-amber-500/10 border-rose-400/40',
      text: 'text-rose-300',
    },
    tie: {
      icon: Flame,
      title: 'TIED VOTE!',
      subtitle: 'Pure chaos — the Impostor barely slipped away!',
      bg: 'from-amber-500/20 to-rose-500/15 border-amber-400/40',
      text: 'text-amber-300',
    },
  }[result.outcome];

  const BannerIcon = bannerConfig.icon;

  return (
    <div className="space-y-4 pb-8 animate-pop-in">
      {/* Verdict Banner */}
      <div
        className={`rounded-3xl bg-gradient-to-br ${bannerConfig.bg} border p-5 text-center space-y-2`}
      >
        <BannerIcon className={`w-10 h-10 mx-auto ${bannerConfig.text}`} />
        <h1 className={`text-2xl font-black tracking-tight ${bannerConfig.text}`}>
          {bannerConfig.title}
        </h1>
        <p className="text-xs text-white/70 font-medium">
          {bannerConfig.subtitle}
        </p>
      </div>

      {/* THE PUNCHLINE: Impostor + Their Secret Question */}
      <div className="rounded-3xl bg-[#131726] border border-rose-400/35 p-5 space-y-4 shadow-xl">
        <p className="text-[11px] uppercase tracking-widest font-black text-rose-400">
          {impostors.length > 1 ? 'The Impostors Were' : 'The Impostor Was'}
        </p>

        <div className="space-y-3">
          {impostors.map((imp) => {
            const impAnswer = round.answers?.[imp.id];
            return (
              <div
                key={imp.id}
                className="flex items-center gap-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 p-3"
              >
                <PlayerAvatar
                  name={imp.name}
                  colorIndex={imp.colorIndex}
                  size="md"
                  ring
                />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-black text-white">{imp.name}</p>
                  <p className="text-sm font-bold text-amber-300">
                    Answered: {impAnswer ? `“${impAnswer}”` : '(No answer)'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Secret Question Reveal */}
        <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2">
          <p className="text-[10px] uppercase tracking-widest font-extrabold text-amber-400">
            What They Were Actually Asked 😂
          </p>
          <p className="text-lg font-black text-white leading-snug">
            &ldquo;{result.impostorQuestion}&rdquo;
          </p>
          <div className="pt-2 border-t border-white/10">
            <p className="text-[10px] uppercase tracking-wider font-bold text-white/40">
              Everyone Else Was Asked
            </p>
            <p className="text-xs font-semibold text-white/70 mt-0.5">
              &ldquo;{round.realQuestion}&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* Vote Breakdown */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
        <p className="text-xs uppercase tracking-wider font-extrabold text-white/55">
          Vote Breakdown
        </p>
        <div className="space-y-1.5">
          {players.map((p) => {
            const votesForMe = result.voteCounts[p.id] ?? 0;
            const votedTarget = round.votes?.[p.id]
              ? playersById[round.votes[p.id]]?.name
              : null;
            const isImp = impostorSet.has(p.id);
            const delta = result.pointDeltas[p.id] ?? 0;

            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-xl bg-white/[0.03]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PlayerAvatar
                    name={p.name}
                    colorIndex={p.colorIndex}
                    size="xs"
                  />
                  <span
                    className={`font-bold truncate ${
                      isImp ? 'text-rose-300' : 'text-white'
                    }`}
                  >
                    {p.name}
                  </span>
                  <span className="text-white/35 truncate">
                    → {votedTarget ?? '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {votesForMe > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
                      {votesForMe} vote{votesForMe === 1 ? '' : 's'}
                    </span>
                  )}
                  {isMulti && delta > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black">
                      +{delta}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Leaderboard (Multi-Round) */}
      {isMulti && (
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider font-extrabold text-amber-300 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              Standings (Round {round.number}/{room.settings.totalRounds})
            </p>
          </div>
          <div className="space-y-1.5">
            {sortedLeaderboard.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                  idx === 0
                    ? 'bg-amber-500/10 border-amber-400/35'
                    : 'bg-white/[0.02] border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-xs font-black text-white/50">
                    #{idx + 1}
                  </span>
                  <PlayerAvatar
                    name={p.name}
                    colorIndex={p.colorIndex}
                    size="xs"
                  />
                  <span className="text-sm font-bold text-white flex items-center gap-1">
                    {p.name}
                    {idx === 0 && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                  </span>
                </div>
                <span className="text-sm font-black text-amber-300">
                  {p.score} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Host Actions */}
      {isHost ? (
        <div className="space-y-2">
          {isLastRound ? (
            <button
              type="button"
              disabled={advancing}
              onClick={onFinishMatch}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 font-black text-base text-white shadow-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trophy className="w-5 h-5" />
              See Final Winner
            </button>
          ) : (
            <button
              type="button"
              disabled={advancing}
              onClick={onNextRound}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 font-black text-base text-white shadow-xl flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              {isMulti ? (
                <>
                  Next Round ({round.number + 1}/{room.settings.totalRounds})
                  <ArrowRight className="w-5 h-5" />
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" />
                  Play Another Round
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToLobby}
            className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white/65 cursor-pointer"
          >
            Back to Lobby
          </button>
        </div>
      ) : (
        <div className="w-full py-3.5 rounded-2xl bg-white/5 border border-white/10 text-center text-xs font-bold text-white/60">
          Waiting for host to continue...
        </div>
      )}
    </div>
  );
}
