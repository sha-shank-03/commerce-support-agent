/* The front page's case, played back from a real recording. Each part appears when its event does. */
import { Pause, Play, RotateCcw, UserCheck } from "lucide-react";
import type { Replay, Run } from "./api";
import { usePlayback } from "./motion";
import { projectRun } from "./replay";
import { Mark, cash, decisionOf, type MarkKind } from "./status";

const EVENT_MS = 520;

function Step({
  kind,
  title,
  text,
}: {
  kind: MarkKind;
  title: string;
  text: string;
}) {
  return (
    <li className={kind}>
      <Mark kind={kind} />
      <div>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
    </li>
  );
}

function Gate({ run, source }: { run: Run; source: Run }) {
  const proposal = run.proposal;
  const decision = decisionOf(run.events);
  // The next wait is announced only once the recording has reached it.
  if (!proposal || !source.proposal)
    return <div className="gate waiting">Looking into it…</div>;
  return (
    <div className={`gate${decision ? " open" : ""}`}>
      <p>
        <span>Proposed {proposal.kind.replaceAll("_", " ")}</span>
        <strong>{cash(proposal.amountMinor, source.order.currency)}</strong>
      </p>
      <div className="gate-person" key={decision ? "decided" : "waiting"}>
        <UserCheck size={24} aria-hidden="true" />
        {decision ? `${decision.word} by a person` : "Waiting for a person"}
      </div>
    </div>
  );
}

export function CaseStage({ replay }: { replay: Replay | undefined }) {
  const source = replay?.run;
  const total = source?.events.length ?? 0;
  const { step, playing, ended, toggle } = usePlayback(total, EVENT_MS);
  const run = projectRun(source, step);
  if (!source || !run) return <div className="case-stage" aria-busy="true" />;
  const found = (prefix: string) =>
    run.evidence.some((e) => e.id.startsWith(prefix)) ? "done" : "empty";
  const Icon = playing ? Pause : ended ? RotateCcw : Play;
  return (
    <div className="case-stage">
      <blockquote className="bubble">
        <span>From an invented customer</span>
        {source.ticket.message}
      </blockquote>
      <ul className="steps">
        <Step
          kind={found("order:")}
          title="Order record"
          text="Is it really this customer’s order?"
        />
        <Step
          kind={found("policy:")}
          title="Refund policy"
          text="Does the policy allow it?"
        />
      </ul>
      <Gate run={run} source={source} />
      <div className={`outcome${run.receipt ? " shown" : ""}`}>
        <Mark kind={run.receipt ? "done" : "empty"} />
        {run.receipt
          ? "Simulated refund recorded. No money moved."
          : "Nothing has happened yet"}
      </div>
      <div className="stage-controls">
        <button onClick={toggle}>
          <Icon size={17} aria-hidden="true" />
          {playing ? "Pause" : ended ? "Play again" : "Play"}
        </button>
        <span
          className="stage-progress"
          role="progressbar"
          aria-label="Recording"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={step}
        >
          <i style={{ transform: `scaleX(${total ? step / total : 0})` }} />
        </span>
      </div>
    </div>
  );
}
