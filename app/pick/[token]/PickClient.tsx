"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type RosterEntry = {
  id: string;
  name: string | null; // null while session still active
  pickedNumber: number | null;
  isYou: boolean;
};

type State = {
  memberName: string;
  pickedNumber: number | null;
  pickedAt?: string | null;
  group: { name: string; totalSlots: number; pickingOpen: boolean; showMembers: boolean; };
  sessionEnded: boolean;
  takenNumbers: number[];
  roster: RosterEntry[] | null;
};

export function PickClient({
  token,
  initial,
}: {
  token: string;
  initial: {
    memberName: string;
    pickedNumber: number | null;
    group: { name: string; totalSlots: number; pickingOpen: boolean; showMembers: boolean; };
  };
}) {
  const [state, setState] = useState<State>({
    memberName: initial.memberName,
    pickedNumber: initial.pickedNumber,
    group: initial.group,
    sessionEnded: !initial.group.pickingOpen,
    takenNumbers: [],
    roster: null,
  });
  const [rolling, setRolling] = useState<null | {
    phase: "spinning" | "landed";
    target: number | null;
  }>(null);
  const [message, setMessage] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/pick/${token}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setState({
      memberName: data.memberName,
      pickedNumber: data.pickedNumber,
      pickedAt: data.pickedAt,
      group: data.group,
      sessionEnded: data.sessionEnded,
      takenNumbers: data.takenNumbers,
      roster: data.roster,
    });
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Poll while we might still need updates (either waiting to pick, or waiting
  // for the session to end so names reveal).
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    const needPoll = state.pickedNumber === null || !state.sessionEnded;
    if (needPoll) pollRef.current = setInterval(refresh, 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [state.pickedNumber, state.sessionEnded, refresh]);

  async function pickRandom() {
    setMessage(null);
    setRolling({ phase: "spinning", target: null });
    const res = await fetch(`/api/pick/${token}/random`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setRolling(null);
      setMessage({
        kind: "err",
        text: body.error || "Could not draw a number.",
      });
      await refresh();
      return;
    }
    setRolling({ phase: "spinning", target: body.pickedNumber });
  }

  function onLanded() {
    setRolling((r) => (r ? { ...r, phase: "landed" } : r));
  }

  async function closeRoll() {
    setRolling(null);
    await refresh();
  }

  // ==================================================================
  //  Render
  // ==================================================================

  // Already picked
  if (state.pickedNumber !== null) {
    return (
      <Shell groupName={state.group.name} memberName={state.memberName}>
        <ResultCard
          number={state.pickedNumber}
          memberName={state.memberName}
        />
        {state.group.showMembers && (
          <RosterCard
            roster={state.roster ?? []}
            sessionEnded={state.sessionEnded}
            totalMembers={(state.roster ?? []).length}
          />
        )}
      </Shell>
    );
  }

  // Waiting for picking to open
  if (!state.group.pickingOpen) {
    return (
      <Shell groupName={state.group.name} memberName={state.memberName}>
        <div className="card text-center py-10">
          <div className="mx-auto w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center text-xl">
            ⏳
          </div>
          <h2 className="mt-4 text-xl font-semibold tracking-tight">
            Waiting for the session to start
          </h2>
          <p className="mt-2 text-sm text-neutral-600 max-w-sm mx-auto">
            Your admin hasn&apos;t opened picking yet. Keep this page open —
            it will update automatically.
          </p>
        </div>
      </Shell>
    );
  }

  // Picking open → draw-only UI (no manual grid).
  const taken = state.takenNumbers.length;
  const availableCount = Math.max(0, state.group.totalSlots - taken);

  return (
    <Shell groupName={state.group.name} memberName={state.memberName}>
      <div className="card text-center py-10">
        <span className="pill-accent">Session is live</span>

        <h2 className="mt-5 text-2xl sm:text-3xl font-semibold tracking-tight">
          Ready to draw your turn?
        </h2>
        <p className="mt-2 text-sm text-neutral-600 max-w-sm mx-auto">
          Tap below and a random turn number between{" "}
          <span className="kbd">1</span> and{" "}
          <span className="kbd">{state.group.totalSlots}</span> will be drawn
          for you. It&apos;s locked in instantly and can&apos;t be changed.
        </p>

        {message && (
          <div
            className={
              "mt-6 mx-auto max-w-sm text-sm rounded-lg px-3 py-2 " +
              (message.kind === "ok"
                ? "bg-accent-soft text-accent-dark"
                : "bg-red-50 text-red-800 border border-red-200")
            }
            role="status"
          >
            {message.text}
          </div>
        )}

        <button
          type="button"
          onClick={pickRandom}
          disabled={!!rolling || availableCount === 0}
          className="btn-primary mt-7 px-8 text-base w-full sm:w-auto"
        >
          🎲 Draw my number
        </button>

        <p className="mt-4 text-xs text-neutral-500">
          <span className="kbd">{availableCount}</span> of{" "}
          <span className="kbd">{state.group.totalSlots}</span> number
          {state.group.totalSlots === 1 ? "" : "s"} still available
        </p>
      </div>

      <div className="mt-4 card bg-neutral-50 border-neutral-200">
        <p className="text-xs text-neutral-600 leading-relaxed">
          <span className="font-semibold text-neutral-800">Why a draw?</span>{" "}
          Drawing keeps things fair — no-one can pick a preferred slot, and two
          people can never end up with the same number. Your admin reveals who
          got what when they end the session.
        </p>
      </div>

      {rolling && (
        <RollModal
          totalSlots={state.group.totalSlots}
          target={rolling.target}
          phase={rolling.phase}
          memberName={state.memberName}
          onLanded={onLanded}
          onClose={closeRoll}
        />
      )}
    </Shell>
  );
}

function ResultCard({
  number,
  memberName,
}: {
  number: number;
  memberName: string;
}) {
  return (
    <div className="card text-center py-10">
      <span className="pill-accent">Your turn number</span>
      <div className="mt-4 flex items-center justify-center">
        <div className="font-mono tabular-nums text-[96px] sm:text-[128px] leading-none font-semibold text-neutral-950">
          #{number}
        </div>
      </div>
      <p className="mt-3 text-sm text-neutral-600">
        <span className="font-semibold text-neutral-900">{memberName}</span>,
        this is locked in and cannot be changed.
      </p>
    </div>
  );
}

function RosterCard({
  roster,
  sessionEnded,
  totalMembers,
}: {
  roster: RosterEntry[];
  sessionEnded: boolean;
  totalMembers: number;
}) {
  const sorted = roster
    .slice()
    .sort(
      (a, b) => (a.pickedNumber ?? Infinity) - (b.pickedNumber ?? Infinity)
    );

  return (
    <div className="card mt-4 p-0 overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-2">
        <h2 className="font-semibold">Results</h2>
        {sessionEnded ? (
          <span className="pill-accent">Revealed</span>
        ) : (
          <span className="pill-warn">Names hidden</span>
        )}
      </div>

      {!sessionEnded && (
        <p className="px-5 sm:px-6 pt-4 text-xs text-neutral-600">
          Everyone&apos;s number shows below, but other members&apos; names stay
          hidden until the admin ends the session.
        </p>
      )}

      <ul className="divide-y divide-neutral-200">
        {sorted.map((r) => {
          const shownName = r.isYou
            ? `${r.name ?? "You"} (you)`
            : r.name ?? "Hidden";
          return (
            <li
              key={r.id}
              className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3"
            >
              <span
                className={
                  r.isYou
                    ? "font-semibold text-neutral-900"
                    : r.name
                    ? "text-neutral-800"
                    : "italic text-neutral-400"
                }
              >
                {shownName}
              </span>
              <span
                className={
                  r.pickedNumber !== null
                    ? "kbd font-semibold text-neutral-900"
                    : "text-neutral-400 text-sm"
                }
              >
                {r.pickedNumber !== null ? `#${r.pickedNumber}` : "—"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Shell({
  groupName,
  memberName,
  children,
}: {
  groupName: string;
  memberName: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex flex-col bg-neutral-50">
      <header className="bg-white border-b border-neutral-200 px-5 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-xs text-neutral-500 uppercase tracking-[0.08em]">
            {groupName}
          </div>
          <div className="text-lg font-semibold tracking-tight text-neutral-950 mt-0.5">
            Hi, {memberName}
          </div>
        </div>
      </header>
      <div className="flex-1 px-5 py-6 sm:py-8 max-w-2xl w-full mx-auto">
        {children}
      </div>
      <footer className="px-5 py-6 text-center text-xs text-neutral-500">
        FairPick · picks are atomic and provable
      </footer>
    </main>
  );
}

/**
 * Number roll animation. Starts spinning through 1..totalSlots at a fast rate
 * and decelerates each tick. Once the server returns the `target`, it does a
 * final slow-down then locks onto the target.
 *
 * The claim is already committed server-side by the time `target` is set —
 * this component is purely the reveal UI.
 */
function RollModal({
  totalSlots,
  target,
  phase,
  memberName,
  onLanded,
  onClose,
}: {
  totalSlots: number;
  target: number | null;
  phase: "spinning" | "landed";
  memberName: string;
  onLanded: () => void;
  onClose: () => void;
}) {
  const [display, setDisplay] = useState<number>(1);

  useEffect(() => {
    let cancelled = false;
    let delay = 35;
    let idx = Math.floor(Math.random() * Math.max(1, totalSlots));

    const tick = () => {
      if (cancelled) return;
      idx = (idx + 1) % Math.max(1, totalSlots);
      setDisplay(idx + 1);
      delay *= 1.15;

      // Spin until decelerated AND we know the target, then slow-land on it.
      if (delay > 260 && target !== null) {
        let extra = 0;
        const finish = () => {
          if (cancelled) return;
          if (extra < 3) {
            idx = (idx + 1) % Math.max(1, totalSlots);
            setDisplay(idx + 1);
            extra++;
            setTimeout(finish, 180 + extra * 80);
            return;
          }
          setDisplay(target);
          onLanded();
        };
        setTimeout(finish, 200);
        return;
      }

      // If the server response is unusually slow, hold a gentle spin.
      if (delay > 700 && target === null) {
        setTimeout(tick, 180);
        return;
      }
      setTimeout(tick, delay);
    };

    setTimeout(tick, delay);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target !== null]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-neutral-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-8 shadow-xl text-center">
        <span
          className={
            phase === "landed" ? "pill-accent" : "pill-neutral"
          }
        >
          {phase === "landed" ? "Your number" : "Drawing…"}
        </span>

        <div className="mt-6 flex items-center justify-center">
          <div
            className={
              "inline-flex items-center justify-center rounded-2xl border px-8 py-6 transition-all duration-300 " +
              (phase === "landed"
                ? "border-neutral-900 bg-neutral-950 text-white scale-[1.02]"
                : "border-neutral-200 bg-neutral-50 text-neutral-900")
            }
          >
            <span
              className="font-mono tabular-nums text-7xl sm:text-8xl font-semibold leading-none"
              aria-live="polite"
            >
              #{display}
            </span>
          </div>
        </div>

        {phase === "landed" ? (
          <>
            <p className="mt-6 text-neutral-700">
              <span className="font-semibold text-neutral-950">
                {memberName}
              </span>
              , your turn is{" "}
              <span className="kbd font-semibold text-neutral-950">
                #{display}
              </span>
              . Locked in.
            </p>
            <button className="btn-primary mt-6 w-full" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <p className="mt-6 text-sm text-neutral-500">
            Drawing a random turn number for you…
          </p>
        )}
      </div>
    </div>
  );
}
