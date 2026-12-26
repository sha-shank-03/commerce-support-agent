/* The front page opens on a tiny planet under glass. Step inside, and it tells one recorded case. */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { chime } from "./chime";
import { isCalm } from "./motion";
import { MovementButton, useMovement } from "./movement";
import type { LittleWorld } from "./scene/little-world";
import type { Part } from "./tale";

/** "waiting" until the 3D scene has loaded, "flat" where there is none. */
type Look = "waiting" | "scene" | "flat";
/** The part being told, or null outside the glass. */
type At = number | null;

/** Software rendering would be far too slow, so it counts as having no 3D graphics. */
function has3d(): boolean {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    failIfMajorPerformanceCaveat: true,
  });
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

const smoothly = () => (isCalm() ? "auto" : "smooth");

function useScene(part: Part | null, stopped: boolean) {
  const host = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState<Look>(() => (has3d() ? "waiting" : "flat"));
  const [world, setWorld] = useState<LittleWorld | null>(null);
  const flat = look === "flat";
  useEffect(() => {
    const box = host.current;
    if (flat || !box) return;
    let gone = false,
      stop = () => {};
    import("./scene/little-world")
      .then(({ openWorld }) => openWorld(box, { still: isCalm() }))
      .then((opened) => {
        if (gone) return opened.stop();
        stop = opened.stop;
        setWorld(opened);
        setLook("scene");
      })
      // The tale is also told in pictures, so nothing is lost without the scene.
      .catch(() => !gone && setLook("flat"));
    return () => {
      gone = true;
      stop();
    };
  }, [flat]);
  useEffect(() => {
    world?.show({ place: part?.place ?? null, rung: part?.yes ?? false });
  }, [world, part]);
  useEffect(() => world?.hold(stopped), [world, stopped]);
  return { host, look };
}

/** Arrow keys turn the pages and Escape leaves, while the world is what the reader looks at. */
function useKeys(
  section: RefObject<HTMLElement | null>,
  inside: boolean,
  { next, back, leave }: Record<"next" | "back" | "leave", () => void>,
) {
  useEffect(() => {
    if (!inside) return;
    const onKey = (event: KeyboardEvent) => {
      const box = section.current?.getBoundingClientRect();
      if (!box || box.bottom < innerHeight / 2) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") back();
      if (event.key === "Escape") leave();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [section, inside, next, back, leave]);
}

/** Which part is being told, and the ways to move on. */
function useTale(parts: Part[]) {
  const [at, setAt] = useState<At>(null);
  const last = parts.length - 1;
  const go = useCallback(
    (to: At) => {
      if (to !== null && parts[to]?.yes) chime();
      setAt(to);
    },
    [parts],
  );
  const next = useCallback(
    () => go(at === null || at === last ? null : at + 1),
    [go, at, last],
  );
  const back = useCallback(() => go(at ? at - 1 : null), [go, at]);
  const leave = useCallback(() => go(null), [go]);
  return { at, go, next, back, leave };
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={down ? "M12 5v14M6 13l6 6 6-6" : "M19 12H5M11 6l-6 6 6 6"} />
    </svg>
  );
}

function PartWords({ part, on }: { part: Part; on: boolean }) {
  return (
    <li className={on ? "part-words on" : "part-words"}>
      <img
        src={`/scene/${part.yes ? "yes" : part.place}.webp`}
        alt=""
        loading="lazy"
      />
      <div>
        <h2>{part.title}</h2>
        <p>{part.words}</p>
        <p className="proof">
          <span>From the recording:</span> {part.proof}
        </p>
      </div>
    </li>
  );
}

const nextLabel = (parts: Part[], at: number) => {
  if (at === parts.length - 1) return "Back outside";
  return parts[at + 1]?.yes ? "Ring the bell" : "Next";
};

function Steps({
  parts,
  at,
  go,
  next,
  back,
}: {
  parts: Part[];
  at: number;
  go: (to: At) => void;
  next: () => void;
  back: () => void;
}) {
  // Ringing the bell belongs to the last stop, so it has no dot of its own.
  const stops = parts.filter((part) => !part.yes);
  const current = Math.min(at, stops.length - 1);
  return (
    <div className="steps">
      <button className="round" aria-label="Back" onClick={back}>
        <Arrow />
      </button>
      <ol className="dots">
        {stops.map((part, i) => (
          <li key={part.title}>
            <button
              aria-label={`Part ${i + 1} of ${stops.length}: ${part.title}`}
              aria-current={i === current ? "step" : undefined}
              onClick={() => go(i)}
            />
          </li>
        ))}
      </ol>
      <button className="glow" data-next onClick={next}>
        {nextLabel(parts, at)}
      </button>
    </div>
  );
}

/** Keeps the keyboard where the reader is: on "Next" inside, on "Step inside" outside. */
function useFocusMove(section: RefObject<HTMLElement | null>, inside: boolean) {
  const was = useRef(inside);
  useEffect(() => {
    if (was.current === inside) return;
    was.current = inside;
    section.current
      ?.querySelector<HTMLElement>(inside ? "[data-next]" : "[data-enter]")
      ?.focus({ preventScroll: true });
  }, [section, inside]);
}

function Title({ away, enter }: { away: boolean; enter: () => void }) {
  return (
    <div className="title" inert={away}>
      <h1 tabIndex={-1}>Support that checks before it acts</h1>
      <p>
        An AI agent looks into the customer’s problem, finds the evidence and
        proposes a fix. Nothing happens until a person approves.
      </p>
      <div className="ways">
        <button className="glow" data-enter onClick={enter}>
          Step inside
        </button>
        <a href="#run/a-damaged-delivery">See the full recording</a>
      </div>
    </div>
  );
}

/** On to what follows the little world. */
function Onward() {
  return (
    <button
      className="round below"
      aria-label="Go to the seven tickets"
      onClick={() =>
        document
          .querySelector(".tickets")
          ?.scrollIntoView({ behavior: smoothly() })
      }
    >
      <Arrow down />
    </button>
  );
}

export function World({ parts }: { parts: Part[] }) {
  const section = useRef<HTMLElement>(null);
  const tale = useRef<HTMLDivElement>(null);
  const { at, go, next, back, leave } = useTale(parts);
  const part = at === null ? null : (parts[at] ?? null);
  const movement = useMovement();
  const { host, look } = useScene(part, movement.stopped);
  const flat = look === "flat";
  // The 3D may still fail to load after the reader has stepped inside.
  const inside = !flat && part !== null;
  useKeys(section, inside, { next, back, leave });
  useFocusMove(section, inside);
  const enter = () => {
    // Without the scene the tale is further down the page, so go there instead.
    (flat ? tale : section).current?.scrollIntoView({ behavior: smoothly() });
    if (!flat) go(0);
  };
  return (
    <section
      className={`world ${look}${inside ? " inside" : ""}${movement.stopped ? " stopped" : ""}`}
      ref={section}
      aria-label="One recorded case, from the customer’s message to the approval"
    >
      <div className="sky" ref={host} aria-hidden="true" />
      <Title away={inside} enter={enter} />
      <p className="sr-only" role="status">
        {part && `${part.title}. ${part.words}`}
      </p>
      <div className="tale" ref={tale} inert={!inside && !flat}>
        <ol className="parts">
          {parts.map((item, i) => (
            <PartWords key={item.title} part={item} on={i === at} />
          ))}
        </ol>
        {at !== null && (
          <Steps parts={parts} at={at} go={go} next={next} back={back} />
        )}
      </div>
      {look === "scene" && <MovementButton {...movement} />}
      {!inside && <Onward />}
    </section>
  );
}
