import { Crown, Home, RotateCcw, Search, Sparkles, Trophy } from 'lucide-react';
import { RoomData } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface MatchOverScreenProps {
  room: RoomData;
  myUid: string;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export function MatchOverScreen({
  room,
  myUid,
  onPlayAgain,
  onBackToLobby,
}: MatchOverScreenProps) {
  const isHost = room.hostId === myUid;
  const players = Object.values(room.players ?? {}).sort(
    (a, b) => b.score - a.score
  );
  const topScore = players[0]?.score ?? 0;
  const winners = players.filter((p) => p.score === topScore);

  const bestDetective = [...players].sort(
    (a, b) => (b.correctVotes ?? 0) - (a.correctVotes ?? 0)
  )[0];
  const bestLiar = [...players].sort(
    (a, b) => (b.impostorSurvivals ?? 0) - (a.impostorSurvivals ?? 0)
  )[0];

  return (
    <div className="space-y-5 pb-8 animate-pop-in">
      {/* Winner Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500/25 via-rose-500/15 to-violet-500/20 border border-amber-400/40 p-6 text-center space-y-3 shadow-2xl">
        <Trophy className="w-12 h-12 text-amber-300 mx-auto" />
        <p className="text-xs uppercase tracking-[0.25em] font-black text-amber-300">
          Match Champion{winners.length > 1 ? 's' : ''}
        </p>

        <div className="flex items-center justify-center gap-3 flex-wrap">
          {winners.map((w) => (
            <div key={w.id} className="flex flex-col items-center gap-1.5">
              <PlayerAvatar
                name={w.name}
                colorIndex={w.colorIndex}
                size="lg"
                ring
              />
              <span className="text-xl font-black text-white flex items-center gap-1">
                <Crown className="w-4 h-4 text-amber-400" />
                {w.name}
              </span>
            </div>
          ))}
        </div>

        <p className="text-sm font-extrabold text-amber-200">
          {topScore} points across {room.settings.totalRounds} rounds
        </p>
      </div>

      {/* Fun Match Awards */}
      <div className="grid grid-cols-2 gap-2.5">
        {bestDetective && (bestDetective.correctVotes ?? 0) > 0 && (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-3.5 space-y-1">
            <p className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-300 flex items-center gap-1">
              <Search className="w-3 h-3" /> Sharpest Detective
            </p>
            <p className="text-sm font-black text-white truncate">
              {bestDetective.name}
            </p>
            <p className="text-[11px] text-white/55">
              {bestDetective.correctVotes} impostor catch
              {bestDetective.correctVotes === 1 ? '' : 'es'}
            </p>
          </div>
        )}

        {bestLiar && (bestLiar.impostorSurvivals ?? 0) > 0 && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-400/25 p-3.5 space-y-1">
            <p className="text-[10px] uppercase tracking-wider font-extrabold text-rose-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Smoothest Liar
            </p>
            <p className="text-sm font-black text-white truncate">
              {bestLiar.name}
            </p>
            <p className="text-[11px] text-white/55">
              Survived {bestLiar.impostorSurvivals}x as Impostor
            </p>
          </div>
        )}
      </div>

      {/* Full Final Standings */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-2">
        <p className="text-xs uppercase tracking-wider font-extrabold text-white/55">
          Final Standings
        </p>
        {players.map((p, idx) => (
          <div
            key={p.id}
            className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/5"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-5 text-xs font-black text-white/50">
                #{idx + 1}
              </span>
              <PlayerAvatar name={p.name} colorIndex={p.colorIndex} size="sm" />
              <div>
                <p className="text-sm font-bold text-white">{p.name}</p>
                <p className="text-[10px] text-white/45">
                  Impostor {p.impostorTurns ?? 0}x
                </p>
              </div>
            </div>
            <span className="text-base font-black text-amber-300">
              {p.score} pts
            </span>
          </div>
        ))}
      </div>

      {/* Host Actions */}
      {isHost ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 font-black text-base text-white shadow-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Play New Match
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-bold text-white/75 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Back to Lobby Settings
          </button>
        </div>
      ) : (
        <div className="w-full py-3.5 rounded-2xl bg-white/5 border border-white/10 text-center text-xs font-bold text-white/60">
          Waiting for host to start a new match...
        </div>
      )}
    </div>
  );
}
