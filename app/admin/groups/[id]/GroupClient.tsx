"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/Toast";

type Group = {
  id: string;
  name: string;
  totalSlots: number;
  pickingOpen: boolean;
  showMembers: boolean;
};

type Member = {
  id: string;
  name: string;
  inviteToken: string;
  pickedNumber: number | null;
  pickedAt: string | null;
};

function inviteUrl(token: string) {
  if (typeof window === "undefined") return "";
  const base =
    process.env.NEXT_PUBLIC_APP_URL ||
    `${window.location.protocol}//${window.location.host}`;
  return `${base.replace(/\/$/, "")}/pick/${token}`;
}

export function GroupClient({
  group,
  members,
}: {
  group: Group;
  members: Member[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newMemberName, setNewMemberName] = useState("");

  // Themed fallback modal (shown only when clipboard API isn't available)
  const [manualCopy, setManualCopy] = useState<null | {
    memberName: string;
    url: string;
  }>(null);

  const [assignMemberState, setAssignMemberState] = useState<Member | null>(null);

  // Live refresh while picking is open so picks appear in real time
  useEffect(() => {
    if (!group.pickingOpen) return;
    const id = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(id);
  }, [group.pickingOpen, router]);

  const pickedCount = members.filter((m) => m.pickedNumber !== null).length;
  const allPicked =
    members.length > 0 && pickedCount === members.length;
  const effectiveSlots = group.pickingOpen
    ? group.totalSlots
    : Math.max(members.length, group.totalSlots);

  const availableNumbers = useMemo(() => {
    const picked = new Set(members.map(m => m.pickedNumber).filter(n => n !== null));
    return Array.from({ length: effectiveSlots }, (_, i) => i + 1).filter(n => !picked.has(n));
  }, [effectiveSlots, members]);

  // Pause is only available while the session is live AND no one has picked.
  const canPause = group.pickingOpen && pickedCount === 0;
  const mustEnd = group.pickingOpen && pickedCount > 0;

  const sessionState = useMemo(() => {
    if (group.pickingOpen) {
      return {
        label: allPicked ? "Everyone has picked" : "Session live",
        detail: allPicked
          ? "All members have picked. End the session to reveal names."
          : canPause
            ? "Members can draw now. You can pause safely — no picks yet."
            : "Members are drawing. You can no longer pause — only end the session (which reveals names).",
        pill: allPicked ? ("pill-warn" as const) : ("pill-accent" as const),
      };
    }
    if (pickedCount > 0) {
      return {
        label: "Session ended",
        detail: "Names are revealed to members.",
        pill: "pill-neutral" as const,
      };
    }
    return {
      label: "Not started",
      detail:
        members.length < 2
          ? "Add at least 2 members, then start the session."
          : "Start the session when everyone is ready.",
      pill: "pill-neutral" as const,
    };
  }, [group.pickingOpen, allPicked, pickedCount, canPause, members.length]);

  async function setPicking(open: boolean, successMsg: string) {
    setError(null);
    setBusy(true);
    const res = await fetch(`/api/admin/groups/${group.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pickingOpen: open }),
    });
    setBusy(false);
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error || "Could not update the session.");
      toast.show(b.error || "Could not update the session.", "err");
      return;
    }
    toast.show(successMsg, "ok");
    router.refresh();
  }

  const openPicking = () => setPicking(true, "Session started");
  const pauseSession = () => setPicking(false, "Session paused");
  const endSession = () => setPicking(false, "Session ended — names revealed");

  async function toggleShowMembers() {
    setError(null);
    setBusy(true);
    const res = await fetch(`/api/admin/groups/${group.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ showMembers: !group.showMembers }),
    });
    setBusy(false);
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error || "Could not update setting.");
      toast.show(b.error || "Could not update setting.", "err");
      return;
    }
    toast.show(`Members list is now ${!group.showMembers ? "visible" : "hidden"}`, "ok");
    router.refresh();
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    if (group.pickingOpen) {
      toast.show(
        "End or pause the session before adding members.",
        "err"
      );
      return;
    }
    setError(null);
    setBusy(true);
    const res = await fetch(`/api/admin/groups/${group.id}/members`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: newMemberName.trim() }),
    });
    setBusy(false);
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error || "Could not add member.");
      toast.show(b.error || "Could not add member.", "err");
      return;
    }
    toast.show(`${newMemberName.trim()} added`, "ok");
    setNewMemberName("");
    router.refresh();
  }

  async function removeMember(m: Member) {
    if (!confirm(`Remove ${m.name}?`)) return;
    setError(null);
    setBusy(true);
    const res = await fetch(
      `/api/admin/groups/${group.id}/members/${m.id}`,
      { method: "DELETE" }
    );
    setBusy(false);
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error || "Could not remove.");
      toast.show(b.error || "Could not remove.", "err");
      return;
    }
    toast.show(`${m.name} removed`, "ok");
    router.refresh();
  }

  async function resetPicks() {
    if (
      !confirm(
        "This will clear every member's picked number and end the session. Continue?"
      )
    )
      return;
    setError(null);
    setBusy(true);
    const res = await fetch(
      `/api/admin/groups/${group.id}/reset-picks`,
      { method: "POST" }
    );
    setBusy(false);
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error || "Could not reset.");
      toast.show(b.error || "Could not reset.", "err");
      return;
    }
    toast.show("Picks reset", "ok");
    router.refresh();
  }

  async function deleteGroup() {
    if (
      !confirm(
        "Delete this group and all its members? This can't be undone."
      )
    )
      return;
    setBusy(true);
    const res = await fetch(`/api/admin/groups/${group.id}`, {
      method: "DELETE",
    });
    setBusy(false);
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error || "Could not delete.");
      toast.show(b.error || "Could not delete.", "err");
      return;
    }
    router.push("/admin/dashboard");
    router.refresh();
  }

  async function copy(memberName: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.show(`Link for ${memberName} copied`, "ok");
    } catch {
      // Secure-context or permissions fallback — show themed modal instead of
      // the native browser prompt.
      setManualCopy({ memberName, url });
    }
  }

  function waShare(name: string, url: string) {
    const msg = encodeURIComponent(
      `Hi ${name}, here is your private link to draw your random number: ${url}`
    );
    window.open(`https://wa.me/?text=${msg}`, "_blank");
    toast.show("Opening WhatsApp…", "info");
  }

  // Turn-order display: for each slot 1..N, find the member who picked it.
  const turnRows = useMemo(() => {
    const n = Math.max(effectiveSlots, 1);
    const byNumber = new Map<number, Member>();
    for (const m of members) {
      if (m.pickedNumber !== null) byNumber.set(m.pickedNumber, m);
    }
    return Array.from({ length: n }, (_, i) => ({
      number: i + 1,
      member: byNumber.get(i + 1) ?? null,
    }));
  }, [effectiveSlots, members]);

  const showTurnOrder = group.pickingOpen || pickedCount > 0;

  return (
    <div className="mt-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            {group.name}
          </h1>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span className={sessionState.pill}>{sessionState.label}</span>
            <span className="text-sm text-neutral-600">
              <span className="kbd">
                {pickedCount}/{effectiveSlots}
              </span>{" "}
              picked · {members.length} member
              {members.length === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-2 text-sm text-neutral-600 max-w-xl">
            {sessionState.detail}
          </p>
        </div>
      </div>

      {error && (
        <div className="card mt-5 border-red-200 bg-red-50 text-red-800 text-sm">
          {error}
        </div>
      )}

      {/* Session control */}
      <div className="card mt-6">
        <h2 className="font-semibold">Session</h2>
        {group.pickingOpen ? (
          <>
            <p className="mt-1.5 text-sm text-neutral-600">
              {allPicked
                ? "Every member has picked a number. End the session to reveal everyone's name to each other."
                : canPause
                  ? "No one has drawn yet. You can safely pause the session — members will simply see the waiting screen again."
                  : "Members have started drawing. The session can no longer be paused, only ended. Ending reveals names to everyone."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {canPause && (
                <button
                  className="btn-secondary"
                  onClick={pauseSession}
                  disabled={busy}
                >
                  ⏸ Pause session
                </button>
              )}
              {mustEnd && (
                <button
                  className="btn-primary"
                  onClick={endSession}
                  disabled={busy}
                >
                  ⏹ End session &amp; reveal names
                </button>
              )}
              {/* When all have picked, offer the end button regardless */}
              {allPicked && !mustEnd && (
                <button
                  className="btn-primary"
                  onClick={endSession}
                  disabled={busy}
                >
                  ⏹ End session &amp; reveal names
                </button>
              )}
            </div>
          </>
        ) : pickedCount > 0 ? (
          <>
            <p className="mt-1.5 text-sm text-neutral-600">
              The session has ended. Members can now see each other&apos;s
              picks. You can re-open picking (hides names again) or reset for a
              new round.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="btn-secondary"
                onClick={openPicking}
                disabled={busy}
              >
                Re-open picking
              </button>
              <button
                className="btn-secondary text-red-700"
                onClick={resetPicks}
                disabled={busy}
              >
                Reset picks &amp; start fresh
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-1.5 text-sm text-neutral-600">
              Starting the session sets{" "}
              <span className="kbd">{members.length}</span> turn numbers (one
              per member) and lets everyone draw.
            </p>
            <button
              className="btn-primary mt-4"
              onClick={openPicking}
              disabled={busy || members.length < 2}
              title={
                members.length < 2
                  ? "Add at least 2 members first"
                  : undefined
              }
            >
              ▶ Start session
            </button>
            {members.length < 2 && (
              <p className="mt-2 text-xs text-neutral-500">
                You need at least 2 members to start.
              </p>
            )}
          </>
        )}

        <div className="mt-8 pt-6 border-t border-neutral-200">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-medium text-neutral-900">Show members list</h3>
              <p className="mt-1 text-sm text-neutral-600">
                Allow participants to see the roster of other members on their picking page.
              </p>
            </div>
            <button
              role="switch"
              aria-checked={group.showMembers}
              onClick={toggleShowMembers}
              disabled={busy}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${group.showMembers ? "bg-neutral-900" : "bg-neutral-200"
                }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${group.showMembers ? "translate-x-5" : "translate-x-0"
                  }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Turn order — live view of who holds each turn */}
      {showTurnOrder && (
        <div className="card mt-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Turn order</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Every draw in real time — only you see names during the
                session.
              </p>
            </div>
            <span
              className={
                group.pickingOpen ? "pill-accent" : "pill-neutral"
              }
            >
              {group.pickingOpen ? "Live" : "Final"}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {turnRows.map((row) => (
              <div
                key={row.number}
                className={
                  "rounded-lg px-3 py-2.5 transition " +
                  (row.member
                    ? "border border-neutral-900 bg-neutral-950 text-white"
                    : "border border-dashed border-neutral-300 bg-neutral-50 text-neutral-400")
                }
              >
                <div
                  className={
                    "kbd text-xs " +
                    (row.member ? "text-neutral-400" : "text-neutral-400")
                  }
                >
                  Turn #{row.number}
                </div>
                <div
                  className={
                    "font-medium truncate mt-0.5 " +
                    (row.member ? "text-white" : "italic")
                  }
                  title={row.member?.name}
                >
                  {row.member ? row.member.name : "— waiting —"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add member */}
      <div className="card mt-5">
        <h2 className="font-semibold">Add a member</h2>
        <fieldset disabled={group.pickingOpen} className="mt-3">
          <form
            onSubmit={addMember}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              className="input flex-1 disabled:bg-neutral-100 disabled:text-neutral-400 disabled:cursor-not-allowed"
              placeholder={
                group.pickingOpen
                  ? "Session is live — can't add now"
                  : "Member's name"
              }
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              maxLength={80}
              required={!group.pickingOpen}
            />
            <button
              className="btn-primary sm:w-auto sm:px-5"
              disabled={busy || group.pickingOpen}
            >
              Add member
            </button>
          </form>
        </fieldset>
        <p className="mt-2 text-xs text-neutral-500">
          {group.pickingOpen ? (
            <>
              The add field is disabled while a session is live.{" "}
              {canPause
                ? "Pause the session if you need to add someone."
                : "End the session first, then add new members."}
            </>
          ) : (
            <>
              Each member gets a private invite link you can share on WhatsApp.
              Adding a member here automatically adds a slot to the draw.
            </>
          )}
        </p>
      </div>

      {/* Members list */}
      <div className="card mt-5 p-0 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-semibold">
            Members{" "}
            <span className="text-neutral-400 font-normal">
              ({members.length})
            </span>
          </h2>
        </div>
        {members.length === 0 ? (
          <p className="p-6 text-sm text-neutral-600">No members yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {members.map((m) => {
              const url = inviteUrl(m.inviteToken);
              return (
                <li
                  key={m.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{m.name}</span>
                      {m.pickedNumber !== null ? (
                        <span className="pill-accent kbd">
                          #{m.pickedNumber}
                        </span>
                      ) : (
                        <span className="pill-neutral">not picked</span>
                      )}
                      {m.pickedAt && (
                        <span className="text-xs text-neutral-500">
                          drew at{" "}
                          {new Date(m.pickedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-neutral-500 break-all mt-1 font-mono">
                      {url}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {m.pickedNumber === null && group.pickingOpen && (
                      <button
                        onClick={() => setAssignMemberState(m)}
                        className="btn-secondary"
                        type="button"
                        disabled={busy}
                      >
                        Assign turn
                      </button>
                    )}
                    <button
                      onClick={() => copy(m.name, url)}
                      className="btn-secondary"
                      type="button"
                    >
                      Copy link
                    </button>
                    {/* <button
                      onClick={() => waShare(m.name, url)}
                      className="btn-secondary"
                      type="button"
                    >
                      WhatsApp
                    </button> */}
                    <button
                      onClick={() => removeMember(m)}
                      className="btn-ghost text-red-700"
                      type="button"
                      disabled={busy || m.pickedNumber !== null}
                      title={
                        m.pickedNumber !== null
                          ? "Reset picks to remove a member who has drawn."
                          : undefined
                      }
                    >
                      <svg
                        width={24}
                        height={24}
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M0 0h24v24H0z" fill="none" />
                        <path d="M20 6a1 1 0 0 1 .117 1.993L20 8h-.081L19 19a3 3 0 0 1-2.824 2.995L16 22H8c-1.598 0-2.904-1.249-2.992-2.75l-.005-.167L4.08 8H4a1 1 0 0 1-.117-1.993L4 6zm-10 4a1 1 0 0 0-1 1v6a1 1 0 0 0 2 0v-6a1 1 0 0 0-1-1m4 0a1 1 0 0 0-1 1v6a1 1 0 0 0 2 0v-6a1 1 0 0 0-1-1m0-8a2 2 0 0 1 2 2 1 1 0 0 1-1.993.117L14 4h-4l-.007.117A1 1 0 0 1 8 4a2 2 0 0 1 1.85-1.995L10 2z" />
                      </svg>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Danger zone */}
      <div className="card mt-5 border-red-200">
        <h2 className="font-semibold text-red-800">Danger zone</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {pickedCount > 0 && (
            <button
              className="btn-secondary text-red-700"
              disabled={busy}
              onClick={resetPicks}
            >
              Reset all picks
            </button>
          )}
          <button className="btn-danger" disabled={busy} onClick={deleteGroup}>
            Delete group
          </button>
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          Resetting picks also ends the session. Deleting the group removes all
          members and invite links permanently.
        </p>
      </div>

      {manualCopy && (
        <ManualCopyModal
          memberName={manualCopy.memberName}
          url={manualCopy.url}
          onClose={() => setManualCopy(null)}
        />
      )}

      {assignMemberState && (
        <AssignModal
          memberName={assignMemberState.name}
          availableNumbers={availableNumbers}
          onAssign={async (num) => {
            setError(null);
            setBusy(true);
            const res = await fetch(`/api/admin/groups/${group.id}/members/${assignMemberState.id}`, {
              method: "PATCH",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ number: num }),
            });
            setBusy(false);
            if (!res.ok) {
              const b = await res.json().catch(() => ({}));
              setError(b.error || "Could not assign turn.");
              toast.show(b.error || "Could not assign turn.", "err");
              return;
            }
            toast.show(`${assignMemberState.name} assigned turn #${num}`, "ok");
            setAssignMemberState(null);
            router.refresh();
          }}
          onClose={() => setAssignMemberState(null)}
        />
      )}
    </div>
  );
}

function AssignModal({
  memberName,
  availableNumbers,
  onAssign,
  onClose,
}: {
  memberName: string;
  availableNumbers: number[];
  onAssign: (num: number) => Promise<void>;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<number>(availableNumbers[0] || 1);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    await onAssign(selected);
    setSubmitting(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-neutral-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="animate-modal w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold tracking-tight">Assign turn</h3>
        <p className="mt-1 text-sm text-neutral-600">
          Select an available turn for <span className="font-semibold text-neutral-900">{memberName}</span>.
        </p>
        <select
          className="input mt-4 w-full"
          value={selected}
          onChange={(e) => setSelected(Number(e.target.value))}
          disabled={submitting || availableNumbers.length === 0}
        >
          {availableNumbers.map(n => <option key={n} value={n}>Turn #{n}</option>)}
        </select>
        <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <button className="btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button className="btn-primary" onClick={submit} disabled={submitting || availableNumbers.length === 0}>
            Assign
          </button>
        </div>
      </div>
    </div>
  );
}

function ManualCopyModal({
  memberName,
  url,
  onClose,
}: {
  memberName: string;
  url: string;
  onClose: () => void;
}) {
  const toast = useToast();
  async function tryCopy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.show("Copied", "ok");
      onClose();
    } catch {
      toast.show(
        "Clipboard blocked — please long-press or triple-click the link to select it.",
        "err"
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-neutral-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-modal w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold tracking-tight">
          Invite link for {memberName}
        </h3>
        <p className="mt-1 text-sm text-neutral-600">
          Your browser didn&apos;t allow automatic copying. Copy the link below
          manually.
        </p>
        <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs text-neutral-800 break-all select-all">
          {url}
        </div>
        <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn-primary" onClick={tryCopy}>
            Try copy again
          </button>
        </div>
      </div>
    </div>
  );
}
