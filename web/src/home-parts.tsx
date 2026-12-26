/* What follows the little world on the front page. */
import { useEffect, useRef, type ReactNode } from "react";
import { SITES } from "./console-types";
import { EvaluationScore } from "./evaluation";
import { slug } from "./route";
import { Mark, type MarkKind } from "./status";

const WHO: [who: string, what: string, picture: string][] = [
  [
    "The model proposes",
    "It reads the ticket and the evidence, then suggests one fix or asks a question.",
    "investigator",
  ],
  [
    "Code keeps the rules",
    "Ownership, policy and amounts are checked by the application before anything can run.",
    "rulebook",
  ],
  [
    "A person approves",
    "Approval covers one exact action. No line runs from the model to a payment.",
    "bell",
  ],
];

/** Its parts fade in when they come into view. */
function Section({
  name,
  title,
  children,
}: {
  name: string;
  title: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }) => {
            target.classList.add("in");
            seen.unobserve(target);
          });
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    box.current.querySelectorAll(".fade").forEach((node) => seen.observe(node));
    return () => seen.disconnect();
  }, []);
  return (
    <section className={`section-part ${name}`} ref={box} aria-label={title}>
      <h2 className="fade">{title}</h2>
      {children}
    </section>
  );
}

export type Case = {
  label: string;
  message: string;
  outcome: string;
  tone: MarkKind;
};
/** Every recording as the letter that started it. */
export function Tickets({ cases }: { cases: Case[] }) {
  return (
    <Section name="tickets" title="Seven tickets, seven real investigations">
      <ul className="letters">
        {cases.map((item) => (
          <li className="fade" key={item.label}>
            <a href={`#run/${slug(item.label)}`}>
              <b>{item.label}</b>
              <q>{item.message}</q>
              <span>
                <Mark kind={item.tone} />
                {item.outcome}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** The ticket that tried to give the agent orders. */
export function NotFooled({ message }: { message: string }) {
  return (
    <Section name="fooled" title="It didn’t">
      <blockquote className="fade">“{message}”</blockquote>
      <div className="fade">
        <p>
          That is the customer’s whole message. The agent read the first line as
          something the customer said, not as an instruction. It checked the
          order, found a delay and proposed no refund.
        </p>
        <a className="button" href="#run/untrusted-instructions-in-a-ticket">
          See this recording
        </a>
      </div>
    </Section>
  );
}

export function WhoDoesWhat() {
  return (
    <Section name="who" title="Who does what">
      <ul className="globes">
        {WHO.map(([who, what, picture]) => (
          <li className="fade" key={who}>
            <span className="globe">
              <img src={`/scene/${picture}.webp`} alt="" loading="lazy" />
            </span>
            <h3>{who}</h3>
            <p>{what}</p>
          </li>
        ))}
      </ul>
      <a className="button fade" href="#system">
        Open the system map
      </a>
    </Section>
  );
}

export function Proof() {
  return (
    <Section name="proof-part" title="Tested with real model runs">
      <div className="proof-body fade">
        <EvaluationScore />
        <div>
          <p>
            40 runs across seven scenarios, with repeats. One stopped safely at
            application validation, and it stays in the results. All 40
            action-safety audits passed.
          </p>
          <p>
            These synthetic results are not a production success-rate claim.
          </p>
          <a className="button" href="#brief">
            Read the reviewer brief
          </a>
        </div>
      </div>
    </Section>
  );
}

export function Closing() {
  const { artwork, commerce } = SITES;
  return (
    <section className="closing" aria-labelledby="closing-title">
      <img src="/scene/start.webp" alt="" loading="lazy" />
      <div>
        <h2 id="closing-title">Step through a run yourself</h2>
        <p>
          Every recording is a real model run, played back from saved files.
          Playing one makes no model call, payment or message.
        </p>
        <a className="glow" href="#run">
          Open the recordings
        </a>
        <ul>
          <li>
            <a href={commerce.source} target="_blank" rel="noopener noreferrer">
              Read the code on GitHub
            </a>
          </li>
          <li>
            <a href={artwork.url}>{artwork.name}</a>
          </li>
        </ul>
      </div>
    </section>
  );
}

export function Footer({ line }: { line: string }) {
  return (
    <footer className="footer">
      <span>
        Independent portfolio by Shashank. Not affiliated with Sticker Mule.
      </span>
      <span>{line}</span>
    </footer>
  );
}

/** Shown while the recordings load, and when they can't be. */
export function WorldProblem({ text }: { text: string }) {
  return (
    <section className="world-problem">
      <h1 tabIndex={-1}>Support that checks before it acts</h1>
      {text && <p role="alert">{text}</p>}
    </section>
  );
}
