"use client";
import { useRef, useState, useEffect, FormEvent } from "react";
import {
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
import { board, profile, Player, money, styles } from "./demo";
import { Card, exportCards } from "./card";
const valid = /^[A-Za-z0-9_.-]{1,24}$/;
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
  const pair = players.length === 2;
  const title =
    players.map((p) => p.handle + " " + money(p.worth)).join(" vs ") +
    " · CFWorth demo";
  function theme(on: boolean) {
    document.documentElement.classList.toggle("dark", on);
    setDark(on);
  }
  function restore() {
    const q = new URLSearchParams(location.search);
    const ids = q.getAll("handle").slice(0, 2);
    setPlayers(ids.every((s) => valid.test(s)) ? ids.map(profile) : []);
    setStyle(styles.find((v) => v === q.get("style")) || styles[0]);
    setError("");
    setNotice("");
  }
  useEffect(() => {
    restore();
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
          "https://twitter.com/intent/tweet?text=" + encodeURIComponent(title),
          "_blank",
          "noopener,noreferrer",
        );
        return;
      }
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
          {!players.length ? (
            <>
              <h1>
                How much is your
                <br />
                <span>Codeforces</span> <em>worth?</em>
              </h1>
              <form className="lookup" onSubmit={submit}>
                <span>@</span>
                <input
                  name="handle"
                  ref={input}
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
                  <span>Sample data</span>
                </div>
                <div className="cards" ref={cards}>
                  {players.map((p) => (
                    <Card key={p.handle} player={p} style={style} />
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
                  <button className="primary" onClick={() => open("share")}>
                    <Share2 />
                    Share{pair ? " comparison" : ""}
                  </button>
                  <button className="outline" onClick={() => send("download")}>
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
                        ? "Compare handles"
                        : "Compare with tourist"}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          <small>Frontend preview · Sample data only</small>
        </section>
        <section className="board">
          <div className="bar">
            <h2>
              Top 50 <span>by worth</span>
            </h2>
            <button onClick={() => open("compare")}>
              <ArrowLeftRight />
              Compare
            </button>
          </div>
          <div
            className="list"
            role="region"
            aria-label="Top 50 sample profiles by worth"
            tabIndex={0}
          >
            {board.map((p, i) => (
              <button
                key={p.handle}
                className="row"
                onClick={() => go([p.handle])}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                <img alt="" width="34" height="34" src={p.avatar} />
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
            href="https://github.com/YashSikarwar28"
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
                  : "Compare handles"}
            </h2>
            <button aria-label="Close" onClick={() => modal.current?.close()}>
              <X />
            </button>
          </div>
          {panel === "about" ? (
            <>
              <p>
                Try any handle to preview a sample card. Live Codeforces lookups
                are coming later. The leaderboard and amounts here are examples.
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
                These are the planned weights. The dollar value is for fun, not
                an appraisal of your skills.
              </p>
            </>
          ) : panel === "compare" ? (
            <form onSubmit={submit} key={players.map((p) => p.handle).join()}>
              <p>Compare two sample profiles.</p>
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
                <ArrowLeftRight />
                Compare
              </button>
            </form>
          ) : (
            <>
              <p>Sample data · Preview links require site access.</p>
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
