function probabilities(response) {
  try {
    const options = JSON.parse(response?.body).answers?.move?.probabilities;
    return Object.entries(options ?? {}).filter(([, value]) => typeof value === 'number');
  } catch {
    return [];
  }
}

function entryLabel(entry) {
  if (entry.error) return `Turn ${entry.turn} · Request failed`;
  if (entry.source === 'forced') return `Turn ${entry.turn} · Forced ${entry.direction}`;
  return `Turn ${entry.turn} · ${entry.direction}`;
}

function Exchange({ trace }) {
  const { request, response } = trace;
  const options = probabilities(response);
  return (
    <>
      {options.length > 0 && (
        <dl className="probabilities" aria-label="Move probabilities">
          {options.map(([direction, value]) => (
            <div key={direction}>
              <dt>{direction}</dt>
              <dd>{value.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 2 })}</dd>
            </div>
          ))}
        </dl>
      )}
      <h3>Ollama request</h3>
      <p className="exchange-meta">{request.method} {request.url}</p>
      <p className="exchange-meta">Content-Type: {request.headers['Content-Type']}</p>
      <pre tabIndex={0} aria-label="Raw Ollama request body">{request.body}</pre>
      <h3>Ollama response</h3>
      {response ? (
        <>
          <p className="exchange-meta">HTTP {response.status}</p>
          <pre tabIndex={0} aria-label="Raw Ollama response body">{response.body}</pre>
        </>
      ) : <p className="exchange-meta">No response received.</p>}
    </>
  );
}

export function Inspector({ history, selected, setSelected, visible }) {
  const entry = selected === 'latest' ? history.at(-1) : history[Number(selected)];
  return (
    <section
      id="nimble-inspector"
      className="card inspector"
      aria-labelledby="inspector-heading"
      hidden={!visible}
      data-inspector
    >
      {visible && (
        <>
          <h2 id="inspector-heading">Nimble inspector</h2>
          {entry ? (
            <>
              <label htmlFor="trace-turn">Inspect a turn</label>
              <div className="select-wrap">
                <select id="trace-turn" value={selected} onChange={event => setSelected(event.target.value)}>
                  <option value="latest">Latest · {entryLabel(history.at(-1))}</option>
                  {history.map((record, index) => (
                    <option key={index} value={index}>{entryLabel(record)}</option>
                  ))}
                </select>
              </div>
              {entry.error && <p className="status error">{entry.error}</p>}
              {entry.trace ? <Exchange trace={entry.trace} /> : (
                <p className="status">Only {entry.direction} was legal. The game played it without calling Ollama.</p>
              )}
            </>
          ) : <p className="status">Play a Nimble turn to see the request and response here.</p>}
        </>
      )}
    </section>
  );
}
