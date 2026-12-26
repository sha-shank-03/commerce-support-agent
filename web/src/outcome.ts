/* What a recording ended with, in a few words. */
import type { Replay } from "./api";
import type { Case } from "./home-parts";
import { cash } from "./status";

export function outcomeOf({ run }: Replay): Pick<Case, "outcome" | "tone"> {
  if (run.state === "awaiting_input")
    return { outcome: "Asked for the order number", tone: "check" };
  if (run.proposal?.kind === "refund")
    return {
      outcome: `${cash(run.proposal.amountMinor, run.order.currency)} refund, approved in the test`,
      tone: "done",
    };
  if (run.proposal?.kind === "address_change")
    return { outcome: "New address, approved in the test", tone: "done" };
  if (/^escalated/i.test(run.summary))
    return { outcome: "Passed to a person", tone: "check" };
  return { outcome: "Answered, no action taken", tone: "done" };
}
