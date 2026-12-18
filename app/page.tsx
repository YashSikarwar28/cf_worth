"use client";
import { useRef, useState, useEffect, FormEvent } from "react";
import {
  Crown,
  Swords,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  ArrowLeftRight,
  Download,
  Share2,
  Copy,
  Link2,
  Moon,
  Sun,
  X,
  Check,
} from "lucide-react";
import { valid, Player, money, styles } from "../lib/scoring";
import { battle } from "../lib/battle";
import { Card, exportCards } from "./card";
import type { Standings } from "../lib/store";

function RankLine({
  handle,
  standings,
}: {
  handle: string;
  standings: Standings | null | undefined;
}) {
  if (!standings)
    return (
      <p className="rankline">
        {standings === null ? "CFWorth rank unavailable" : "Checking rank…"}
      </p>
    );
  const key = handle.toLowerCase();
  const rank = standings.ranks[key];
  if (!Number.isInteger(rank))
    return <p className="rankline">CFWorth rank unavailable</p>;
  const tourist = standings.ranks.tourist;
  const gap = Math.abs(rank - tourist);
  return (
    <p className="rankline">
      <strong>
        CFWorth #{rank} of {standings.total}
      </strong>{" "}
      checked profiles
      {key !== "tourist" && tourist && (
        <span>
          {gap} {gap === 1 ? "place" : "places"}{" "}
          {rank < tourist ? "ahead of" : "behind"} tourist (#{tourist})
        </span>
      )}
    </p>
  );
}

type Panel = "compare" | "about" | "share";
export default function Home() {
  const [players, setPlayers] = useState<Player[]>([]),
    [style, setStyle] = useState(styles[0]),
    [panel, setPanel] = useState<Panel>("about"),
    [dark, setDark] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const modal = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null),
    cards = useRef<HTMLDivElement>(null);
  const [board, setBoard] = useState<
    Pick<Player, "handle" | "worth" | "avatar">[]
  >([]);
  const [boardNote, setBoardNote] = useState("Loading rankings…");
  const [lastHandle, setLastHandle] = useState("");
  const [pending, setPending] = useState("");
  const seq = useRef(0);
  const [standings, setStandings] = useState<Standings | null>();
  const boardRequest = useRef(0);
  async function refreshBoard(ids: string[] = []) {
    const request = ++boardRequest.current;
    const query = new URLSearchParams();
    ids.forEach((id) => query.append("handle", id));
    try {
      const response = await fetch("/api/leaderboard?" + query);
      if (!response.ok) throw Error();
      const data = await response.json();
      if (request !== boardRequest.current) return;
      if (ids.length) setStandings(data.standings ?? null);
      setBoard(data.profiles);
      setBoardNote(data.shared ? "Checked profiles" : "Temporary rankings");
    } catch {
      if (request !== boardRequest.current) return;
      if (ids.length) setStandings(null);
      setBoardNote("Rankings unavailable");
    }
  }
  const pair = players.length === 2;
  const outcome = pair ? battle(players[0], players[1]) : null;
  const podiumSize = board.length >= 3 ? 3 : 0;
  const title =
    players.map((p) => p.handle + " " + money(p.worth)).join(" vs ") +
    " · CFWorth · For fun";
  function theme(on: boolean) {
    document.documentElement.classList.toggle("dark", on);
    setDark(on);
  }
  function restore() {
    const q = new URLSearchParams(location.search);
    const ids = q.getAll("handle").slice(0, 2);
    const token = ++seq.current;
    setPlayers([]);
    setStandings(undefined);
    setLastHandle(ids[0] || "");
    setPending(ids.join(" and "));
    setStyle(styles.find((v) => v === q.get("style")) || styles[0]);
    setError("");
    setNotice("");
    if (!ids.length) return;
    if (
      !ids.every((v) => valid.test(v)) ||
      new Set(ids.map((v) => v.toLowerCase())).size !== ids.length
    ) {
      setPending("");
      setError("Enter valid, distinct handles.");
      return;
    }
    Promise.all(
      ids.map(async (id) => {
        const r = await fetch("/api/profile?handle=" + encodeURIComponent(id));
        const body = await r.json();
        if (!r.ok) throw new Error(body.error);
        return body as Player;
      }),
    )
      .then((results) => {
        if (token === seq.current) setPlayers(results);
      })
      .catch((e) => {
        if (token === seq.current)
          setError(
            e instanceof SyntaxError || e instanceof TypeError
              ? "Could not reach the profile service. Please retry."
              : e.message,
          );
      })
      .finally(() => {
        if (token === seq.current) {
          setPending("");
          refreshBoard(ids);
        }
      });
  }
  useEffect(() => {
    restore();
    refreshBoard();
    theme(localStorage.getItem("theme") === "dark");
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function go(ids: string[], s = style, replace = false) {
    const q = new URLSearchParams();
    ids.forEach((v) => q.append("handle", v));
    if (ids.length) q.set("style", s);
    history[replace ? "replaceState" : "pushState"](
      {},
      "",
      location.pathname + (ids.length ? "?" + q : ""),
    );
    modal.current?.close();
    if (replace) {
      setStyle(s);
      return;
    }
    restore();
    if (!replace) {
      window.scrollTo(0, 0);
      if (!ids.length)
        requestAnimationFrame(() =>
          input.current?.focus({ preventScroll: true }),
        );
    }
  }
  function open(which: Panel) {
    setError("");
    setNotice("");
    setPanel(which);
    modal.current?.showModal();
    requestAnimationFrame(() =>
      modal.current
        ?.querySelector<HTMLInputElement>("input:placeholder-shown")
        ?.focus(),
    );
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ids = new FormData(e.currentTarget)
      .getAll("handle")
      .map((v) => String(v).trim().replace(/^@/, ""));
    if (!ids.every((h) => valid.test(h)))
      return setError(
        "Enter a handle using letters, numbers, dots, dashes or underscores.",
      );
    if (ids.length === 2 && ids[0].toLowerCase() === ids[1].toLowerCase())
      return setError("Choose two different handles.");
    go(ids);
  }
  async function send(action: string) {
    try {
      if (action === "link") {
        await navigator.clipboard.writeText(location.href);
        setNotice("Link copied");
        return;
      }
      if (action === "x") {
        window.open(
          "https://twitter.com/intent/tweet?text=" +
            encodeURIComponent(title + " " + location.href),
          "_blank",
          "noopener,noreferrer",
        );
        return;
      }
      if (action === "download") setNotice("Preparing PNG…");
      const blob = await exportCards(cards.current!);
      const name =
        "CFWorth-" + players.map((p) => p.handle).join("-vs-") + ".png";
      if (action === "download") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        setNotice("PNG prepared");
        return;
      }
      if (action === "copy") {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setNotice("Card copied");
        return;
      }
      const files = [new File([blob], name, { type: "image/png" })];
      if (navigator.canShare?.({ files }))
        await navigator.share({ files, title });
      else setNotice("Use Download to save the PNG and share it.");
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setNotice("Please try Download or copy the page address.");
    }
  }
  return (
    <>
      <main>
        <section className={"hero " + (players.length ? "result" : "")}>
          {pending ? (
            <div className="py-16" role="status">
              <div className="progress" aria-hidden="true" />{" "}
              <p>Checking {pending} on Codeforces…</p>
              <small>
                Large submission histories can take a little longer.
              </small>
              <button className="outline mt-5" onClick={() => go([])}>
                Back
              </button>
            </div>
          ) : !players.length ? (
            <>
              <h1>
                How much is your
                <br />
                <span>
                  Code<span className="forces">forces</span>
                </span>{" "}
                <em>worth?</em>
              </h1>
              <form
                className="lookup"
                onInput={() => setError("")}
                onSubmit={submit}
              >
                <span>@</span>
                <input
                  name="handle"
                  ref={input}
                  defaultValue={lastHandle}
                  placeholder="Enter Codeforces handle"
                  aria-label="Codeforces handle"
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="none"
                />
                <button className="primary">
                  Check worth <ArrowRight />
                </button>
              </form>
              {error && <p role="alert">{error}</p>}
            </>
          ) : (
            <>
              <div className={"showcase " + (pair ? "pair" : "")}>
                <div className="bar">
                  <button onClick={() => go(pair ? [players[0].handle] : [])}>
                    <ArrowLeft /> {pair ? "Back" : "Check another"}
                  </button>
                  <span>
                    Updated{" "}
                    {new Date(
                      Math.min(...players.map((p) => p.updated)),
                    ).toLocaleString()}
                  </span>
                </div>
                {outcome && (
                  <section
                    className="verdict"
                    aria-label="Battle results"
                    role="status"
                  >
                    <div>
                      <span>Codeforces rating</span>
                      <strong>{outcome.rating}</strong>
                    </div>
                    <div>
                      <span>CFWorth</span>
                      <strong>{outcome.worth}</strong>
                    </div>
                    <button onClick={() => open("compare")}>
                      <Swords size={17} />
                      Rematch
                    </button>
                  </section>
                )}
                <div className="cards" ref={cards}>
                  {players.map((p) => (
                    <div key={p.handle} className="ranked-card">
                      <RankLine handle={p.handle} standings={standings} />
                      <Card
                        player={p}
                        style={style}
                        position={standings?.ranks[p.handle.toLowerCase()]}
                      />
                    </div>
                  ))}
                </div>
                <div className="tabs">
                  {styles.map((s) => (
                    <button
                      key={s}
                      aria-pressed={s === style}
                      onClick={() =>
                        go(
                          players.map((p) => p.handle),
                          s,
                          true,
                        )
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="actions">
                  <button
                    className="primary"
                    disabled={standings === undefined}
                    onClick={() => open("share")}
                  >
                    <Share2 />
                    Share{pair ? " comparison" : ""}
                  </button>
                  <button
                    className="outline"
                    disabled={standings === undefined}
                    onClick={() => send("download")}
                  >
                    <Download />
                    Download
                  </button>
                  {!pair && (
                    <button
                      className="outline"
                      onClick={() =>
                        players[0].handle === "tourist"
                          ? open("compare")
                          : go([players[0].handle, "tourist"])
                      }
                    >
                      <ArrowLeftRight />
                      {players[0].handle === "tourist"
                        ? "Battle Mode"
                        : "Compare with tourist"}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          {players.map((p) => (
            <details
              className="mx-auto mt-4 max-w-xl px-4 text-sm"
              key={p.handle}
            >
              <summary className="cursor-pointer">
                {p.handle} · {p.solved} solved · {p.weeks}/12 active weeks
              </summary>
              <div className="distribution">
                {[
                  "Below 1200",
                  "1200–1599",
                  "1600–1999",
                  "2000+",
                  "Unrated",
                ].map((label, i) => {
                  const count = [...p.bins, p.unrated][i];
                  return (
                    <div key={label}>
                      <span>{label}</span>
                      <div>
                        <i
                          style={{
                            width: (100 * count) / Math.max(1, p.solved) + "%",
                          }}
                        />
                      </div>
                      <b>{count}</b>
                    </div>
                  );
                })}
                <a
                  href={"https://codeforces.com/profile/" + p.handle}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Codeforces <ArrowUpRight />
                </a>
              </div>
            </details>
          ))}
        </section>
        <section className="board">
          <div className="bar">
            <h2>
              Top 50 <span title={boardNote}>by worth</span>
            </h2>
            <button onClick={() => open("compare")}>
              <Swords size={19} />
              Battle Mode
            </button>
          </div>
          {podiumSize === 3 && (
            <div
              className="podium"
              aria-label="Top three by worth"
              role="group"
            >
              {board.slice(0, 3).map((p, i) => (
                <button
                  key={p.handle}
                  className="medalist"
                  onClick={() => go([p.handle])}
                  title={p.handle}
                  aria-label={`Rank ${i + 1}, ${p.handle}, ${money(p.worth)}`}
                >
                  {i === 0 && <Crown size={26} aria-hidden="true" />}
                  <img
                    alt=""
                    src={p.avatar}
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith("/icon.svg"))
                        e.currentTarget.src = "/icon.svg";
                    }}
                  />
                  <span>@{p.handle}</span>
                  <strong>{money(p.worth)}</strong>
                  <b>{i + 1}</b>
                </button>
              ))}
            </div>
          )}
          <div
            className="list"
            role="region"
            aria-label={
              podiumSize
                ? "Ranks 4 to 50 by worth"
                : "Checked profiles by worth"
            }
            tabIndex={0}
          >
            {!board.length && (
              <p className="p-6 text-center text-sm">
                {boardNote.startsWith("Loading") ||
                boardNote.includes("unavailable")
                  ? boardNote
                  : "Check a handle to start the leaderboard."}
              </p>
            )}
            {board.slice(podiumSize).map((p, i) => (
              <button
                key={p.handle}
                className="row"
                onClick={() => go([p.handle])}
              >
                <span>#{i + podiumSize + 1}</span>
                <img
                  alt=""
                  width="34"
                  height="34"
                  src={p.avatar}
                  loading="lazy"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith("/icon.svg"))
                      e.currentTarget.src = "/icon.svg";
                  }}
                />
                <b>{p.handle}</b>
                <strong>{money(p.worth)}</strong>
              </button>
            ))}
          </div>
        </section>
        <section className="challenge">
          <h2>
            Can you beat
            <br />
            <span>tourist?</span>
          </h2>
          <p>Compare your Codeforces worth with tourist’s.</p>
          <div className="actions">
            <button className="primary" onClick={() => go([])}>
              Check my worth <ArrowUp />
            </button>
            <button className="outline" onClick={() => open("about")}>
              How it works <ArrowUpRight />
            </button>
          </div>
        </section>
      </main>
      <footer>
        <div className="credit">
          <span>
            Developed by <b>Yash Sikarwar</b>
          </span>
          <a
            href="https://yash-sikarwar.vercel.app/"
            target="_blank"
            rel="noreferrer"
          >
            Portfolio <ArrowUpRight />
          </a>
          <a
            href="https://github.com/YashSikarwar28/cf_worth"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ArrowUpRight />
          </a>
        </div>
        <p>
          Just for fun. Your worth is a playful estimate based on public
          Codeforces stats.
          <br />
          Don’t take the dollar amount too seriously.
        </p>
        <div className="bar">
          <button className="logo" onClick={() => go([])}>
            <img src="/icon.svg" alt="" width="26" />
            CFWorth
          </button>
          <button
            aria-label="Toggle dark mode"
            onClick={() => {
              localStorage.setItem("theme", dark ? "light" : "dark");
              theme(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </footer>
      <dialog
        ref={modal}
        aria-labelledby="dialog-title"
        onClose={() => {
          setError("");
          setNotice("");
        }}
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
      >
        <div className="panel">
          <div className="bar">
            <h2 id="dialog-title">
              {panel === "about"
                ? "How it works"
                : panel === "share"
                  ? "Share your " + (pair ? "comparison" : "card")
                  : "Battle Mode"}
            </h2>
            <button aria-label="Close" onClick={() => modal.current?.close()}>
              <X />
            </button>
          </div>
          {panel === "about" ? (
            <>
              <p>
                We use public Codeforces data. The leaderboard includes checked
                profiles only. CFWorth ranks use the last saved worth across all
                checked handles, including those outside the top 50. Ties are
                ordered by handle. These positions are separate from global
                Codeforces rankings. Ratings scale to 4,000. Unique solves and
                rated contests use square roots up to 3,000 and 250
                respectively.
              </p>
              {[
                "Current rating|30",
                "Peak rating|15",
                "Unique problems solved|20",
                "Problem difficulty|15",
                "Contest participation|10",
                "Consistency|10",
              ].map((s) => (
                <div className="bar weight" key={s}>
                  {s.split("|")[0]}
                  <b>{s.split("|")[1]}%</b>
                </div>
              ))}
              <p>
                Difficulty averages rated solves from 800 to 2800, using at
                least 25 as the divisor. Consistency counts weeks with accepted
                submissions over 12 rolling weeks. Each percentage point adds
                $2,000, up to $200,000. Unrated accounts receive no rating
                points. This is for fun.
              </p>
            </>
          ) : panel === "compare" ? (
            <form
              onInput={() => setError("")}
              onSubmit={submit}
              key={players.map((p) => p.handle).join()}
            >
              <p>
                Enter two Codeforces handles. Higher current rating wins. We’ll
                compare worth separately.
              </p>
              {[0, 1].map((i) => (
                <input
                  key={i}
                  name="handle"
                  aria-label={"Handle " + (i + 1)}
                  placeholder={i ? "Second handle" : "First handle"}
                  defaultValue={players[i]?.handle}
                  autoCapitalize="none"
                  spellCheck={false}
                />
              ))}
              {error && <p role="alert">{error}</p>}
              <button className="primary">
                <Swords size={18} />
                Start battle
              </button>
            </form>
          ) : (
            <>
              <p>Shared links show the latest available scores.</p>
              {(
                [
                  ["copy", "Copy image", Copy],
                  ["link", "Copy link", Link2],
                  ["x", "Share text on X", ArrowUpRight],
                  ["native", "Share image", Share2],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  className="outline"
                  key={String(key)}
                  onClick={() => send(String(key))}
                >
                  <Icon />
                  {String(label)}
                </button>
              ))}
              {notice && <p role="status">{notice}</p>}
            </>
          )}
        </div>
      </dialog>
      {notice && (
        <div
          role="status"
          className="toast"
          onAnimationEnd={() => setNotice("")}
        >
          <Check />
          {notice}
        </div>
      )}
    </>
  );
}
