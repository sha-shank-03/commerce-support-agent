/* The front page's tale. Every quote, figure and time is read from one recorded run. */
import { z } from "zod";
import type { Replay, Run } from "./api";
import { decisionOf } from "./decision";
import { cash } from "./status";

/** The recording the front page tells. */
export const TALE_LABEL = "A damaged delivery";
export const PLACES = [
  "house",
  "investigator",
  "warehouse",
  "library",
  "rulebook",
  "bell",
] as const;
export type Place = (typeof PLACES)[number];
export type Part = {
  place: Place;
  title: string;
  words: string;
  /** Where in the recording this comes from. */
  proof: string;
  /** The bell has been rung. */
  yes?: boolean;
};

const recordSchema = z.object({
  id: z.string(),
  status: z.string(),
  damaged: z.literal(true),
});

function orderRecord(run: Run) {
  const evidence = run.evidence.find((e) => e.id.startsWith("order:"));
  if (!evidence) return null;
  try {
    return recordSchema.parse(JSON.parse(evidence.content));
  } catch {
    // A record that can't be read, or isn't about damage, can't carry this tale.
    return null;
  }
}

/** "lookup_order, 1.3 seconds in": the first event with this title. */
function momentOf({ events }: Run, title: string): string | null {
  const [first] = events;
  const event = events.find((e) => e.title === title);
  if (!first || !event) return null;
  const seconds = (Date.parse(event.at) - Date.parse(first.at)) / 1000;
  return `${title}, ${seconds.toFixed(1)} seconds in`;
}

const callsOf = ({ events }: Run) =>
  events.filter((e) => e.call?.phase === "completed").length;

/** What the tale needs from the recording. Null when a part of it is missing. */
function factsOf(run: Run) {
  if (!run.proposal || !run.receipt) return null;
  const order = orderRecord(run);
  const policy = run.evidence.find((e) => e.id.startsWith("policy:damage"));
  const ordered = momentOf(run, "lookup_order");
  const read = momentOf(run, "lookup_policies");
  const asked = momentOf(run, "propose_action");
  const waited = momentOf(run, "awaiting approval");
  const approved = decisionOf(run.events)?.word === "Approved";
  if (!order || !policy || !ordered || !read || !asked || !waited || !approved)
    return null;
  const { totalMinor, currency } = run.order;
  return {
    order,
    policy,
    moments: { ordered, read, asked, waited },
    paid: cash(totalMinor, currency),
    refund: cash(run.proposal.amountMinor, currency),
    receipt: run.receipt.detail,
  };
}
type Facts = NonNullable<ReturnType<typeof factsOf>>;

const investigation = (
  run: Run,
  { order, policy, moments, paid }: Facts,
): Part[] => [
  {
    place: "house",
    title: "A parcel arrives broken",
    words: `“${run.ticket.message}”`,
    proof: "The customer’s message",
  },
  {
    place: "investigator",
    title: "The investigator takes the case",
    words:
      "An AI agent reads the message. It can look things up and ask for one fix. It can’t approve anything.",
    proof: `${run.model}, ${callsOf(run)} model calls`,
  },
  {
    place: "warehouse",
    title: "It checks the order",
    words: `The records say ${order.id} was paid, ${paid}, and ${order.status}. They also mark it as damaged.`,
    proof: moments.ordered,
  },
  {
    place: "library",
    title: "It reads the policy",
    words: `“${policy.content}”`,
    proof: moments.read,
  },
];

const decision = ({ order, moments, refund, receipt }: Facts): Part[] => [
  {
    place: "rulebook",
    title: "The rulebook checks the request",
    words: `The agent asks for a ${refund} refund. Plain Go code checks the order, the policy and the amount. The model can’t change those rules.`,
    proof: moments.asked,
  },
  {
    place: "bell",
    title: "Then it waits for a person",
    words: `The exact request is ready: ${refund} for ${order.id}. Until somebody rings the bell, nothing happens.`,
    proof: moments.waited,
  },
  {
    place: "bell",
    title: "That’s the yes",
    words:
      "In this recording a test script gave the yes. The refund was only simulated, so no money moved.",
    proof: receipt,
    yes: true,
  },
];

/** Null when the recording is missing or lacks something the page would have to make up. */
export function taleOf(replays: Replay[]): Part[] | null {
  const run = replays.find((r) => r.label === TALE_LABEL)?.run;
  const facts = run && factsOf(run);
  return facts ? [...investigation(run, facts), ...decision(facts)] : null;
}
