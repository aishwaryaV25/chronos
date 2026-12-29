/** The frame of every page except the arena: a title on the board, then the text below it. */
export function Page({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <main>
      <header className="title"><div><h1>{title}</h1>{lead && <p>{lead}</p>}</div></header>
      <div className="desk">{children}</div>
    </main>
  );
}
