import { Eye, MessageCircleWarning, Vote } from 'lucide-react';
import { RoomData } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface RevealDiscussScreenProps {
  room: RoomData;
  myUid: string;
  onStartVoting: () => void;
}

export function RevealDiscussScreen({
  room,
  myUid,
  onStartVoting,
}: RevealDiscussScreenProps) {
  const round = room.round!;
  const isHost = room.hostId === myUid;
  const players = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const answers = round.answers ?? {};

  // Beat 1: Full-screen dramatic flash of the REAL QUESTION!
  if (room.status === 'reveal_question') {
    return (
      <div className="min-h-[calc(100dvh-3rem)] flex flex-col items-center justify-center text-center px-3 space-y-5 animate-dram-flash">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
            <Eye className="w-8 h-8 text-amber-300" />
          </div>
          <div className="absolute inset-0 rounded-full border-2 border-amber-400/50 animate-pulse-ring" />
        </div>

        <p className="text-xs uppercase tracking-[0.25em] font-black text-amber-400">
          The Real Question Was...
        </p>

        <h1 className="text-3xl font-black leading-tight text-white max-w-sm">
          {round.realQuestion}
        </h1>

        <p className="text-xs text-white/50 font-semibold">
          Look around the room... who just panicked? 👀
        </p>
      </div>
    );
  }

  // Beat 2: All answers revealed — defend yourself!
  return (
    <div className="space-y-4 pb-8 animate-pop-in">
      {/* Pinned Real Question */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500/15 via-rose-500/10 to-violet-500/10 border border-amber-400/30 p-4 space-y-1.5">
        <p className="text-[11px] uppercase tracking-widest font-extrabold text-amber-300">
          The Real Question
        </p>
        <h2 className="text-xl font-black leading-snug text-white">
          {round.realQuestion}
        </h2>
      </div>

      {/* Prompt */}
      <div className="flex items-center gap-2 text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-3.5 py-2.5">
        <MessageCircleWarning className="w-4 h-4 shrink-0" />
        <span>
          Interrogate the sus answers! Make everyone defend themselves out loud.
        </span>
      </div>

      {/* Answers Grid */}
      <div className="space-y-2.5">
        {players.map((p, idx) => {
          const ans = answers[p.id];
          const isMe = p.id === myUid;
          return (
            <div
              key={p.id}
              style={{ animationDelay: `${idx * 45}ms` }}
              className={`rounded-2xl p-3.5 border flex items-center gap-3 animate-pop-in ${
                isMe
                  ? 'bg-amber-500/10 border-amber-400/35'
                  : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <PlayerAvatar name={p.name} colorIndex={p.colorIndex} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white/55">
                  {p.name} {isMe ? '(You)' : ''}
                </p>
                {ans ? (
                  <p className="text-lg font-black text-white break-words">
                    &ldquo;{ans}&rdquo;
                  </p>
                ) : (
                  <p className="text-sm italic text-white/35">
                    (Timed out — no answer!)
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action */}
      {isHost ? (
        <button
          type="button"
          onClick={onStartVoting}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-violet-600 font-black text-base text-white shadow-xl shadow-rose-500/25 flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
        >
          <Vote className="w-5 h-5" />
          Start Voting
        </button>
      ) : (
        <div className="w-full py-3.5 rounded-2xl bg-white/5 border border-white/10 text-center text-xs font-bold text-white/60">
          Defend your answer! Host will start voting when ready...
        </div>
      )}
    </div>
  );
}
