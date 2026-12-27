import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Lock, Send, Sparkles } from 'lucide-react';
import { PrivatePrompt, RoomData } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface AnsweringScreenProps {
  room: RoomData;
  myUid: string;
  myPrompt: PrivatePrompt | null;
  onSubmitAnswer: (answer: string) => void;
  onForceReveal: () => void;
}

export function AnsweringScreen({
  room,
  myUid,
  myPrompt,
  onSubmitAnswer,
  onForceReveal,
}: AnsweringScreenProps) {
  const [text, setText] = useState('');
  const [now, setNow] = useState(Date.now());
  const round = room.round!;
  const isHost = room.hostId === myUid;
  const players = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const answers = round.answers ?? {};
  const myAnswer = answers[myUid];
  const answeredCount = Object.keys(answers).length;

  useEffect(() => {
    setText('');
  }, [round.number]);

  useEffect(() => {
    if (!round.answerDeadline) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [round.answerDeadline]);

  const remainingSec = round.answerDeadline
    ? Math.max(0, Math.ceil((round.answerDeadline - now) / 1000))
    : null;

  const isPlayerPicker = (myPrompt?.answerType ?? round.answerType) === 'player';
  const isNumberInput =
    (myPrompt?.answerType ?? round.answerType) === 'number' ||
    (myPrompt?.answerType ?? round.answerType) === 'scale';

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || myAnswer) return;
    onSubmitAnswer(text);
  };

  return (
    <div className="space-y-5 py-2 animate-pop-in">
      {/* Top Status Strip */}
      <div className="flex items-center justify-between">
        <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-extrabold text-amber-300">
          {room.settings.mode === 'multi'
            ? `Round ${round.number} / ${room.settings.totalRounds}`
            : `Round ${round.number}`}
        </span>

        {remainingSec !== null && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${
              remainingSec <= 10
                ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
                : 'bg-white/5 border-white/10 text-white/80'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {remainingSec}s
          </span>
        )}
      </div>

      {/* Private Question Card — ZERO role indication! */}
      <div className="rounded-3xl bg-gradient-to-br from-white/[0.08] to-white/[0.03] border border-white/15 p-6 space-y-3 shadow-2xl">
        <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-extrabold text-amber-300">
          <Sparkles className="w-3.5 h-3.5" />
          Your Question
        </div>

        {myPrompt ? (
          <>
            <h2 className="text-2xl font-black leading-snug text-white">
              {myPrompt.question}
            </h2>
            <p className="text-xs font-semibold text-white/50">
              Format: {myPrompt.hint}
            </p>
          </>
        ) : (
          <p className="text-base text-white/50 animate-pulse py-4">
            Loading your question...
          </p>
        )}
      </div>

      {/* Answer Input or Locked State */}
      {myAnswer ? (
        <div className="rounded-3xl bg-emerald-500/10 border border-emerald-400/30 p-5 text-center space-y-2 animate-pop-in">
          <div className="inline-flex items-center gap-1.5 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            Answer Locked In
          </div>
          <p className="text-2xl font-black text-white">&ldquo;{myAnswer}&rdquo;</p>
          <p className="text-xs text-white/55">
            Waiting for everyone else ({answeredCount}/{players.length})...
          </p>
        </div>
      ) : isPlayerPicker ? (
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-white/55 uppercase tracking-wider">
            Tap a player to lock in your answer
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSubmitAnswer(p.name)}
                className="rounded-2xl bg-white/[0.05] hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/60 p-3 flex items-center gap-2.5 transition active:scale-[0.97] cursor-pointer"
              >
                <PlayerAvatar name={p.name} colorIndex={p.colorIndex} size="sm" />
                <span className="text-sm font-extrabold text-white truncate">
                  {p.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className="space-y-3">
          <input
            type={isNumberInput ? 'number' : 'text'}
            inputMode={isNumberInput ? 'numeric' : 'text'}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 36))}
            placeholder={
              isNumberInput
                ? 'Type a number...'
                : 'Type 1–3 words (keep it short!)...'
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            className="w-full rounded-2xl bg-white/[0.06] border border-white/15 px-4 py-4 text-lg font-extrabold text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 font-black text-base text-white shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Lock In Answer
          </button>
        </form>
      )}

      {/* Live Submission Status */}
      <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-white/60">
          <span>Players Locked In</span>
          <span className="text-amber-300">
            {answeredCount} / {players.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {players.map((p) => {
            const done = Boolean(answers[p.id]);
            return (
              <div
                key={p.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                  done
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-white/45'
                }`}
              >
                {done && <CheckCircle2 className="w-3 h-3" />}
                {p.name}
              </div>
            );
          })}
        </div>
      </div>

      {/* Host Override (if someone is AFK or timer hits 0) */}
      {isHost && (remainingSec === 0 || answeredCount >= players.length - 1) && answeredCount > 0 && (
        <button
          type="button"
          onClick={onForceReveal}
          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white/80 cursor-pointer"
        >
          Reveal Answers Now ({answeredCount}/{players.length} answered)
        </button>
      )}
    </div>
  );
}
