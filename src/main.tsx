import { Demo, Frame } from "./Demo";
import { durations, stretchCue } from "./motion";
import { rotation, moves, nextCardio, floorMoves } from "./cardio";
import { useMemo } from "react";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ChartNoAxesColumn,
  Settings2,
  ArrowLeft,
  Play,
  Pause,
  Timer,
  Repeat2,
  ChevronDown,
  Check,
  Dumbbell,
  HeartPulse,
  Wind,
  X,
  Download,
} from "lucide-react";
import { Pose, Art } from "./art";
import {
  recordSets,
  type EarlyRest,
  type SetResult,
  cardioV1to3,
  names,
  titles,
  plans,
  sequence,
  warmups,
  locate,
  nextPlan,
} from "./plan.ts";
import "./style.css";

type Run = {
  id: string;
  group: string;
  p: number;
  started: number;
  seconds: number;
  extra: boolean;
  pauses: number[];
  earlyRests?: EarlyRest[];
  sets?: SetResult[];
  complete: boolean;
  rating?: number;
  version: number;
  order?: number[];
};
type Data = { log: Run[]; next: number; sound: boolean; buzz: boolean };
const initial: Data = { log: [], next: 0, sound: true, buzz: true };
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("ten-minutes", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("state");
  req.onerror = () => reject(req.error);
  req.onsuccess = () => resolve(req.result);
});
const clock = (s: number) =>
  [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
const tips = [
  "Gå på stället och pendla med armarna.",
  "Håll vikten nära bröstet.",
  "Sänk kroppen som en enhet.",
  "Dra vikten mot höften. Byt sida efter 20 sekunder.",
  "Kliv bakåt med vartannat ben.",
  "För höften bakåt med vikten nära benen.",
  "Håll höften högt och böj armarna.",
  "Dra dig upp mot stången.",
  "Marscha med höga knän.",
  "Kliv ut åt sidan och lyft armarna. Sänk dem när du kliver in. Byt sida.",
  "Slå växelvis framåt.",
  "Ta två steg åt varje håll.",
  "Möt motsatt knä med armbågen.",
  "Kliv snett bakåt och växla sida.",
  "Sätt en häl i taget framför dig.",
  "Lyft motsatt arm och knä.",
  "Böj benen och sträck dig upp.",
  "Sitt med benen brett isär. Fäll framåt från höfterna och håll kvar.",
  "Ligg på rygg med fotleden över motsatt lår. Dra låret mot dig.",
  "För höften lätt framåt i halvknästående.",
  "Öppna armarna åt sidorna i axelhöjd och håll kvar.",
  "Stöd händerna mot ett bord och för höften bakåt.",
  "Stå med ryggen mot väggen och för armarna långsamt upp och ner.",
  "Sträck upp båda armarna. Dra ner händerna mot ett lyft knä. Växla ben i rask takt.",
  "Böj knäna lätt. Trampa snabbt på stället med korta, tysta steg och pumpa med armarna.",
  "Sparka lågt framåt och slå med motsatt hand. Sätt ner foten och växla sida.",
  ...moves.map((m) => m[1]),
  "Ligg på rygg. Sträck långsamt ut motsatt arm och ben. Växla sida.",
  "Stöd på underarmen med armbågen under axeln. Håll höften uppe.",
  "Tryck fötterna mot golvet. Lyft höften och sänk långsamt.",
  "Stå på alla fyra. Sträck ut motsatt arm och ben. Växla sida.",
];
let audio: AudioContext | undefined;
const duration = (plan: number, order = plans[plan]) =>
  sequence(plan, order).reduce((sum, step) => sum + step.seconds, 0);

function App({ saved }: { saved: Data }) {
  const [data, set] = useState(saved),
    [page, go] = useState("home"),
    [p, choose] = useState(saved.next),
    [err, error] = useState(false);
  const [run, R] = useState<Run>(),
    [time, T] = useState(0),
    [running, play] = useState(false);
  const base = useRef(0),
    last = useRef(-1);
  function save(d: Data) {
    set(d);
    db.then((b) => {
      const tx = b.transaction("state", "readwrite");
      tx.onabort = () => error(true);
      tx.objectStore("state").put(d, "main");
    }).catch(() => error(true));
  }
  const cardio = useMemo(() => nextCardio(data.log), [data.log]);
  const orderFor = (plan: number) => (plan === 2 ? cardio : plans[plan]);
  const order = page === "active" && run?.order ? run.order : orderFor(p);
  function start(plan: number, extra = false) {
    if (data.sound)
      try {
        audio ??= new AudioContext();
        void audio.resume();
      } catch {}
    const id = crypto.randomUUID();
    R({
      id,
      p: plan,
      group: extra ? run!.group : id,
      started: Date.now(),
      seconds: 0,
      pauses: [],
      extra,
      complete: false,
      version: 5,
      order: orderFor(plan),
      earlyRests: [],
    });
    choose(plan);
    last.current = -1;
    base.current = performance.now();
    T(0);
    play(true);
    go("active");
  }
  const total = useMemo(() => duration(p, order), [p, order]),
    now = locate(p, time, run?.earlyRests?.at(-1)?.recovery, order);
  function finish(complete: boolean) {
    if (!run) return;
    const seconds = complete ? total : Math.floor(time);
    const item = {
      ...run,
      complete,
      seconds,
      sets: recordSets(run.p, seconds, run.earlyRests, run.order),
    };
    save({
      ...data,
      next: nextPlan(data.next, complete, run.extra),
      log: [item, ...data.log],
    });
    play(false);
    R(item);
    go(complete ? "done" : "home");
    if (!complete) choose(data.next);
  }
  useEffect(() => {
    if (!running) return;
    const tick = () =>
      T(Math.min(total, (performance.now() - base.current) / 1000));
    const timer = setInterval(tick, 100);
    let lock: WakeLockSentinel | undefined,
      disposed = false;
    async function wake() {
      if (!document.hidden)
        try {
          lock = await navigator.wakeLock.request("screen");
          if (disposed) lock.release();
        } catch {}
    }
    wake();
    document.addEventListener("visibilitychange", wake);
    return () => {
      disposed = true;
      clearInterval(timer);
      lock?.release();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [running, total]);
  useEffect(() => {
    if (!running) return;
    if (last.current !== (now?.index ?? -2)) {
      last.current = now?.index ?? -2;
      if (data.buzz) navigator.vibrate?.(100);
      if (data.sound && audio) {
        const tone = audio.createOscillator(),
          gain = audio.createGain();
        tone.frequency.value = now?.step.rest ? 440 : 760;
        gain.gain.value = 0.09;
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(audio.currentTime + 0.36);
      }
      if (!now) finish(true);
    }
  }, [running, now?.index]);
  function toggle() {
    if (running) R({ ...run!, pauses: [...run!.pauses, Math.floor(time)] });
    else base.current = performance.now() - time * 1000;
    play(!running);
  }
  const group = data.log.filter((r) => r.group === run?.group);
  const completed = data.log.filter((r) => r.complete);
  function home() {
    choose(data.next);
    go("home");
  }
  const move = now?.step.warmupMove ?? now?.step.id ?? 0;
  const cue = now && stretchCue(move, now.step.label, tips[move]);
  const rows = [...new Set(order)];
  return (
    <main>
      <header>
        <div className="brand">
          <img width="35" src="./icon.svg" alt="" />
          10 Minutes
        </div>
        {page === "home" ? (
          <nav>
            <button aria-label="Statistik" onClick={() => go("stats")}>
              <ChartNoAxesColumn />
            </button>
            <button aria-label="Inställningar" onClick={() => go("settings")}>
              <Settings2 />
            </button>
          </nav>
        ) : (
          page !== "active" && (
            <button onClick={home}>
              <ArrowLeft /> Hem
            </button>
          )
        )}
      </header>
      {err && (
        <p role="alert">
          Lagringen misslyckades. Exportera din historik innan du stänger.
        </p>
      )}
      {page === "home" && (
        <>
          <div className="intro">
            <h1>Dagens pass</h1>
            <span>
              {new Intl.DateTimeFormat("sv-SE", {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date())}
            </span>
          </div>
          <section className="hero">
            <Art />
            <div className="content">
              <b className="tag">
                <i />
                {p === data.next ? "Näst på tur" : "Valt pass"}
              </b>
              <h2>{titles[p]}</h2>
              <div className="meta">
                <Timer />
                {clock(total)} <Repeat2 />
                {p === 2 ? "9 intervaller" : "3 varv"}
              </div>
            </div>
            <button className="primary" onClick={() => start(p)}>
              <Play fill="currentColor" />
              Starta pass
            </button>
          </section>
          <div className="tabs">
            {[Dumbbell, Dumbbell, HeartPulse].map((Icon, i) => (
              <button key={i} aria-pressed={p === i} onClick={() => choose(i)}>
                <Icon />
                {titles[i]}
              </button>
            ))}
          </div>
          <div className="intro">
            <h3>Övningar</h3>
            <span>40 s arbete · 20 s vila</span>
          </div>
          {p === 2 && (
            <p className="rotationNote">
              Nio övningar per pass. Urvalet byts när du slutfört passet.
              {order.some((id) => floorMoves.has(id)) &&
                " Ha gärna en matta redo för golvövningar på slutet."}
            </p>
          )}
          <section className="list">
            {[0, ...rows].map((id) => (
              <details key={id}>
                <summary>
                  {[12, 30, 32, 41].includes(id) ? (
                    <Frame id={id} t={id === 30 ? 0.385 : 0.25} />
                  ) : (
                    <Pose id={id} />
                  )}
                  <strong>{names[id]}</strong>
                  <small>
                    {!id
                      ? clock(warmups[p].length * 20)
                      : order.filter((n) => n === id).length + " × 40 s"}
                  </small>
                  <ChevronDown />
                </summary>
                {durations[id] && <Demo id={id} />}
                {id === 0 ? (
                  <p>Lugnt tempo, 20 s per rörelse. {warmups[p].map(n => names[n]).join(" → ")}</p>
                ) : <p>{tips[id]}</p>}
              </details>
            ))}
          </section>
          <details className="order library">
            <summary>
              Visa rörelser <ChevronDown />
            </summary>
            {[
              { label: "Styrka", ids: [1, 2, 3, 4, 5, 6, 7] },
              {
                label: "Kondition",
                ids: [...rotation].sort((a, b) =>
                  names[a].localeCompare(names[b], "sv"),
                ),
              },
              { label: "Bål", ids: [...new Set(plans[4])] },
              { label: "Stretching", ids: [17, 18, 19, 20, 21, 22] },
            ].map(({ label, ids }) => (
              <details key={label} className="category" name="exercise-group">
                <summary>
                  {label} ({ids.length}) <ChevronDown />
                </summary>
                <div className="films">
                  {ids.map((id) => (
                    <div key={id}>
                      <strong>{names[id]}</strong>
                      <Demo id={id} />
                      <p>{tips[id]}</p>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </details>
          <details className="order">
            <summary>
              Visa hela passet <ChevronDown />
            </summary>
            {sequence(p, order).map((s, i) => (
              <p key={i}>
                {s.rest ? s.label : names[s.warmupMove ?? s.id] + " · " + s.label} · {s.seconds}{" "}
                s
              </p>
            ))}
          </details>
        </>
      )}
      {page === "active" && now && (
        <section className="active">
          <div className="intro">
            <strong>{titles[p]}</strong>
            <span>{clock(Math.ceil(total - time))} kvar</span>
          </div>
          <progress max={total} value={time} />
          <div className={now.step.rest ? "stage rest" : "stage"}>
            <b className="tag">
              {!running && "Pausat · "}
              {now.step.label}
            </b>
            <div className="clock">{clock(now.left)}</div>
            {now.step.rest ? (
              <>
                <p className="upNext">Nästa övning</p>
                <h3>{names[now.step.id]}</h3>
                <p>{now.step.id === 53 ? now.next?.label + " sida" : now.next?.label === "Vänster" ? "Börja på vänster sida" : tips[now.step.id]}</p>
              </>
            ) : (
              <>
                {durations[move] ? (
                  <Demo
                    key={now.index}
                    id={move}
                    active={running}
                    right={cue?.right}
                  />
                ) : (
                  <Pose id={move} />
                )}
                <h3>{names[move]}</h3>
                <p>{now.step.warmupMove ? "Ta det lugnt. " : ""}{cue?.tip}</p>
              </>
            )}
          </div>
          <div className="controls">
            <button className="primary" onClick={toggle}>
              {running ? (
                <>
                  <Pause />
                  Pausa
                </>
              ) : (
                <>
                  <Play />
                  Fortsätt
                </>
              )}
            </button>
            {now.canRest && run && (
              <button
                className="restButton"
                onClick={() =>
                  R({
                    ...run,
                    earlyRests: [
                      ...(run.earlyRests ?? []),
                      { at: Math.floor(time), recovery: now.recovery },
                    ],
                  })
                }
              >
                <Wind /> Vila resten av setet
              </button>
            )}
          </div>
          {!running && (
            <button onClick={() => finish(false)}>
              <X />
              Avbryt pass
            </button>
          )}
        </section>
      )}
      {page === "done" && (
        <>
          <h1>
            <Check /> Passet klart!
          </h1>
          <p>
            Total tid · {clock(group.reduce((a, r) => a + r.seconds, 0))}
          </p>
          <section className="list pad">
            <h3>Hur kändes passet?</h3>
            <p>Frivilligt · 1 lätt till 5 tungt</p>
            <div className="tabs">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-pressed={data.log[0].rating === n}
                  onClick={() =>
                    save({
                      ...data,
                      log: data.log.map((r, i) =>
                        i ? r : { ...r, rating: n },
                      ),
                    })
                  }
                >
                  {n}
                </button>
              ))}
            </div>
          </section>
          <button className="primary" onClick={home}>
            Avsluta träningen
          </button>
          {p !== 3 && (
            <>
              <h3>Vill du fortsätta?</h3>
              {[
                ...(group.length === 1 ? [p === 2 ? 0 : 2] : []),
                ...(p === 4 ? [] : [4]),
                3,
              ].map(
                (i) => (
                  <button
                    className="option"
                    key={i}
                    onClick={() => start(i, true)}
                  >
                    {i === 3 ? <Wind /> : <Play />}
                    {titles[i]} · {clock(duration(i, orderFor(i)))}
                  </button>
                ),
              )}
            </>
          )}
        </>
      )}
      {page === "stats" && (
        <>
          <h1>Statistik</h1>
          <section className="hero pad">
            <h3>
              {new Set(completed.map((r) => r.group)).size} träningstillfällen
            </h3>
            <h2>
              {Math.floor(data.log.reduce((n, r) => n + r.seconds, 0) / 60)} min
            </h2>
            Aktiv tid inklusive intervallvila
          </section>
          <h3>Historik</h3>
          {!data.log.length && (
            <p>Ditt första pass visas här när du har tränat.</p>
          )}
          {data.log.map((r) => (
            <p className="option" key={r.id}>
              {new Date(r.started).toLocaleDateString("sv-SE")} · {titles[r.p]}{" "}
              {clock(r.seconds)} {r.complete ? "✓" : "Avbrutet"}{" "}
              {r.rating && r.rating + "/5"}
            </p>
          ))}
        </>
      )}
      {page === "settings" && (
        <>
          <h1>Inställningar</h1>
          {(["sound", "buzz"] as const).map((k) => (
            <label className="option" key={k}>
              {k === "sound" ? "Ljudsignaler" : "Vibration"}
              <input
                type="checkbox"
                checked={data[k]}
                onChange={() => save({ ...data, [k]: !data[k] })}
              />
            </label>
          ))}
          <p>
            Signaler vid intervallbyten kräver stöd i webbläsaren. Ha appen
            öppen under passet.
          </p>
          <h3>Träningsdata</h3>
          <p>
            Historiken sparas i den här webbläsaren. Exportera en kopia innan du
            rensar webbplatsdata.
          </p>
          <a
            className="primary"
            download="10-minutes.json"
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(
                JSON.stringify(
                  {
                    ...data,
                    plans: [plans[0], plans[1], cardio, plans[3], plans[4]],
                    names,
                    cardioV1to3,
                    cardioV4: plans[2],
                  },
                  null,
                  2,
                ),
              )
            }
          >
            <Download />
            Exportera JSON
          </a>
        </>
      )}
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
db.then((b) => {
  const req = b.transaction("state").objectStore("state").get("main");
  req.onsuccess = () => root.render(<App saved={req.result ?? initial} />);
  req.onerror = () =>
    root.render("Kunde inte läsa historiken. Ladda om sidan.");
}).catch(() => root.render("Tillåt lokal lagring för att öppna appen."));
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
