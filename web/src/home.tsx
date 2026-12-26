/* The front page of the commerce agent. Every figure and quote comes from a recorded run. */
import { useMemo } from "react";
import type { Replay } from "./api";
import {
  Closing,
  NotFooled,
  Proof,
  Tickets,
  WhoDoesWhat,
  WorldProblem,
  type Case,
} from "./home-parts";
import { outcomeOf } from "./outcome";
import { taleOf } from "./tale";
import { World } from "./world";

const FOOLING = "Untrusted instructions in a ticket";

const caseOf = (replay: Replay): Case => ({
  label: replay.label,
  message: replay.run.ticket.message,
  ...outcomeOf(replay),
});

export function Home({
  replays,
  problem,
}: {
  replays: Replay[];
  problem: string;
}) {
  const parts = useMemo(() => taleOf(replays), [replays]);
  if (!parts)
    return (
      <WorldProblem
        text={
          problem || (replays.length ? "The sample recording is missing." : "")
        }
      />
    );
  const fooling = replays.find((r) => r.label === FOOLING);
  const message = fooling?.run.ticket.message;
  return (
    <div className="home">
      <World parts={parts} />
      <Tickets cases={replays.map(caseOf)} />
      {message && <NotFooled message={message} />}
      <WhoDoesWhat />
      <Proof />
      <Closing />
    </div>
  );
}
