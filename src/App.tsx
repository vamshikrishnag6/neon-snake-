import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useInterval } from './hooks/useInterval';
import { Play, Pause, SkipForward, SkipBack, Music, Trophy, RefreshCw, Volume2, VolumeX } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [[10, 15]];
// Map coordinates visually as [x, y] with top-left as [0,0]
const INITIAL_DIRECTION = [0, -1]; // Moving Up initially
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2; // Milliseconds to decrease on eating

const TRACKS = [
  { id: 1, title: 'Neon Drift (AI Generated Mix 1)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', color: 'text-cyan-400' },
  { id: 2, title: 'Cyber Grid (AI Generated Mix 2)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', color: 'text-fuchsia-400' },
  { id: 3, title: 'Synth Runner (AI Generated Mix 3)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3', color: 'text-green-400' },
];

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<number[][]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<number[]>(INITIAL_DIRECTION);
  const [food, setFood] = useState<number[]>([10, 5]);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number | null>(null);

  // Use a ref to prevent reversing direction entirely in one tick
  const directionRef = useRef(direction);

  // --- Music Player State ---
  const [currentTrackIdx, setCurrentTrackIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Game Initialization & Controls ---
  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    setSpeed(INITIAL_SPEED);
    setFood(generateFood(INITIAL_SNAKE));
  };

  const generateFood = (currentSnake: number[][]) => {
    if (currentSnake.length >= GRID_SIZE * GRID_SIZE) {
      // Game won! Prevent infinite loop.
      return [-1, -1];
    }
    
    let newFood: number[];
    while (true) {
      newFood = [Math.floor(Math.random() * GRID_SIZE), Math.floor(Math.random() * GRID_SIZE)];
      // Ensure food doesn't spawn on snake body
      const onSnake = currentSnake.some(segment => segment[0] === newFood[0] && segment[1] === newFood[1]);
      if (!onSnake) break;
    }
    return newFood;
  };

  const checkCollision = (head: number[]) => {
    // Wall collision
    if (head[0] < 0 || head[0] >= GRID_SIZE || head[1] < 0 || head[1] >= GRID_SIZE) return true;
    // Self collision
    for (const segment of snake) {
      if (head[0] === segment[0] && head[1] === segment[1]) return true;
    }
    return false;
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Manage game controls
      if (!gameStarted) return;
      
      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir[1] !== 1) directionRef.current = [0, -1];
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir[1] !== -1) directionRef.current = [0, 1];
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir[0] !== 1) directionRef.current = [-1, 0];
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir[0] !== -1) directionRef.current = [1, 0];
          e.preventDefault();
          break;
      }
    },
    [gameStarted]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const gameLoop = () => {
    setSnake(prevSnake => {
      const currentDir = directionRef.current;
      setDirection(currentDir);
      
      const newHead = [
        prevSnake[0][0] + currentDir[0],
        prevSnake[0][1] + currentDir[1],
      ];

      if (checkCollision(newHead)) {
        setGameOver(true);
        setSpeed(null);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food consumption
      if (newHead[0] === food[0] && newHead[1] === food[1]) {
        setScore(prev => prev + 100);
        setFood(generateFood(newSnake));
        setSpeed(prevSpeed => (prevSpeed ? Math.max(50, prevSpeed - SPEED_INCREMENT) : null));
      } else {
        newSnake.pop(); // Remove tail if no food eaten
      }

      return newSnake;
    });
  };

  useInterval(gameLoop, speed);

  // --- Music Player Effects ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log('Audio autoplay blocked', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIdx]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const playNext = () => {
    setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const playPrev = () => {
    setCurrentTrackIdx((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleAudioEnded = () => {
    playNext();
  };

  const currentTrack = TRACKS[currentTrackIdx];

  // --- Render Helpers ---
  const isSnakeSegment = (x: number, y: number) => {
    return snake.some(segment => segment[0] === x && segment[1] === y);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col font-mono relative overflow-hidden bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-neutral-900 via-neutral-950 to-black">
      
      {/* Background Decorative glow */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-900/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-900/20 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="p-6 flex justify-between items-center relative z-10 border-b border-white/5 bg-black/40 backdrop-blur-md">
        <div>
          <h1 className="text-3xl font-black italic tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500 [text-shadow:0_0_15px_rgba(6,182,212,0.5)]">
            NEON SNAKE
          </h1>
          <p className="text-xs text-neutral-500 uppercase tracking-widest mt-1">AI Beats Edition</p>
        </div>
        <div className="flex gap-8">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase text-cyan-400 tracking-widest">Score</span>
            <span className="text-2xl font-bold text-white shadow-cyan-500/50 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]">
              {score.toString().padStart(4, '0')}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase text-fuchsia-400 tracking-widest">Best</span>
            <span className="text-2xl font-bold text-white/50">
              {highScore.toString().padStart(4, '0')}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow flex items-center justify-center p-4 relative z-10 pb-32">
        <div className="relative">
          
          {/* Game Grid Container */}
          <div 
            className="grid bg-[#0a0a0a] border border-white/10 rounded-xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] relative z-20"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              width: "min(90vw, 500px)",
              height: "min(90vw, 500px)"
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              
              const isSnake = isSnakeSegment(x, y);
              const isHead = snake[0][0] === x && snake[0][1] === y;
              const isFood = food[0] === x && food[1] === y;

              let cellClass = "border border-white/[0.01]";
              
              if (isHead) {
                cellClass += " bg-cyan-300 shadow-[0_0_15px_#67e8f9] rounded-sm z-10";
              } else if (isSnake) {
                cellClass += " bg-cyan-500/80 shadow-[0_0_10px_#06b6d4] rounded-sm";
              } else if (isFood) {
                cellClass += " bg-fuchsia-500 shadow-[0_0_15px_#d946ef] rounded-full animate-pulse z-10 scale-75";
              }

              return <div key={i} className={cellClass} />;
            })}

            {/* Overlays */}
            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-30 transition-all duration-300 gap-4">
                <Music className="w-[17px] h-[17px] text-cyan-400 opacity-50 mb-2 animate-pulse" />
                <button 
                  onClick={() => { startGame(); }}
                  className="w-56 py-3 bg-cyan-500/20 text-cyan-400 outline outline-1 outline-cyan-500 rounded-full hover:bg-cyan-500 hover:text-black transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.8)] tracking-widest uppercase text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" /> Start Game
                </button>
                <button 
                  onClick={() => { setIsPlaying(prev => !prev); }}
                  className="w-56 py-3 bg-fuchsia-500/20 text-fuchsia-400 outline outline-1 outline-fuchsia-500 rounded-full hover:bg-fuchsia-500 hover:text-black transition-all shadow-[0_0_20px_rgba(217,70,239,0.4)] hover:shadow-[0_0_30px_rgba(217,70,239,0.8)] tracking-widest uppercase text-sm font-bold flex items-center justify-center gap-2"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {isPlaying ? 'Pause Music' : 'Start Music'}
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-red-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-30 border border-red-500/50 rounded-xl">
                <Trophy className="w-16 h-16 text-red-500 mb-4 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                <h2 className="text-4xl font-black italic text-red-500 tracking-widest mb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">SYSTEM FAILURE</h2>
                <p className="text-white/80 mb-8 tracking-widest">FINAL SCORE: {score.toString().padStart(4, '0')}</p>
                <button 
                  onClick={startGame}
                  className="px-8 py-3 bg-red-500/20 text-red-400 outline outline-1 outline-red-500 rounded-full hover:bg-red-500 hover:text-white transition-all shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.8)] tracking-widest uppercase text-sm font-bold flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Reboot System
                </button>
              </div>
            )}
          </div>
          
          {/* Decorative scanner line */}
          <div className="absolute inset-0 pointer-events-none rounded-xl overflow-hidden z-20">
            <div className="w-full h-[2px] bg-cyan-400/20 shadow-[0_0_10px_rgba(6,182,212,0.5)] translate-y-[-100%] animate-[scan_4s_linear_infinite]" />
          </div>
        </div>
      </main>

      {/* Fixed Music Player Footer */}
      <footer className="fixed bottom-0 left-0 w-full bg-[#0a0a0a]/90 backdrop-blur-xl border-t border-white/10 p-4 z-40">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-4 w-full md:w-1/3">
            <div className="w-12 h-12 bg-neutral-900 border border-white/10 rounded-md flex items-center justify-center relative overflow-hidden group">
              <div className={`absolute inset-0 bg-gradient-to-br ${isPlaying ? 'from-cyan-500/20 to-fuchsia-500/20 animate-pulse' : 'from-transparent to-transparent'} transition-all duration-500`} />
              <Music className={`w-5 h-5 ${currentTrack.color} ${isPlaying ? 'animate-bounce' : ''}`} />
            </div>
            <div className="flex flex-col flex-grow min-w-0">
              <span className="text-[10px] text-neutral-500 uppercase tracking-widest mb-1 truncate">Now Playing</span>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-bold truncate ${currentTrack.color} drop-shadow-[0_0_5px_currentColor]`}>
                  {currentTrack.title}
                </span>
                {isPlaying && (
                  <div className="flex items-end gap-[2px] h-3">
                    <div className="w-1 bg-cyan-400 h-full animate-[equalizer_1s_ease-in-out_infinite_alternate]" />
                    <div className="w-1 bg-cyan-400 h-2/3 animate-[equalizer_0.8s_ease-in-out_infinite_alternate_reverse]" />
                    <div className="w-1 bg-cyan-400 h-1/2 animate-[equalizer_1.2s_ease-in-out_infinite_alternate]" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 w-full md:w-1/3">
            <button 
              onClick={playPrev}
              className="p-3 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
              aria-label="Previous Track"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button 
              onClick={togglePlay}
              className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 hover:bg-cyan-400 transition-all shadow-[0_0_15px_rgba(255,255,255,0.2)] hover:shadow-[0_0_20px_rgba(6,182,212,0.6)]"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-black" /> : <Play className="w-6 h-6 fill-black ml-1" />}
            </button>
            <button 
              onClick={playNext}
              className="p-3 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
              aria-label="Next Track"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-end w-full md:w-1/3 gap-3">
            {/* Tiny track selector indicators */}
            <div className="flex gap-1 mr-4 hidden md:flex">
              {TRACKS.map((t, i) => (
                <div 
                  key={t.id} 
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${i === currentTrackIdx ? `bg-white shadow-[0_0_8px_white] scale-125` : 'bg-neutral-700'}`} 
                />
              ))}
            </div>
            <button onClick={() => setIsMuted(!isMuted)} className="text-neutral-400 hover:text-white transition-colors p-2">
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </footer>

      {/* Native Audio Element (Hidden) */}
      <audio 
        ref={audioRef}
        src={currentTrack.url}
        onEnded={handleAudioEnded}
        preload="auto"
      />
      
      {/* Required style injection for keyframes since we can't edit tailwind config fully */}
      <style>{`
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(1000%); }
        }
        @keyframes equalizer {
          0% { height: 2px; }
          100% { height: 12px; }
        }
      `}</style>
    </div>
  );
}
