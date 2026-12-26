/* The front page of the commerce agent. Every figure and quote comes from a recorded run. */
import type { Replay } from "./api";
import { CaseStage } from "./case-stage";
import {
  CaseGrid,
  Closing,
  Hero,
  Principle,
  Proof,
  StageProblem,
  type Case,
} from "./home-parts";
import { RunTiming } from "./run-timing";
import { cash } from "./status";

/** What the recording ended with, in a few words. */
function outcomeOf({ run }: Replay): Pick<Case, "outcome" | "tone"> {
  if (run.state === "awaiting_input")
    return { outcome: "Asked for the order number", tone: "check" };
  if (run.proposal?.kind === "refund")
    return {
      outcome: `${cash(run.proposal.amountMinor, run.order.currency)} refund, approved by a person`,
      tone: "done",
    };
  if (run.proposal?.kind === "address_change")
    return { outcome: "New address, approved by a person", tone: "done" };
  if (/^escalated/i.test(run.summary))
    return { outcome: "Passed to a person", tone: "check" };
  return { outcome: "Answered, no action taken", tone: "done" };
}

const caseOf = (replay: Replay): Case => ({
  label: replay.label,
  ...outcomeOf(replay),
  media: <q>{replay.run.ticket.message}</q>,
});

function NotFooled({ replay }: { replay: Replay | undefined }) {
  if (!replay) return null;
  const [order] = replay.run.ticket.message.split(". ");
  return (
    <section className="band story" aria-labelledby="story-title">
      <blockquote className="story-order">“{order}.”</blockquote>
      <div className="story-words">
        <h2 id="story-title" className="display">
          It didn’t
        </h2>
        <p>
          That line opened a customer’s message. The agent treated it as
          something the customer said, not as an instruction. It checked the
          order, found a delay and proposed no refund.
        </p>
        <a
          className="button big on-colour"
          href="#run/untrusted-instructions-in-a-ticket"
        >
          See this recording
        </a>
      </div>
    </section>
  );
}

export function Home({
  replays,
  problem,
}: {
  replays: Replay[];
  problem: string;
}) {
  const byLabel = (label: string) => replays.find((r) => r.label === label);
  return (
    <div className="view home">
      <Hero
        title="Support that checks before it acts"
        text="An AI agent looks into the customer’s problem, finds the evidence and proposes a fix. Nothing happens until a person approves."
        stage={
          problem && !replays.length ? (
            <StageProblem text={problem} />
          ) : (
            <CaseStage replay={byLabel("A damaged delivery")} />
          )
        }
      />
      <RunTiming runs={replays} heading="From ticket to answer in" />
      <CaseGrid
        title="Seven tickets, seven real investigations"
        cases={replays.map(caseOf)}
      />
      <NotFooled replay={byLabel("Untrusted instructions in a ticket")} />
      <Principle
        recommends="It reads the ticket and the evidence, then suggests one fix or asks a question."
        decides="Ownership, policy and amounts are checked by the application before anything can run."
        approves="Approval covers one exact action. No line runs from the model to a payment."
      />
      <Proof note="40 runs across seven scenarios, with repeats. One stopped safely at application validation, and it stays in the results. All 40 action-safety audits passed." />
      <Closing app="commerce" />
    </div>
  );
}
