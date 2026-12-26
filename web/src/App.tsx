import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Layers3,
  LockKeyhole,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  changeRun,
  getRun,
  getRuns,
  loadReplays,
  request,
  startRun,
  tickets,
  type Replay,
  type Run,
  type Ticket,
} from "./api";
import { ReviewerBrief } from "./brief";
import { decisionOf } from "./decision";
import { Header, PageTitle, useFreshPage } from "./header";
import { Home } from "./home";
import { Footer } from "./home-parts";
import { useSlider, useStrip } from "./motion";
import { projectRun } from "./replay";
import { slug, useRoute } from "./route";
import { Playback, RunOverview } from "./run-parts";
import { DecisionBadge, Mark, cash, markFor } from "./status";
import { SystemMap } from "./system-map";
import { TracePanel } from "./trace-panel";
const liveAvailable =
  import.meta.env.DEV || import.meta.env.VITE_LIVE_AVAILABLE === "true";

export default function App() {
  const { route, noteItem } = useRoute();
  const { view, item } = route;
  useFreshPage("commerce", view);
  const authEpoch = useRef(0);
  const [mode, setMode] = useState<"replay" | "live">("replay"),
    [replays, setReplays] = useState<Replay[]>([]),
    [selected, setSelected] = useState(0),
    [liveTickets, setTickets] = useState<Ticket[]>([]),
    [run, setRun] = useState<Run | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [token, setToken] = useState(""),
    [authenticated, setAuthenticated] = useState(false),
    [clarify, setClarify] = useState(""),
    [step, setStep] = useState(999);
  useEffect(() => {
    loadReplays()
      .then(setReplays)
      .catch(() =>
        setError("Recorded demos could not be loaded. Please refresh."),
      );
  }, []);
  // An address such as #run/a-damaged-delivery opens that recording.
  useEffect(() => {
    const index = replays.findIndex((r) => slug(r.label) === item);
    if (index < 0) return;
    setMode("replay");
    setSelected(index);
    setStep(999);
  }, [item, replays]);
  const modes = useSlider<HTMLDivElement>(`${view} ${mode}`);
  const strip = useStrip<HTMLDivElement>(`${view} ${mode} ${selected}`);
  const sourceRun = mode === "replay" ? replays[selected]?.run : run;
  const current = mode === "replay" ? projectRun(sourceRun, step) : run;
  const replay = mode === "replay" ? replays[selected] : null;
  useEffect(() => {
    if (mode !== "live" || !liveAvailable) return;
    let active = true;
    const epoch = authEpoch.current;
    Promise.all([tickets(), getRuns()])
      .then(([items, history]) => {
        if (!active || epoch !== authEpoch.current) return;
        setTickets(items);
        setAuthenticated(true);
        setRun(
          history.sort(
            (a, b) => b.events[0]?.at.localeCompare(a.events[0]?.at || "") || 0,
          )[0] || null,
        );
      })
      .catch(() => {
        if (active && epoch === authEpoch.current) setAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, [mode]);
  useEffect(() => {
    if (mode !== "live" || run?.state !== "running") return;
    let active = true,
      pending = false;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !pending) {
        pending = true;
        getRun(run.id)
          .then((value) => {
            if (active) setRun(value);
          })
          .catch((e) => {
            if (active) setError(e.message);
          })
          .finally(() => {
            pending = false;
          });
      }
    }, 1500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [mode, run?.id, run?.state]);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }
  async function login() {
    authEpoch.current += 1;
    await request("/session", { token });
    setToken("");
    setTickets(await tickets());
    setAuthenticated(true);
  }
  const events = current?.events || [];
  return (
    <div className={`shell on-${view}`}>
      <Header app="commerce" view={view} />
      <main id="content" tabIndex={-1}>
        {view === "home" && <Home replays={replays} problem={error} />}
        {view === "run" && (
          <div className="view">
            <PageTitle
              title="Commerce support agent"
              text={
                mode === "replay"
                  ? "Real runs, recorded. Browsing them makes no model calls."
                  : "Synthetic data only. Runs are limited and metered."
              }
            >
              <div
                className="slider"
                role="tablist"
                aria-label="Execution mode"
                ref={modes}
              >
                <button
                  role="tab"
                  aria-selected={mode === "replay"}
                  onClick={() => {
                    setMode("replay");
                    setSelected(0);
                    setStep(999);
                    setError("");
                  }}
                >
                  <Play size={13} />
                  Recorded runs
                </button>
                <button
                  role="tab"
                  aria-selected={mode === "live"}
                  onClick={() => {
                    setMode("live");
                    noteItem("");
                    setSelected(0);
                    setStep(999);
                  }}
                >
                  <LockKeyhole size={13} />
                  Invited live access
                </button>
              </div>
            </PageTitle>
            <RunOverview
              app="commerce"
              run={current}
              replay={mode === "replay"}
            />
            {error && (
              <div className="banner" role="alert">
                {error}
              </div>
            )}
            {mode === "live" && !liveAvailable ? (
              <section className="panel login">
                <LockKeyhole size={25} />
                <h2>Live hosting is not enabled yet.</h2>
                <p>
                  The recorded investigations are genuine and fully interactive.
                  Hosted live execution is pending release checks; the local
                  invited workflow has been verified.
                </p>
                <button onClick={() => setMode("replay")}>
                  Explore recorded runs
                </button>
              </section>
            ) : mode === "live" && !authenticated ? (
              <form
                className="panel login"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action(login);
                }}
              >
                <LockKeyhole size={25} />
                <h2>Your invitation to investigate.</h2>
                <p>
                  Live access is invite-only to keep this public demonstration
                  safe and inexpensive. Your invitation includes up to five
                  runs. No real payments or customer messages are connected.
                </p>
                <label htmlFor="invite">Invitation token</label>
                <input
                  id="invite"
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
                <button className="primary" disabled={busy}>
                  Open live workspace <ChevronRight size={14} />
                </button>
              </form>
            ) : (
              <div className="workspace">
                <aside className="panel">
                  <div className="panelhead">
                    <h2>
                      {mode === "replay" ? "Recorded cases" : "Synthetic inbox"}
                    </h2>
                  </div>
                  <div className="scenarios" ref={strip}>
                    {(mode === "replay"
                      ? replays.map((r) => r.run.ticket)
                      : liveTickets
                    ).map((ticket, i) => (
                      <button
                        key={ticket.id + i}
                        aria-pressed={selected === i}
                        className={
                          "scenario " + (selected === i ? "active" : "")
                        }
                        onClick={() => {
                          setSelected(i);
                          setStep(999);
                          if (mode === "live") setRun(null);
                          else noteItem(ticket.subject);
                        }}
                      >
                        <Mark
                          kind={
                            selected === i && current
                              ? markFor(current.state)
                              : "empty"
                          }
                        />
                        <span>Case {i + 1}</span>
                        <strong>{ticket.subject}</strong>
                        <small>{ticket.scenario.replaceAll("_", " ")}</small>
                      </button>
                    ))}
                  </div>
                  {mode === "replay" && !replays.length && (
                    <div className="nothing">
                      The first verified provider recordings are being prepared.
                      No synthetic output is presented as a live run.
                    </div>
                  )}
                  <div className="footnote">
                    <ShieldCheck size={13} /> Every case uses invented customers
                    and demonstration policies.
                  </div>
                </aside>
                <section className="panel stage" aria-label="Investigation">
                  <div className="panelhead row">
                    <h2>Investigation</h2>
                    <span className={"pill " + (current?.state || "")}>
                      {current?.state.replaceAll("_", " ") ||
                        "Ready to inspect"}
                    </span>
                  </div>
                  <div className="panelbody">
                    {mode === "live" && !run && liveTickets[selected] ? (
                      <>
                        <h2>{liveTickets[selected].subject}</h2>
                        <p className="message">
                          {liveTickets[selected].message}
                        </p>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() =>
                            void action(async () =>
                              setRun(await startRun(liveTickets[selected].id)),
                            )
                          }
                        >
                          <Sparkles size={14} />
                          Start investigation
                        </button>
                      </>
                    ) : current ? (
                      <>
                        {mode === "replay" && sourceRun && (
                          <Playback
                            id={sourceRun.id}
                            step={step}
                            setStep={setStep}
                            total={sourceRun.events.length}
                          />
                        )}
                        <h2>{current.ticket.subject}</h2>
                        <div className="letter">
                          <span>From an invented customer</span>
                          <p>{current.ticket.message}</p>
                        </div>
                        {mode === "live" ||
                        step >= (sourceRun?.events.length || 0) ? (
                          <>
                            <div className="metadata">
                              <div>
                                <span>Order</span>
                                <strong className="id">
                                  {current.order.id || "Not provided"}
                                </strong>
                              </div>
                              <div>
                                <span>Paid amount</span>
                                <strong>
                                  {cash(
                                    current.order.totalMinor,
                                    current.order.currency,
                                  )}
                                </strong>
                              </div>
                              <div>
                                <span>Order state</span>
                                <strong>{current.order.status}</strong>
                              </div>
                            </div>
                          </>
                        ) : (
                          <p className="historical-snapshot">
                            Order values are a final snapshot. They appear at
                            the end of this historical recording; retrieved
                            evidence is revealed below as events progress.
                          </p>
                        )}
                        <h3 className="section">What it looked up</h3>
                        {current.evidence.map((e) => (
                          <details className="evidence" key={e.id}>
                            <summary>
                              {e.title}{" "}
                              <span className="quiet">
                                version {e.version.replace(/^v/, "")}
                              </span>
                            </summary>
                            <p>{e.content}</p>
                            <code>{e.id}</code>
                          </details>
                        ))}
                        {current.summary && (
                          <div className="result">
                            <h3>What the agent recommends</h3>
                            <p>{current.summary}</p>
                          </div>
                        )}
                        {current.proposal && (
                          <div
                            className={
                              "approval" +
                              (current.state === "awaiting_approval"
                                ? ""
                                : " settled")
                            }
                          >
                            <div className="row">
                              <h3>The exact action to approve</h3>
                              <span className="pill warning">
                                {current.proposal.kind.replaceAll("_", " ")}
                              </span>
                            </div>
                            <p>{current.proposal.reason}</p>
                            {current.proposal.amountMinor > 0 && (
                              <strong className="amount">
                                {cash(
                                  current.proposal.amountMinor,
                                  current.order.currency,
                                )}
                              </strong>
                            )}
                            {current.proposal.address && (
                              <p>{current.proposal.address}</p>
                            )}
                            <p className="mono">
                              Digest: {current.proposal.digest.slice(0, 24)}…
                            </p>
                            {mode === "live" &&
                            current.state === "awaiting_approval" ? (
                              <div className="actions">
                                <button
                                  className="primary"
                                  disabled={busy}
                                  onClick={() =>
                                    void action(async () =>
                                      setRun(
                                        await changeRun(
                                          "approve",
                                          current.id,
                                          "",
                                          current.proposal!.digest,
                                        ),
                                      ),
                                    )
                                  }
                                >
                                  <Check size={14} />
                                  Approve simulated action
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    void action(async () =>
                                      setRun(
                                        await changeRun(
                                          "reject",
                                          current.id,
                                          "",
                                          current.proposal!.digest,
                                        ),
                                      ),
                                    )
                                  }
                                >
                                  <X size={14} />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <p className="quiet">
                                {mode === "replay"
                                  ? "Recorded decision. This view cannot execute actions."
                                  : "Approval already resolved."}
                              </p>
                            )}
                            <DecisionBadge
                              key={current.id}
                              decision={decisionOf(current.events)}
                              recorded={mode === "replay"}
                            />
                          </div>
                        )}
                        {current.receipt && (
                          <div className="result receipt">
                            <h3>Action receipt</h3>
                            <p>{current.receipt.detail}</p>
                            <div className="mono">{current.receipt.id}</div>
                          </div>
                        )}
                        {current.state === "running" && (
                          <div className="loading" role="status">
                            {mode === "replay"
                              ? "Recorded investigation. Press play or step forward to see what happens next."
                              : "Investigating evidence…"}
                            {mode === "live" && <progress />}
                          </div>
                        )}
                        {mode === "live" &&
                          current.state === "awaiting_input" && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void action(async () => {
                                  setRun(
                                    await changeRun(
                                      "clarify",
                                      current.id,
                                      clarify,
                                    ),
                                  );
                                  setClarify("");
                                });
                              }}
                            >
                              <label htmlFor="clarify">
                                Reviewer clarification
                              </label>
                              <textarea
                                id="clarify"
                                value={clarify}
                                onChange={(e) => setClarify(e.target.value)}
                                required
                              />
                              <button className="primary" disabled={busy}>
                                Continue investigation
                              </button>
                            </form>
                          )}
                        {current.error && (
                          <p className="message" role="alert">
                            {current.error}
                          </p>
                        )}
                        {mode === "live" && (
                          <div className="actions">
                            {current.state === "failed" && (
                              <button
                                onClick={() =>
                                  void action(async () =>
                                    setRun(
                                      await changeRun("resume", current.id),
                                    ),
                                  )
                                }
                                disabled={busy}
                              >
                                <RefreshCw size={13} />
                                Retry explicitly
                              </button>
                            )}
                            {!["completed", "cancelled"].includes(
                              current.state,
                            ) && (
                              <button
                                className="danger"
                                onClick={() =>
                                  void action(async () =>
                                    setRun(
                                      await changeRun("cancel", current.id),
                                    ),
                                  )
                                }
                                disabled={busy}
                              >
                                Cancel run
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="nothing">
                        <Layers3 size={30} />
                        <p>
                          Select a verified case to explore its evidence and
                          decisions.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
                <TracePanel
                  run={sourceRun}
                  events={events}
                  atEnd={
                    mode === "live" || step >= (sourceRun?.events.length || 0)
                  }
                  provenance={replay}
                />
              </div>
            )}
          </div>
        )}
        {view === "system" && <SystemMap app="commerce" run={current} />}
        {view === "brief" && <ReviewerBrief app="commerce" />}
      </main>
      <Footer line="Read-only evidence, a person approves, then a simulated receipt" />
    </div>
  );
}
