import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  HelpCircle,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AVATAR_GRADIENTS, PlayerAvatar } from './PlayerAvatar';
import { isFirebaseConfigured } from '../lib/firebase';

interface HomeScreenProps {
  initialName: string;
  initialColor: number;
  initialRoomCode: string;
  soundEnabled: boolean;
  loading: boolean;
  error: string | null;
  onToggleSound: () => void;
  onOpenHowToPlay: () => void;
  onCreateRoom: (name: string, colorIndex: number) => void;
  onJoinRoom: (code: string, name: string, colorIndex: number) => void;
}

export function HomeScreen({
  initialName,
  initialColor,
  initialRoomCode,
  soundEnabled,
  loading,
  error,
  onToggleSound,
  onOpenHowToPlay,
  onCreateRoom,
  onJoinRoom,
}: HomeScreenProps) {
  const [name, setName] = useState(initialName);
  const [colorIndex, setColorIndex] = useState(initialColor);
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [mode, setMode] = useState<'join' | 'create'>(
    initialRoomCode ? 'join' : 'create'
  );

  const canAct = Boolean(name.trim()) && isFirebaseConfigured && !loading;

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAct || roomCode.trim().length !== 4) return;
    onJoinRoom(roomCode, name, colorIndex);
  };

  return (
    <div className="flex flex-col min-h-[calc(100dvh-2rem)] justify-between py-2 animate-pop-in">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-amber-300">
          <Sparkles className="w-3.5 h-3.5" />
          Live Rooms
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenHowToPlay}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/75 cursor-pointer"
            aria-label="How to play"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleSound}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/75 cursor-pointer"
            aria-label="Toggle sound"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-white/40" />
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="my-auto py-6 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-rose-400 to-violet-400 bg-clip-text text-transparent">
            UNO IMPOSTER
          </h1>
          <p className="text-sm text-white/65 max-w-xs mx-auto">
            Same answers. Sus questions. Keep a straight face and defend yourself.
          </p>
        </div>

        {/* Firebase Missing Warning */}
        {!isFirebaseConfigured && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5 flex gap-3 items-start text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-300">Firebase not connected yet</p>
              <p className="text-amber-200/80">
                Add your Firebase keys to <code className="bg-black/30 px-1 rounded">.env</code> (see{' '}
                <code className="bg-black/30 px-1 rounded">.env.example</code>) to enable live multiplayer rooms.
              </p>
            </div>
          </div>
        )}

        {/* Profile Card */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 space-y-4 shadow-xl">
          <div className="flex items-center gap-3.5">
            <PlayerAvatar name={name || '?'} colorIndex={colorIndex} size="lg" ring />
            <div className="flex-1 min-w-0">
              <label className="block text-[11px] uppercase tracking-wider font-bold text-white/50 mb-1">
                Your Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name..."
                maxLength={18}
                autoComplete="off"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-base font-bold text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Color Swatches */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {AVATAR_GRADIENTS.map((grad, idx) => (
              <button
                key={grad}
                type="button"
                onClick={() => setColorIndex(idx)}
                className={`w-7 h-7 rounded-full bg-gradient-to-br ${grad} transition cursor-pointer ${
                  colorIndex === idx
                    ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#090B12]'
                    : 'opacity-55 hover:opacity-90'
                }`}
                aria-label={`Color ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Mode Tabs + Action */}
        <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/30">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                mode === 'create'
                  ? 'bg-white/12 text-white shadow'
                  : 'text-white/50 hover:text-white/80'
              }`}
            >
              Create Room
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              className={`py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                mode === 'join'
                  ? 'bg-white/12 text-white shadow'
                  : 'text-white/50 hover:text-white/80'
              }`}
            >
              Join Room
            </button>
          </div>

          {mode === 'create' ? (
            <button
              type="button"
              disabled={!canAct}
              onClick={() => onCreateRoom(name, colorIndex)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 font-extrabold text-base text-white shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              {loading ? 'Creating Room...' : 'Create New Room'}
            </button>
          ) : (
            <form onSubmit={handleJoinSubmit} className="space-y-3">
              <input
                type="text"
                value={roomCode}
                onChange={(e) =>
                  setRoomCode(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
                  )
                }
                placeholder="4-LETTER CODE"
                maxLength={4}
                autoComplete="off"
                className="w-full text-center tracking-[0.4em] text-2xl font-black uppercase rounded-2xl bg-black/30 border border-white/15 py-3 text-amber-300 placeholder:text-white/20 placeholder:tracking-[0.2em] placeholder:text-base focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                disabled={!canAct || roomCode.trim().length !== 4}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 font-extrabold text-base text-white shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition cursor-pointer"
              >
                {loading ? 'Joining...' : 'Join Room'}
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          {error && (
            <p className="text-center text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl py-2 px-3">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <p className="text-center text-[11px] text-white/35">
        Best played with 3–10 friends in the same room or on voice call
      </p>
    </div>
  );
}
