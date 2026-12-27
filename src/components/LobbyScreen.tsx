import { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  Plus,
  Sparkles,
  UserMinus,
  Users,
} from 'lucide-react';
import { PackId, RoomData, RoomSettings } from '../types';
import { PACKS } from '../data/questions';
import { maxImpostorsFor } from '../utils/scoring';
import { PlayerAvatar } from './PlayerAvatar';

interface LobbyScreenProps {
  room: RoomData;
  myUid: string;
  starting: boolean;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onOpenCustomQuestions: () => void;
  onKickPlayer: (uid: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

const ROUND_OPTIONS = [3, 5, 7, 10];
const TIMER_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 30, label: '30s' },
  { value: 45, label: '45s' },
  { value: 60, label: '60s' },
];

export function LobbyScreen({
  room,
  myUid,
  starting,
  onUpdateSettings,
  onOpenCustomQuestions,
  onKickPlayer,
  onStartGame,
  onLeaveRoom,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const isHost = room.hostId === myUid;
  const players = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const settings = room.settings;
  const maxImp = maxImpostorsFor(players.length);
  const customCount = room.customQuestions?.length ?? 0;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied('code');
      setTimeout(() => setCopied(null), 1600);
    } catch {
      // ignore
    }
  };

  const copyInviteLink = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopied('link');
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // ignore
    }
  };

  const togglePack = (id: PackId) => {
    if (!isHost) return;
    if (id === 'custom' && customCount === 0) {
      onOpenCustomQuestions();
      return;
    }
    if (id === 'random') {
      onUpdateSettings({ selectedPacks: ['random'] });
      return;
    }
    const withoutRandom = (settings.selectedPacks ?? []).filter(
      (p) => p !== 'random'
    );
    const exists = withoutRandom.includes(id);
    const next = exists
      ? withoutRandom.filter((p) => p !== id)
      : [...withoutRandom, id];
    onUpdateSettings({
      selectedPacks: next.length > 0 ? next : ['random'],
    });
  };

  return (
    <div className="space-y-4 pb-8 animate-pop-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-widest font-bold text-amber-400">
            Room Lobby
          </p>
          <h1 className="text-xl font-black text-white">UNO IMPOSTER</h1>
        </div>
        <button
          onClick={onLeaveRoom}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/15 border border-white/10 text-xs font-bold text-white/70 hover:text-rose-300 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Leave
        </button>
      </div>

      {/* Room Code Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500/15 via-rose-500/10 to-violet-500/15 border border-amber-400/25 p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-bold text-white/55">
            Room Code
          </p>
          <button
            onClick={copyCode}
            className="text-3xl font-black tracking-[0.22em] text-amber-300 hover:text-amber-200 flex items-center gap-2 cursor-pointer"
          >
            {room.code}
            {copied === 'code' ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4 text-white/40" />
            )}
          </button>
        </div>

        <button
          onClick={copyInviteLink}
          className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          {copied === 'link' ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Copied!
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5 text-amber-300" />
              Copy Link
            </>
          )}
        </button>
      </div>

      {/* Players List */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Users className="w-4 h-4 text-amber-400" />
            Players ({players.length}/12)
          </div>
          {players.length < 3 && (
            <span className="text-[11px] font-semibold text-amber-300/90">
              Need {3 - players.length} more to start
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => {
            const pIsHost = p.id === room.hostId;
            const pIsMe = p.id === myUid;
            return (
              <div
                key={p.id}
                className={`rounded-2xl px-3 py-2.5 flex items-center gap-2.5 border ${
                  pIsMe
                    ? 'bg-amber-500/10 border-amber-400/30'
                    : 'bg-white/[0.03] border-white/10'
                }`}
              >
                <PlayerAvatar name={p.name} colorIndex={p.colorIndex} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white truncate flex items-center gap-1">
                    {p.name}
                    {pIsHost && (
                      <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                  </p>
                  <p className="text-[10px] text-white/45 font-semibold">
                    {pIsMe ? 'You' : pIsHost ? 'Host' : 'Ready'}
                  </p>
                </div>
                {isHost && !pIsMe && (
                  <button
                    onClick={() => onKickPlayer(p.id)}
                    className="p-1 rounded-lg text-white/30 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    aria-label={`Remove ${p.name}`}
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Game Settings */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-white">Game Settings</h2>
          {!isHost && (
            <span className="text-[11px] text-white/45 font-semibold">
              Host controls settings
            </span>
          )}
        </div>

        {/* Mode: Single vs Multi */}
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider font-bold text-white/50">
            Match Mode
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!isHost}
              onClick={() => onUpdateSettings({ mode: 'single' })}
              className={`p-3 rounded-2xl border text-left transition ${
                settings.mode === 'single'
                  ? 'bg-amber-500/15 border-amber-400 text-white'
                  : 'bg-white/[0.03] border-white/10 text-white/60'
              } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <p className="text-sm font-extrabold">Single Round</p>
              <p className="text-[11px] text-white/55">Quick chaos, no score</p>
            </button>
            <button
              type="button"
              disabled={!isHost}
              onClick={() => onUpdateSettings({ mode: 'multi' })}
              className={`p-3 rounded-2xl border text-left transition ${
                settings.mode === 'multi'
                  ? 'bg-amber-500/15 border-amber-400 text-white'
                  : 'bg-white/[0.03] border-white/10 text-white/60'
              } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <p className="text-sm font-extrabold">Multi-Round</p>
              <p className="text-[11px] text-white/55">Balanced points &amp; podium</p>
            </button>
          </div>
        </div>

        {/* Number of Rounds (Multi-round only) */}
        {settings.mode === 'multi' && (
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider font-bold text-white/50">
              Rounds
            </p>
            <div className="grid grid-cols-4 gap-2">
              {ROUND_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ totalRounds: r })}
                  className={`py-2 rounded-xl text-sm font-extrabold border transition ${
                    settings.totalRounds === r
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                      : 'bg-white/[0.03] border-white/10 text-white/60'
                  } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Impostors & Timer */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider font-bold text-white/50">
              Impostors
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[1, 2].map((n) => {
                const disabled = !isHost || n > maxImp;
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUpdateSettings({ impostorCount: n })}
                    className={`py-2 rounded-xl text-sm font-extrabold border transition ${
                      Math.min(settings.impostorCount, maxImp) === n
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-white/[0.03] border-white/10 text-white/60'
                    } ${disabled ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider font-bold text-white/50 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Answer Timer
            </p>
            <div className="grid grid-cols-4 gap-1">
              {TIMER_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ answerTimerSec: t.value })}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                    settings.answerTimerSec === t.value
                      ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                      : 'bg-white/[0.03] border-white/10 text-white/60'
                  } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Question Packs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] uppercase tracking-wider font-bold text-white/50">
              Question Packs
            </p>
            {isHost && (
              <button
                type="button"
                onClick={onOpenCustomQuestions}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Custom ({customCount})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {PACKS.map((pack) => {
              const active = (settings.selectedPacks ?? ['random']).includes(
                pack.id
              );
              const isCustomEmpty = pack.id === 'custom' && customCount === 0;
              return (
                <button
                  key={pack.id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => togglePack(pack.id)}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    active
                      ? 'bg-gradient-to-br from-amber-500/15 to-rose-500/15 border-amber-400/70 text-white'
                      : 'bg-white/[0.03] border-white/10 text-white/60'
                  } ${isCustomEmpty ? 'opacity-50' : ''} ${
                    isHost ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{pack.emoji}</span>
                    <span className="text-xs font-extrabold truncate">
                      {pack.name}
                    </span>
                  </div>
                  <p className="text-[10px] text-white/45 truncate mt-0.5">
                    {pack.id === 'custom'
                      ? `${customCount} custom pair${customCount === 1 ? '' : 's'}`
                      : pack.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Start CTA */}
      {isHost ? (
        <button
          type="button"
          disabled={players.length < 3 || starting}
          onClick={onStartGame}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 font-black text-base text-white shadow-xl shadow-rose-500/25 flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          {starting
            ? 'Dealing Questions...'
            : players.length < 3
            ? `Waiting for Players (${players.length}/3)`
            : 'Start Game'}
        </button>
      ) : (
        <div className="w-full py-3.5 rounded-2xl bg-white/5 border border-white/10 text-center text-sm font-bold text-white/65 flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          Waiting for host to start the game...
        </div>
      )}
    </div>
  );
}
