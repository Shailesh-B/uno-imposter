import { X } from 'lucide-react';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md bg-[#111522] border border-white/10 rounded-3xl p-5 space-y-4 animate-pop-in">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-white">How to Play</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-3 text-sm text-white/80">
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <span>
              <strong className="text-white">Everyone gets a question at once.</strong>{' '}
              Civilians get the real question. The Impostor secretly gets a{' '}
              <em>different</em> question — and doesn&apos;t even know they&apos;re the Impostor!
            </span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-300 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <span>
              <strong className="text-white">The Real Question drops.</strong>{' '}
              Once everyone locks in, the real question and all answers appear on every phone. Now the Impostor has to keep a straight face and defend their wild answer!
            </span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-violet-500/20 text-violet-300 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <span>
              <strong className="text-white">Interrogate, Vote &amp; Laugh.</strong>{' '}
              Vote out whoever seems sus. Then see the Impostor&apos;s actual secret question!
            </span>
          </li>
        </ol>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-xs text-white/65 space-y-1">
          <p className="font-bold text-white/90">Multi-Round Balanced Scoring</p>
          <p>• <span className="text-emerald-400 font-semibold">+2 pts</span> — Civilian who votes for the Impostor</p>
          <p>• <span className="text-rose-400 font-semibold">+3 pts</span> — Impostor who survives the vote</p>
          <p>• <span className="text-amber-300 font-semibold">+1 pt</span> — Impostor who ties for most-voted</p>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-bold text-sm text-white cursor-pointer"
        >
          Got it!
        </button>
      </div>
    </div>
  );
}
