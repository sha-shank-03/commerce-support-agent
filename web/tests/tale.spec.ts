import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Replay } from "../src/api";
import { decisionOf } from "../src/decision";
import { PLACES, taleOf } from "../src/tale";

const recording = (file: string, label: string): Replay => ({
  ...JSON.parse(readFileSync(`public/replays/${file}.json`, "utf8")),
  label,
});
const damage = recording("damage", "A damaged delivery");
const part = (n: number) => taleOf([damage])![n]!;

test("the tale visits every place in order and ends at the bell", () => {
  const places = taleOf([damage])!.map(({ place }) => place);
  expect(places).toEqual([...PLACES, "bell"]);
});

test("the customer and the policy are quoted word for word", () => {
  expect(part(0).words).toBe(`“${damage.run.ticket.message}”`);
  const policy = damage.run.evidence.find((e) => e.id === "policy:damage:v1")!;
  expect(part(3).words).toBe(`“${policy.content}”`);
  expect(part(3).proof).toBe("lookup_policies, 1.4 seconds in");
});

test("the order, the refund and the waiting come from the recording", () => {
  expect(part(1).proof).toBe("gpt-5.6-luna, 5 model calls");
  expect(part(2).words).toContain("order-1043 was paid, $48.00");
  expect(part(2).words).toContain("damaged");
  expect(part(2).proof).toBe("lookup_order, 1.3 seconds in");
  expect(part(4).words).toContain("$48.00 refund");
  expect(part(4).proof).toBe("propose_action, 5.5 seconds in");
  expect(part(5).proof).toBe("awaiting approval, 6.7 seconds in");
});

test("the last part says who really gave the yes, and that no money moved", () => {
  expect(part(6).yes).toBe(true);
  expect(part(6).words).toContain("a test script gave the yes");
  expect(part(6).words).toContain("no money moved");
  expect(part(6).proof).toBe(damage.run.receipt!.detail);
});

test("there is no tale when the recording lacks something it would have to make up", () => {
  const without = (run: Partial<Replay["run"]>): Replay[] => [
    { ...damage, run: { ...damage.run, ...run } },
  ];
  expect(taleOf([])).toBeNull();
  expect(taleOf(without({ evidence: [] }))).toBeNull();
  expect(taleOf(without({ proposal: null }))).toBeNull();
  expect(taleOf(without({ receipt: null }))).toBeNull();
  const unanswered = damage.run.events.filter((e) => e.kind !== "approval");
  expect(taleOf(without({ events: unanswered }))).toBeNull();
});

test("a record that says the order is not damaged tells no tale of damage", () => {
  const evidence = damage.run.evidence.map((e) => ({
    ...e,
    content: e.content.replace('"damaged":true', '"damaged":false'),
  }));
  expect(taleOf([{ ...damage, run: { ...damage.run, evidence } }])).toBeNull();
});

test("a rejection is never read as an approval", () => {
  const event = { kind: "approval", title: "Human decision recorded", at: "" };
  expect(decisionOf([{ ...event, detail: "approve" }])?.word).toBe("Approved");
  expect(decisionOf([{ ...event, detail: "reject" }])?.word).toBe("Rejected");
  expect(decisionOf([])).toBeNull();
});
