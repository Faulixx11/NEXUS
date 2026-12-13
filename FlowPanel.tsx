export default function FlowPanel({ data, act }: any) {
  return (
    <section className="panel">
      <h2>Flow · Qualitätsbericht</h2>
      <p>
        Zeitpunkt → Chats und Bewertungen zählen → Bericht im Protokoll. Ohne
        Modell, nur bei laufendem Server. Verpasste Termine werden einmal
        zusammengefasst.
      </p>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          await act("flow", {
            action: "add",
            title: f.get("title"),
            due: new Date(String(f.get("due"))).getTime(),
            period: Number(f.get("period")),
          });
        }}
      >
        <input required name="title" placeholder="Name" maxLength={80} />
        <input required name="due" type="datetime-local" />
        <select name="period">
          <option value="0">Einmal</option>
          <option value="86400000">Alle 24 Stunden</option>
          <option value="604800000">Alle 7 Tage</option>
        </select>
        <button>Plan aktivieren</button>
      </form>
      {data.flows.map((f: any) => (
        <section key={f.id}>
          <h3>{f.title}</h3>
          <p>
            {f.enabled
              ? "Geplant " + new Date(f.due).toLocaleString()
              : f.last && !f.period
                ? "Erledigt"
                : "Pausiert"}
          </p>
          {f.last && (
            <p>
              {new Date(f.last).toLocaleString()} · {f.report}
            </p>
          )}
          {(!f.last || !!f.period) && (
            <button
              onClick={() =>
                act("flow", {
                  action: f.enabled ? "pause" : "resume",
                  id: f.id,
                })
              }
            >
              {f.enabled ? "Pausieren" : "Fortsetzen"}
            </button>
          )}
          <button
            onClick={() =>
              confirm("Plan löschen?") &&
              act("flow", { action: "delete", id: f.id })
            }
          >
            Plan löschen
          </button>
        </section>
      ))}
      {!!data.flows.length && (
        <button onClick={() => act("flow", { action: "stop" })}>
          Alle Zeitpläne pausieren
        </button>
      )}
    </section>
  );
}
