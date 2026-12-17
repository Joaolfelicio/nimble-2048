import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { legalMoves } from '../public/game.js';
import { useGame } from './useGame.js';
import { Inspector } from './Inspector.jsx';

const sources = { you: 'You', nimble: 'Nimble', forced: 'Only legal move' };
const directions = { up: '↑', left: '←', down: '↓', right: '→' };
const keys = { ArrowUp: 'up', w: 'up', ArrowLeft: 'left', a: 'left', ArrowDown: 'down', s: 'down', ArrowRight: 'right', d: 'right' };

function Board({ board, move }) {
  const swipe = useRef(null);
  const rows = board.map((row, index) =>
    `Row ${index + 1}: ${row.map(value => value || 'empty').join(', ')}.`
  );
  return (
    <div
      id="board"
      className="board"
      role="img"
      aria-label={`Game board. ${rows.join(' ')}`}
      onPointerDown={event => {
        if (event.pointerType === 'mouse' || !event.isPrimary) return;
        swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { swipe.current = null; }}
      onPointerUp={event => {
        const start = swipe.current;
        if (start?.id !== event.pointerId) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        swipe.current = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
        const direction = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'right' : 'left')
          : (dy > 0 ? 'down' : 'up');
        move(direction);
      }}
    >
      {board.flat().map((value, cell) => (
        <div
          className="tile"
          key={cell}
          aria-hidden="true"
          data-value={value}
          data-large={value >= 1000 ? '' : undefined}
          data-goal={value >= 2048 ? '' : undefined}
        >
          {value || ''}
        </div>
      ))}
    </div>
  );
}

function App() {
  const { game, best, delay, automation, history, move, toggleAutoplay, takeOver, step, setDelay, reset } = useGame();
  const [showInspector, setShowInspector] = useState(false);
  const [selected, setSelected] = useState('latest');
  const start = useRef(null);
  const { mode, thinking, error } = automation;
  const running = mode === 'running';
  const paused = mode === 'paused';
  const over = legalMoves(game.board).length === 0;
  const reachedGoal = Math.max(...game.board.flat()) >= 2048;

  let goalText = 'Slide and merge matching tiles to reach 2048.';
  if (over) goalText = reachedGoal ? 'You reached 2048. No moves left.' : 'No moves left. Start a new game.';
  else if (reachedGoal) goalText = 'You reached 2048. Keep merging!';

  useLayoutEffect(() => {
    function onKeyDown(event) {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (!Object.hasOwn(keys, key) || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest?.('select, input, textarea, [contenteditable], [data-inspector]')) return;
      event.preventDefault();
      move(keys[key]);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [move]);

  return (
    <main className="shell">
      <header className="masthead">
        <div>
          <div className="wordmark">NIMBLE</div>
          <h1>2048<span>.</span></h1>
        </div>
        <div className="scores" aria-label="Scores">
          <div><span>Score</span><strong id="score">{game.score}</strong></div>
          <div><span>Best</span><strong id="best">{best}</strong></div>
        </div>
      </header>

      <div className="layout">
        <section className="game" aria-label="Game">
          <Board board={game.board} move={move} />
          <div className="board-foot">
            <div>
              <p id="goal" role="status">{goalText}</p>
              <p className="input-hint">Arrow keys, WASD, or swipe.</p>
            </div>
            <button className="text-button" type="button" onClick={() => {
              reset();
              setSelected('latest');
            }}>New game</button>
          </div>
        </section>

        <aside className="controls" aria-label="Game controls">
          <section className="card">
            <div className="card-heading">
              <h2>Autoplay</h2>
              <span id="mode" className="mode" data-running={running ? '' : undefined}>
                {thinking ? 'Nimble thinking' : running ? 'Nimble playing' : paused ? 'Paused' : 'Manual'}
              </span>
            </div>
            <button
              className="primary"
              type="button"
              ref={start}
              onClick={toggleAutoplay}
              disabled={over || (thinking && !running)}
            >
              {running ? 'Pause Nimble' : paused ? 'Resume Nimble' : 'Let Nimble play'}
              <span aria-hidden="true">{running ? 'Ⅱ' : '▶'}</span>
            </button>
            <div className="actions">
              <button type="button" disabled={over || running || thinking} onClick={step}>Step once</button>
              <button type="button" disabled={mode === 'manual'} onClick={() => {
                takeOver();
                start.current.focus();
              }}>Take over</button>
            </div>
            <label htmlFor="pace">Delay between moves</label>
            <div className="select-wrap">
              <select id="pace" value={delay} onChange={event => setDelay(Number(event.target.value))}>
                <option value={1500}>Slow · 1.5 s</option>
                <option value={700}>Normal · 0.7 s</option>
                <option value={200}>Fast · 0.2 s</option>
                <option value={0}>No added delay</option>
              </select>
            </div>
            <p className="status" id="last-move">
              {game.lastMove && `${sources[game.lastMove.source]} · ${game.lastMove.direction}`}
            </p>
            <p className="status error" id="status" role="status">{error}</p>
            <button
              className="inspector-toggle"
              type="button"
              aria-expanded={showInspector}
              aria-controls="nimble-inspector"
              onClick={() => setShowInspector(visible => !visible)}
            >
              {showInspector ? 'Hide Nimble inspector' : 'Show Nimble inspector'}
            </button>
          </section>

          <Inspector history={history} selected={selected} setSelected={setSelected} visible={showInspector} />

          <section className="card manual">
            <h2>Move tiles</h2>
            <div className="direction-pad" aria-label="Directions">
              {Object.entries(directions).map(([direction, arrow]) => (
                <button
                  key={direction}
                  className={direction}
                  aria-label={`Move ${direction}`}
                  type="button"
                  disabled={over}
                  onClick={() => move(direction)}
                >
                  {arrow}
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
