import { useCallback, useEffect, useRef, useState } from 'react';
import { DIRECTIONS, legalMoves, newGame, playTurn, validBoard } from '../public/game.js';
import { createPlayer, PACES } from '../public/player.js';

const storageKey = 'nimble-2048';

function load() {
  let saved;
  try {
    const input = JSON.parse(localStorage.getItem(storageKey));
    if (input?.version === 1) saved = input;
  } catch {
    // Storage is optional.
  }

  const game = saved?.game;
  const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
  const move = game?.lastMove;
  const validMove = move === null ||
    (DIRECTIONS.includes(move?.direction) && ['you', 'nimble', 'forced'].includes(move?.source));
  const current = validBoard(game?.board) && game.board.flat().some(Boolean) &&
    nonnegative(game.score) && nonnegative(game.moves) && validMove ? game : newGame();
  return {
    version: 1,
    game: current,
    best: Math.max(nonnegative(saved?.best) ? saved.best : 0, current.score),
    delay: PACES.includes(saved?.delay) ? saved.delay : 700
  };
}

function save(snapshot) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(snapshot));
  } catch {
    // Play is still available when this browser blocks storage.
  }
}

export function useGame() {
  const [snapshot, setSnapshot] = useState(load);
  const current = useRef(snapshot);
  const [automation, setAutomation] = useState({ mode: 'manual', thinking: false, error: '' });
  const [history, setHistory] = useState([]);

  const update = useCallback(changes => {
    const next = { ...current.current, ...changes };
    current.current = next;
    setSnapshot(next);
    save(next);
  }, []);

  const apply = useCallback(({ direction, source }) => {
    const { game, best } = current.current;
    const next = playTurn(game, direction, source);
    if (next === game) return false;
    update({ game: next, best: Math.max(best, next.score) });
    return legalMoves(next.board).length === 0;
  }, [update]);

  const [player] = useState(() => createPlayer({
    delay: () => current.current.delay,
    notify: () => setAutomation(player.state),
    async decide(signal) {
      const { board, moves } = current.current.game;
      const response = await fetch('/api/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ board, inspect: true }),
        signal
      });
      const result = await response.json();
      signal.throwIfAborted();
      if (result.trace || result.source === 'forced') {
        setHistory(entries => [...entries, {
          turn: moves + 1,
          direction: result.direction,
          error: result.error,
          source: result.source,
          trace: result.trace
        }]);
      }
      if (!response.ok) throw new Error(result.error);
      return result;
    },
    commit(decision) {
      if (apply(decision)) player.pause();
    }
  }));

  useEffect(() => {
    save(current.current);
    return () => player.stop();
  }, [player]);

  const move = useCallback(direction => {
    if (!legalMoves(current.current.game.board).length) return;
    if (player.state.mode !== 'manual') player.takeOver();
    apply({ direction, source: 'you' });
  }, [apply, player]);

  return {
    ...snapshot,
    automation,
    history,
    move,
    toggleAutoplay() {
      if (player.state.mode === 'running') player.pause();
      else player.start();
    },
    step: player.singleStep,
    takeOver: player.takeOver,
    setDelay(delay) {
      update({ delay });
      player.changePace();
    },
    reset() {
      player.takeOver();
      update({ game: newGame() });
      setHistory([]);
    }
  };
}
