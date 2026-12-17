export const PACES = [1500, 700, 200, 0];

export function createPlayer({ decide, commit, notify, delay }) {
  let mode = 'manual';
  let timer;
  let pending;
  let step = false;
  let error = '';

  function cancel() {
    clearTimeout(timer);
    const previous = pending;
    pending = undefined;
    previous?.abort();
    step = false;
  }

  function setMode(next) {
    cancel();
    error = '';
    mode = next;
    notify();
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(turn, delay());
  }

  async function turn() {
    const request = new AbortController();
    pending = request;
    notify();
    try {
      const decision = await decide(request.signal);
      if (pending !== request) return;
      commit(decision);
    } catch (failure) {
      if (pending !== request) return;
      mode = 'paused';
      error = failure instanceof Error ? failure.message : 'Nimble could not choose a move.';
    } finally {
      if (pending === request) {
        pending = undefined;
        step = false;
        if (mode === 'running') schedule();
        notify();
      }
    }
  }

  return {
    get state() { return { mode, thinking: Boolean(pending), error }; },
    start() {
      setMode('running');
      void turn();
    },
    stop: cancel,
    pause() { setMode('paused'); },
    takeOver() { setMode('manual'); },
    singleStep() {
      if (mode === 'running' || step) return;
      mode = 'paused';
      step = true;
      error = '';
      void turn();
    },
    changePace() {
      if (mode === 'running' && !pending) schedule();
    }
  };
}
