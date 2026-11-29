import "./DatabasesPane.css";
import { useEffect, useState } from "react";
import { pluginCall, errText } from "../lib/api";
import type { ClientInfo } from "../types";
import { ChevronDown, ChevronRight, Database, Play, RefreshCw, Table2, ico } from "./Icon";

const P = "Databases";
const PAGE = 100;
const SYSTEM_TABLES = new Set(["android_metadata", "sqlite_sequence", "room_master_table"]);

/** A cell as the Databases plugin sends it (TypeBasedValueRenderer.tsx). */
type Value = { type: string; value: unknown };
type Db = { id: number; name: string; tables: string[] };
type Page = { columns: string[]; values: Value[][]; start: number; count: number; total: number };
type Structure = { structureColumns: string[]; structureValues: Value[][]; indexesColumns: string[]; indexesValues: Value[][]; definition: string };
type ExecResult = { type: string; columns?: string[]; values?: Value[][]; insertedId?: number; affectedCount?: number };

function Cell({ v }: { v: Value }) {
  if (!v || v.type === "null" || v.value === null) return <td className="null">NULL</td>;
  if (v.type === "blob") return <td className="db-blob" title={String(v.value)}>{String(v.value)}</td>;
  if (v.type === "boolean") return <td className="j-bool">{String(v.value)}</td>;
  if (["integer", "float", "double", "number"].includes(v.type)) return <td className="num">{String(v.value)}</td>;
  return <td title={String(v.value)}>{String(v.value)}</td>;
}

function Grid({ columns, values, sort, onSort }: { columns: string[]; values: Value[][]; sort?: { col: string; desc: boolean }; onSort?: (c: string) => void }) {
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} className={onSort ? "db-sortable" : ""} onClick={() => onSort?.(c)} aria-sort={sort?.col === c ? (sort.desc ? "descending" : "ascending") : undefined}>
                {c}
                {sort?.col === c && (sort.desc ? " ↓" : " ↑")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {values.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <Cell key={j} v={v} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {values.length === 0 && <div className="empty">No rows</div>}
    </div>
  );
}

function DataTab({ client, db, table }: { client: string; db: number; table: string }) {
  const [start, setStart] = useState(0);
  const [sort, setSort] = useState<{ col: string; desc: boolean } | undefined>();
  const [page, setPage] = useState<Page | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setErr(null);
    pluginCall<Page>(client, P, "getTableData", { databaseId: db, table, start, count: PAGE, order: sort?.col, reverse: !!sort?.desc })
      .then((p) => live && setPage(p))
      .catch((e) => live && setErr(errText(e)));
    return () => {
      live = false;
    };
  }, [client, db, table, start, sort]);
  if (err) return <div className="error-box"><span className="msg">{err}</span></div>;
  if (!page) return <div className="empty"><span className="spinner" /></div>;
  return (
    <>
      <Grid columns={page.columns} values={page.values} sort={sort} onSort={(c) => setSort((s) => (s?.col === c ? (s.desc ? undefined : { col: c, desc: true }) : { col: c, desc: false }))} />
      <div className="db-pager">
        <span className="muted">
          {page.total ? `${page.start + 1}–${page.start + page.values.length} of ${page.total}` : "0 rows"}
        </span>
        <button type="button" className="btn" disabled={start === 0} onClick={() => setStart(Math.max(0, start - PAGE))}>
          Previous
        </button>
        <button type="button" className="btn" disabled={page.start + page.values.length >= page.total} onClick={() => setStart(start + PAGE)}>
          Next
        </button>
      </div>
    </>
  );
}

function StructureTab({ client, db, table }: { client: string; db: number; table: string }) {
  const [s, setS] = useState<Structure | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    pluginCall<Structure>(client, P, "getTableStructure", { databaseId: db, table })
      .then((r) => live && setS(r))
      .catch((e) => live && setErr(errText(e)));
    return () => {
      live = false;
    };
  }, [client, db, table]);
  if (err) return <div className="error-box"><span className="msg">{err}</span></div>;
  if (!s) return <div className="empty"><span className="spinner" /></div>;
  return (
    <div className="db-structure">
      <h4>Columns</h4>
      <Grid columns={s.structureColumns} values={s.structureValues} />
      <h4>Indexes</h4>
      <Grid columns={s.indexesColumns} values={s.indexesValues} />
      <h4>Definition</h4>
      <pre className="code">{s.definition}</pre>
    </div>
  );
}

function SqlTab({ client, db, table }: { client: string; db: number; table: string }) {
  const [sql, setSql] = useState(`SELECT * FROM ${table} LIMIT 100`);
  const [res, setRes] = useState<ExecResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ms, setMs] = useState(0);
  const run = async () => {
    setBusy(true);
    setErr(null);
    const t0 = Date.now();
    try {
      setRes(await pluginCall<ExecResult>(client, P, "execute", { databaseId: db, value: sql }, 120_000));
      setMs(Date.now() - t0);
    } catch (e) {
      setRes(null);
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="db-sql">
      <div className="db-sql-edit">
        <textarea
          className="field"
          value={sql}
          spellCheck={false}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void run();
            }
          }}
        />
        <button type="button" className="btn btn--primary" aria-busy={busy} disabled={busy || !sql.trim()} onClick={() => void run()} title="Run  ⌘↵">
          <Play {...ico} />
          Run
        </button>
      </div>
      {err && <div className="db-err">{err}</div>}
      {res && (
        <>
          <div className="db-res-meta muted">
            {res.type === "select" ? `${res.values?.length ?? 0} rows` : res.type === "insert" ? `Inserted row ${res.insertedId}` : `${res.affectedCount ?? 0} rows changed`} · {ms} ms
          </div>
          {res.type === "select" && <Grid columns={res.columns ?? []} values={res.values ?? []} />}
        </>
      )}
    </div>
  );
}

/** The Databases plugin: the app's SQLite databases (and others its SDK exposes), table by table, and raw SQL. */
export function DatabasesPane({ client }: { client: ClientInfo }) {
  const [dbs, setDbs] = useState<Db[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pick, setPick] = useState<{ db: number; table: string } | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [tab, setTab] = useState<"data" | "structure" | "sql">("data");

  const load = async () => {
    setErr(null);
    try {
      const list = await pluginCall<Db[]>(client.id, P, "databaseList", {});
      setDbs(list);
      if (list.length && !pick) {
        setOpen({ [list[0].id]: true });
        // the first table of the app's own, not SQLite's or Android's bookkeeping
        const own = list[0].tables.find((t) => !SYSTEM_TABLES.has(t)) ?? list[0].tables[0];
        if (own) setPick({ db: list[0].id, table: own });
      }
    } catch (e) {
      setErr(errText(e));
    }
  };
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.id, client.connectedAt]);

  if (err)
    return (
      <div className="state">
        <div className="error-box">
          <strong>Could not list the databases</strong>
          <span className="msg">{err}</span>
          <button type="button" className="btn" onClick={() => void load()}>
            Try again
          </button>
        </div>
      </div>
    );
  if (!dbs)
    return (
      <div className="state">
        <div className="empty">
          <span className="spinner" />
        </div>
      </div>
    );

  return (
    <div className="split db-split">
      <nav className="db-nav" aria-label="Databases">
        <div className="db-nav-head">
          <span className="muted">{dbs.length} databases</span>
          <button type="button" className="icon-btn" title="Reload" aria-label="Reload" onClick={() => void load()}>
            <RefreshCw {...ico} />
          </button>
        </div>
        {dbs.map((d) => (
          <div key={d.id}>
            <button type="button" className="db-item db-db" onClick={() => setOpen((o) => ({ ...o, [d.id]: !o[d.id] }))} aria-expanded={!!open[d.id]}>
              {open[d.id] ? <ChevronDown {...ico} /> : <ChevronRight {...ico} />}
              <Database {...ico} />
              <span className="name" title={d.name}>
                {d.name}
              </span>
            </button>
            {open[d.id] &&
              d.tables.map((t) => (
                <button key={t} type="button" className="db-item db-table" aria-current={pick?.db === d.id && pick.table === t ? "true" : undefined} onClick={() => setPick({ db: d.id, table: t })}>
                  <Table2 {...ico} />
                  <span className="name">{t}</span>
                </button>
              ))}
          </div>
        ))}
      </nav>
      <div className="pane">
        {pick ? (
          <>
            <div className="subtabs">
              {(["data", "structure", "sql"] as const).map((t) => (
                <button key={t} type="button" className="subtab" aria-pressed={tab === t} onClick={() => setTab(t)}>
                  {t === "data" ? "Data" : t === "structure" ? "Structure" : "SQL"}
                </button>
              ))}
              <span className="push muted db-where">{pick.table}</span>
            </div>
            <div className="db-main">
              {tab === "data" && <DataTab key={`${pick.db}:${pick.table}`} client={client.id} db={pick.db} table={pick.table} />}
              {tab === "structure" && <StructureTab key={`${pick.db}:${pick.table}`} client={client.id} db={pick.db} table={pick.table} />}
              {tab === "sql" && <SqlTab key={pick.db} client={client.id} db={pick.db} table={pick.table} />}
            </div>
          </>
        ) : (
          <div className="empty">
            <strong>{dbs.length ? "Pick a table" : "No databases"}</strong>
          </div>
        )}
      </div>
    </div>
  );
}
