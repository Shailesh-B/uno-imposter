import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { AnswerType, QuestionPair } from '../types';

interface CustomQuestionsModalProps {
  open: boolean;
  onClose: () => void;
  questions: QuestionPair[];
  onAdd: (pair: QuestionPair) => void;
  onDelete: (id: string) => void;
}

const ANSWER_TYPES: { id: AnswerType; label: string; defaultHint: string }[] = [
  { id: 'text', label: 'Short Text', defaultHint: '1–3 words' },
  { id: 'food', label: 'Food', defaultHint: 'Name a food (1–3 words)' },
  { id: 'place', label: 'Place', defaultHint: 'Name a place (1–3 words)' },
  { id: 'number', label: 'Number', defaultHint: 'Enter a number' },
  { id: 'scale', label: '1–10 Scale', defaultHint: 'Number from 1 to 10' },
  { id: 'player', label: 'Who in Room', defaultHint: 'Tap a player in this room' },
];

export function CustomQuestionsModal({
  open,
  onClose,
  questions,
  onAdd,
  onDelete,
}: CustomQuestionsModalProps) {
  const [realQ, setRealQ] = useState('');
  const [impQ, setImpQ] = useState('');
  const [answerType, setAnswerType] = useState<AnswerType>('text');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!realQ.trim() || !impQ.trim()) return;
    const meta = ANSWER_TYPES.find((t) => t.id === answerType) ?? ANSWER_TYPES[0];
    onAdd({
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pack: 'custom',
      answerType,
      hint: meta.defaultHint,
      realQuestion: realQ.trim(),
      impostorQuestion: impQ.trim(),
    });
    setRealQ('');
    setImpQ('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md bg-[#111522] border border-white/10 rounded-3xl p-5 max-h-[88dvh] flex flex-col animate-pop-in">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Custom Question Pairs
            </h2>
            <p className="text-xs text-white/55">
              Make sure both questions expect the same type of answer!
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 mb-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider font-bold text-emerald-400 mb-1">
              Real Question (Civilians)
            </label>
            <input
              type="text"
              value={realQ}
              onChange={(e) => setRealQ(e.target.value)}
              placeholder="e.g. What's your favorite food?"
              maxLength={110}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider font-bold text-rose-400 mb-1">
              Impostor Question (Secret Trap)
            </label>
            <input
              type="text"
              value={impQ}
              onChange={(e) => setImpQ(e.target.value)}
              placeholder="e.g. What food reminds you of Trump?"
              maxLength={110}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-rose-400"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider font-bold text-white/50 mb-1.5">
              Answer Format
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ANSWER_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAnswerType(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                    answerType === t.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!realQ.trim() || !impQ.trim()}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 font-bold text-sm text-white flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Question Pair
          </button>
        </form>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {questions.length === 0 ? (
            <p className="text-center text-xs text-white/40 py-6">
              No custom pairs yet. Add inside jokes for your group!
            </p>
          ) : (
            questions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-emerald-300 font-medium">
                    <span className="text-white/40">Real:</span> {q.realQuestion}
                  </p>
                  <p className="text-xs text-rose-300 font-medium">
                    <span className="text-white/40">Imp:</span> {q.impostorQuestion}
                  </p>
                </div>
                <button
                  onClick={() => onDelete(q.id)}
                  className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
