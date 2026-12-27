import { CheckCircle2, ShieldAlert, Vote } from 'lucide-react';
import { RoomData } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface VotingScreenProps {
  room: RoomData;
  myUid: string;
  onCastVote: (targetUid: string) => void;
  onForceTally: () => void;
}

export function VotingScreen({
  room,
  myUid,
  onCastVote,
  onForceTally,
}: VotingScreenProps) {
  const round = room.round!;
  const isHost = room.hostId === myUid;
  const players = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const answers = round.answers ?? {};
  const votes = round.votes ?? {};
  const myVote = votes[myUid];
  const votedCount = Object.keys(votes).length;

  return (
    <div className="space-y-4 pb-8 animate-pop-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-black text-rose-400">
          <Vote className="w-4 h-4" />
          Secret Vote
        </div>
        <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-extrabold text-amber-300">
          Voted: {votedCount} / {players.length}
        </span>
      </div>

      {/* Real Question Reminder */}
      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
        <p className="text-[10px] uppercase tracking-wider font-bold text-white/45">
          Real Question
        </p>
        <p className="text-sm font-extrabold text-white mt-0.5">
          {round.realQuestion}
        </p>
      </div>

      {myVote ? (
        <div className="rounded-3xl bg-emerald-500/10 border border-emerald-400/30 p-5 text-center space-y-2 animate-pop-in">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-base font-black text-white">Vote Locked In!</p>
          <p className="text-xs text-white/60">
            Waiting for everyone else to vote ({votedCount}/{players.length})...
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white/60">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            Tap the player you think got the fake question:
          </div>

          <div className="space-y-2">
            {players
              .filter((p) => p.id !== myUid)
              .map((p) => {
                const ans = answers[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onCastVote(p.id)}
                    className="w-full text-left rounded-2xl bg-white/[0.05] hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/60 p-3.5 flex items-center gap-3 transition active:scale-[0.98] cursor-pointer"
                  >
                    <PlayerAvatar
                      name={p.name}
                      colorIndex={p.colorIndex}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-white">
                        {p.name}
                      </p>
                      <p className="text-xs text-white/55 truncate">
                        {ans ? `“${ans}”` : '(No answer)'}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-extrabold shrink-0">
                      Vote
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Host Override */}
      {isHost && votedCount > 0 && votedCount < players.length && (
        <button
          type="button"
          onClick={onForceTally}
          className="w-full py-2.5 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-xs font-bold text-white/70 cursor-pointer"
        >
          End Voting Early ({votedCount}/{players.length} voted)
        </button>
      )}
    </div>
  );
}
