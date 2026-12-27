import { useEffect, useRef, useState } from 'react';
import {
  PrivatePrompt,
  QuestionPair,
  RoomData,
  RoomSettings,
} from './types';
import { ALL_QUESTIONS } from './data/questions';
import {
  createRoom,
  finishMatch,
  joinRoom,
  kickPlayer,
  leaveRoom,
  resolveVoting,
  returnToLobby,
  saveCustomQuestions,
  startDiscussion,
  startRound,
  startVoting,
  submitAnswer,
  submitVote,
  subscribePrivatePrompt,
  subscribeRoom,
  triggerRevealQuestion,
  updateRoomSettings,
} from './lib/roomService';
import { ensureAnonymousAuth, isFirebaseConfigured } from './lib/firebase';
import { sfx } from './utils/sound';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { AnsweringScreen } from './components/AnsweringScreen';
import { RevealDiscussScreen } from './components/RevealDiscussScreen';
import { VotingScreen } from './components/VotingScreen';
import { RoundResultScreen } from './components/RoundResultScreen';
import { MatchOverScreen } from './components/MatchOverScreen';
import { CustomQuestionsModal } from './components/CustomQuestionsModal';
import { HowToPlayModal } from './components/HowToPlayModal';

const PREFS_KEY = 'uno_imposter_prefs_v1';
const ACTIVE_ROOM_KEY = 'uno_imposter_active_room';

interface SavedPrefs {
  name: string;
  colorIndex: number;
  soundEnabled: boolean;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { name: '', colorIndex: 0, soundEnabled: true };
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    return {
      name: parsed.name ?? '',
      colorIndex: typeof parsed.colorIndex === 'number' ? parsed.colorIndex : 0,
      soundEnabled: parsed.soundEnabled ?? true,
    };
  } catch {
    return { name: '', colorIndex: 0, soundEnabled: true };
  }
}

function getInitialUrlRoomCode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
  } catch {
    return '';
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<SavedPrefs>(loadPrefs);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [myUid, setMyUid] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomData | null>(null);
  const [myPrompt, setMyPrompt] = useState<PrivatePrompt | null>(null);
  const [loading, setLoading] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const initialUrlCode = useRef(getInitialUrlRoomCode());
  const prevStatusRef = useRef<string | null>(null);
  const revealTriggeredRoundRef = useRef<number>(0);
  const tallyTriggeredRoundRef = useRef<number>(0);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Attempt seamless rejoin if page was refreshed mid-room
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const savedCode = sessionStorage.getItem(ACTIVE_ROOM_KEY);
    if (!savedCode) return;

    ensureAnonymousAuth()
      .then((uid) => {
        setMyUid(uid);
        setRoomCode(savedCode);
      })
      .catch(() => {
        sessionStorage.removeItem(ACTIVE_ROOM_KEY);
      });
  }, []);

  // Subscribe to active room & private prompt
  useEffect(() => {
    if (!roomCode || !myUid || !isFirebaseConfigured) return;

    const unsubRoom = subscribeRoom(roomCode, (data) => {
      if (!data) {
        sessionStorage.removeItem(ACTIVE_ROOM_KEY);
        setRoomCode(null);
        setRoom(null);
        setError('Room closed by host.');
        return;
      }
      if (!data.players?.[myUid]) {
        sessionStorage.removeItem(ACTIVE_ROOM_KEY);
        setRoomCode(null);
        setRoom(null);
        setError('You were removed from the room.');
        return;
      }
      setRoom(data);
    });

    const unsubPrivate = subscribePrivatePrompt(roomCode, myUid, (prompt) => {
      setMyPrompt(prompt);
    });

    return () => {
      unsubRoom();
      unsubPrivate();
    };
  }, [roomCode, myUid]);

  // Play SFX on status transitions
  useEffect(() => {
    if (!room) {
      prevStatusRef.current = null;
      return;
    }
    if (prevStatusRef.current === room.status) return;
    prevStatusRef.current = room.status;

    if (room.status === 'answering') {
      sfx.roundStart(prefs.soundEnabled);
    } else if (room.status === 'reveal_question') {
      sfx.dramaticReveal(prefs.soundEnabled);
    } else if (room.status === 'discuss') {
      sfx.answersPop(prefs.soundEnabled);
    } else if (room.status === 'round_result' && room.round?.result) {
      sfx.victory(prefs.soundEnabled, room.round.result.outcome === 'civilians');
    }
  }, [room, prefs.soundEnabled]);

  // Host automation: auto-reveal when everyone answers OR answer timer expires
  useEffect(() => {
    if (!room || !myUid || room.hostId !== myUid) return;
    if (room.status !== 'answering' || !room.round) return;

    const roundNum = room.round.number;
    const playerIds = Object.keys(room.players ?? {});
    const answerIds = Object.keys(room.round.answers ?? {});

    const allAnswered =
      playerIds.length > 0 && playerIds.every((id) => answerIds.includes(id));

    if (allAnswered && revealTriggeredRoundRef.current !== roundNum) {
      revealTriggeredRoundRef.current = roundNum;
      triggerRevealQuestion(room.code).catch(() => {
        revealTriggeredRoundRef.current = 0;
      });
      return;
    }

    if (room.round.answerDeadline) {
      const msLeft = room.round.answerDeadline - Date.now() + 900;
      const timer = setTimeout(() => {
        if (revealTriggeredRoundRef.current !== roundNum) {
          revealTriggeredRoundRef.current = roundNum;
          triggerRevealQuestion(room.code).catch(() => {
            revealTriggeredRoundRef.current = 0;
          });
        }
      }, Math.max(0, msLeft));
      return () => clearTimeout(timer);
    }
  }, [room, myUid]);

  // Host automation: Beat 1 (reveal_question) -> Beat 2 (discuss) after 2.8 seconds
  useEffect(() => {
    if (!room || !myUid || room.hostId !== myUid) return;
    if (room.status !== 'reveal_question') return;

    const timer = setTimeout(() => {
      startDiscussion(room.code).catch(() => {});
    }, 2800);
    return () => clearTimeout(timer);
  }, [room?.status, room?.code, room?.hostId, myUid]);

  // Host automation: auto-resolve voting once everyone votes
  useEffect(() => {
    if (!room || !myUid || room.hostId !== myUid) return;
    if (room.status !== 'voting' || !room.round) return;

    const roundNum = room.round.number;
    const playerIds = Object.keys(room.players ?? {});
    const voteIds = Object.keys(room.round.votes ?? {});
    const allVoted =
      playerIds.length > 0 && playerIds.every((id) => voteIds.includes(id));

    if (allVoted && tallyTriggeredRoundRef.current !== roundNum) {
      tallyTriggeredRoundRef.current = roundNum;
      resolveVoting(room).catch(() => {
        tallyTriggeredRoundRef.current = 0;
      });
    }
  }, [room, myUid]);

  const syncUrlRoom = (code: string | null) => {
    try {
      const url = new URL(window.location.href);
      if (code) {
        url.searchParams.set('room', code);
      } else {
        url.searchParams.delete('room');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  const handleCreateRoom = async (name: string, colorIndex: number) => {
    setError(null);
    setLoading(true);
    setPrefs((p) => ({ ...p, name: name.trim(), colorIndex }));
    try {
      const { code, uid } = await createRoom(name, colorIndex);
      sessionStorage.setItem(ACTIVE_ROOM_KEY, code);
      syncUrlRoom(code);
      setMyUid(uid);
      setRoomCode(code);
      sfx.tap(prefs.soundEnabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (
    code: string,
    name: string,
    colorIndex: number
  ) => {
    setError(null);
    setLoading(true);
    setPrefs((p) => ({ ...p, name: name.trim(), colorIndex }));
    try {
      const result = await joinRoom(code, name, colorIndex);
      sessionStorage.setItem(ACTIVE_ROOM_KEY, result.code);
      syncUrlRoom(result.code);
      setMyUid(result.uid);
      setRoomCode(result.code);
      sfx.tap(prefs.soundEnabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!roomCode || !myUid) return;
    const code = roomCode;
    const currentRoom = room;
    sessionStorage.removeItem(ACTIVE_ROOM_KEY);
    syncUrlRoom(null);
    setRoomCode(null);
    setRoom(null);
    setMyPrompt(null);
    try {
      await leaveRoom(code, myUid, currentRoom);
    } catch {
      // ignore
    }
  };

  const handleUpdateSettings = (patch: Partial<RoomSettings>) => {
    if (!room) return;
    updateRoomSettings(room.code, patch).catch(() => {});
  };

  const handleAddCustomQuestion = (pair: QuestionPair) => {
    if (!room) return;
    const next = [pair, ...(room.customQuestions ?? [])];
    saveCustomQuestions(room.code, next).catch(() => {});
    const currentPacks = room.settings.selectedPacks ?? ['random'];
    if (!currentPacks.includes('custom') && !currentPacks.includes('random')) {
      updateRoomSettings(room.code, {
        selectedPacks: [...currentPacks, 'custom'],
      }).catch(() => {});
    }
  };

  const handleDeleteCustomQuestion = (id: string) => {
    if (!room) return;
    const next = (room.customQuestions ?? []).filter((q) => q.id !== id);
    saveCustomQuestions(room.code, next).catch(() => {});
  };

  const handleStartMatch = async (resetMatch = true) => {
    if (!room) return;
    setAdvancing(true);
    revealTriggeredRoundRef.current = 0;
    tallyTriggeredRoundRef.current = 0;
    try {
      await startRound(room, ALL_QUESTIONS, { resetMatch });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start round.');
    } finally {
      setAdvancing(false);
    }
  };

  const handleSubmitAnswer = (answer: string) => {
    if (!room || !myUid) return;
    sfx.lockIn(prefs.soundEnabled);
    submitAnswer(room.code, myUid, answer).catch(() => {});
  };

  const handleCastVote = (targetUid: string) => {
    if (!room || !myUid) return;
    sfx.tap(prefs.soundEnabled);
    submitVote(room.code, myUid, targetUid).catch(() => {});
  };

  return (
    <div className="min-h-dvh bg-uno-stage text-[#FAF8F5] flex flex-col">
      {error && room && (
        <div className="w-full max-w-md mx-auto px-4 pt-3">
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 text-xs font-bold text-rose-200 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-rose-300 hover:text-white font-black cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      <main className="w-full max-w-md mx-auto flex-1 px-4 py-4">
        {!room || !myUid ? (
          <HomeScreen
            initialName={prefs.name}
            initialColor={prefs.colorIndex}
            initialRoomCode={initialUrlCode.current}
            soundEnabled={prefs.soundEnabled}
            loading={loading}
            error={error}
            onToggleSound={() =>
              setPrefs((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
            }
            onOpenHowToPlay={() => setShowHowToPlay(true)}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
          />
        ) : room.status === 'lobby' ? (
          <LobbyScreen
            room={room}
            myUid={myUid}
            starting={advancing}
            onUpdateSettings={handleUpdateSettings}
            onOpenCustomQuestions={() => setShowCustomModal(true)}
            onKickPlayer={(uid) => kickPlayer(room.code, uid).catch(() => {})}
            onStartGame={() => handleStartMatch(true)}
            onLeaveRoom={handleLeaveRoom}
          />
        ) : room.status === 'answering' && room.round ? (
          <AnsweringScreen
            room={room}
            myUid={myUid}
            myPrompt={
              myPrompt && myPrompt.roundNumber === room.round.number
                ? myPrompt
                : null
            }
            onSubmitAnswer={handleSubmitAnswer}
            onForceReveal={() => {
              revealTriggeredRoundRef.current = room.round!.number;
              triggerRevealQuestion(room.code).catch(() => {});
            }}
          />
        ) : (room.status === 'reveal_question' || room.status === 'discuss') &&
          room.round ? (
          <RevealDiscussScreen
            room={room}
            myUid={myUid}
            onStartVoting={() => startVoting(room.code).catch(() => {})}
          />
        ) : room.status === 'voting' && room.round ? (
          <VotingScreen
            room={room}
            myUid={myUid}
            onCastVote={handleCastVote}
            onForceTally={() => {
              tallyTriggeredRoundRef.current = room.round!.number;
              resolveVoting(room).catch(() => {});
            }}
          />
        ) : room.status === 'round_result' && room.round?.result ? (
          <RoundResultScreen
            room={room}
            myUid={myUid}
            advancing={advancing}
            onNextRound={() => handleStartMatch(room.settings.mode === 'single')}
            onFinishMatch={() => finishMatch(room.code).catch(() => {})}
            onReturnToLobby={() => returnToLobby(room).catch(() => {})}
          />
        ) : room.status === 'match_over' ? (
          <MatchOverScreen
            room={room}
            myUid={myUid}
            onPlayAgain={() => handleStartMatch(true)}
            onBackToLobby={() => returnToLobby(room).catch(() => {})}
          />
        ) : null}
      </main>

      <CustomQuestionsModal
        open={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        questions={room?.customQuestions ?? []}
        onAdd={handleAddCustomQuestion}
        onDelete={handleDeleteCustomQuestion}
      />

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />
    </div>
  );
}
