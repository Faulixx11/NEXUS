export default function FollowPanel({ data, act, open, prepare, id }: any) {
  const rows = data.followups.filter((x: any) => !id || x.chat === id);
  if (!rows.length && id) return null;
  return (
    <details className="panel" open={!id}>
      <summary>
        Weiterarbeiten · {rows.filter((x: any) => x.status === "offen").length}{" "}
        offen
      </summary>
      <p>
        Aus offenen Checklisten in Antworten. Du bestätigst den Abschluss.
        Fortsetzen öffnet einen Entwurf im Ursprungschat.
      </p>
      {rows.map((x: any) => (
        <section key={x.message + x.item}>
          <small>
            {data.chats.find((c: any) => c.id === x.chat)?.title} · Nachricht #
            {x.message}
          </small>
          <p>{x.item}</p>
          <div className="row">
            <button onClick={() => open(x.chat)}>Quelle</button>
            <select
              aria-label="Aufgabenstatus"
              value={x.status}
              onChange={(e) => act("follow", { ...x, status: e.target.value })}
            >
              {["offen", "erledigt", "verworfen"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            {x.status === "offen" && (
              <button onClick={() => prepare(x)}>Fortsetzen</button>
            )}
          </div>
        </section>
      ))}
    </details>
  );
}
