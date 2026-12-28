/* eslint-disable react/prop-types */
import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  IconArrowDown,
  IconCircleCheck,
  IconClock,
  IconCrown,
  IconSnowflake,
  IconTrophy,
  IconUser,
  IconUsers,
} from "@tabler/icons-react";
import { InteractiveSnowCap } from "./InteractiveSnow";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Single-elimination tournament bracket UI driven by `src/data/dsaBattlegroundsBracket.json`.
 *
 * Plain-English data update workflow (no UI changes needed):
 * 1. Participants: edit `selectedParticipants` (ids `p-1`..`p-8`), set `isDummyData: false`.
 * 2. Pairings: in `rounds[0].matches` (`qf-1`..`qf-4`), set each slot's `participantId`
 *    (e.g. `"p-1"`) or `name` directly, then set `pairingsAnnounced: true`.
 *    Assigned finalists automatically leave the Unassigned Participant Pool.
 * 3. Scores & results: optionally set `score` on participant slots, set `status` to
 *    `"live"` or `"completed"`, and set `winnerId` to the winning slot's `id`
 *    (e.g. `"qf-1-a"`), `participantId` (e.g. `"p-1"`), or exact participant `name`.
 * 4. Progression: Quarterfinal winners auto-populate Semifinals (`sourceMatchId`),
 *    Semifinal winners auto-populate the Grand Final, and the Grand Final winner
 *    automatically becomes the Champion (unless `champion` is overridden).
 * 5. Dates: leave round `date` and match `scheduledAt` as `""` until announced.
 */

const normalize = (value) => String(value ?? "").trim().toLowerCase();

function hasDisplayScore(score) {
  return score !== null && score !== undefined && String(score).trim() !== "";
}

function matchesWinnerRef(participant, winnerRef) {
  if (!participant || participant.isEmpty || !winnerRef) return false;
  const normalizedRef = normalize(winnerRef);
  return (
    (participant.id && normalize(participant.id) === normalizedRef) ||
    (participant.participantId && normalize(participant.participantId) === normalizedRef) ||
    (participant.name && normalize(participant.name) === normalizedRef)
  );
}

function buildResolvedBracket(rounds = [], selectedParticipants = [], championOverride = null) {
  const safeRounds = Array.isArray(rounds) ? rounds : [];
  const safeParticipants = Array.isArray(selectedParticipants) ? selectedParticipants : [];

  const participantById = new Map();
  safeParticipants.forEach((p) => {
    if (p?.id) participantById.set(p.id, p);
  });

  const rawMatchById = new Map();
  safeRounds.forEach((round) => {
    (round?.matches || []).forEach((match) => {
      if (match?.id) rawMatchById.set(match.id, match);
    });
  });

  const resolvedMatchById = new Map();

  const resolveMatch = (match, visited = new Set()) => {
    if (!match) return null;
    if (resolvedMatchById.has(match.id)) return resolvedMatchById.get(match.id);
    if (visited.has(match.id)) {
      return {
        ...match,
        resolvedParticipants: [],
        resolvedWinner: null,
        isCompleted: false,
        hasAssignedParticipants: false,
        isFullyAssigned: false,
      };
    }
    visited.add(match.id);

    const resolvedParticipants = (match.participants || []).map((slot, slotIdx) => {
      const safeSlot = slot || { id: `${match.id}-slot-${slotIdx}` };
      const linkedParticipant = safeSlot.participantId
        ? participantById.get(safeSlot.participantId)
        : null;
      const explicitName = String(safeSlot.name ?? "").trim();
      const linkedName = String(linkedParticipant?.name ?? "").trim();

      if (explicitName || linkedName) {
        return {
          ...safeSlot,
          name: explicitName || linkedName,
          handle: safeSlot.handle || linkedParticipant?.handle || "",
          seed: safeSlot.seed ?? linkedParticipant?.seed ?? null,
          isEmpty: false,
          isFromUpstream: false,
        };
      }

      if (safeSlot.sourceMatchId && rawMatchById.has(safeSlot.sourceMatchId)) {
        const upstream = resolveMatch(rawMatchById.get(safeSlot.sourceMatchId), new Set(visited));
        const upstreamWinner = upstream?.resolvedWinner;
        if (upstreamWinner?.name) {
          return {
            ...safeSlot,
            participantId: safeSlot.participantId || upstreamWinner.participantId || null,
            name: upstreamWinner.name,
            handle: safeSlot.handle || upstreamWinner.handle || "",
            seed: safeSlot.seed ?? upstreamWinner.seed ?? null,
            isEmpty: false,
            isFromUpstream: true,
          };
        }
      }

      return {
        ...safeSlot,
        name: "",
        isEmpty: true,
        isFromUpstream: false,
      };
    });

    const winnerParticipant = match.winnerId
      ? resolvedParticipants.find((p) => matchesWinnerRef(p, match.winnerId)) || null
      : null;

    const isCompleted = Boolean(winnerParticipant) || (match.status === "completed" && Boolean(winnerParticipant));
    const hasAssignedParticipants = resolvedParticipants.some((p) => !p.isEmpty);
    const isFullyAssigned =
      resolvedParticipants.length >= 2 && resolvedParticipants.every((p) => !p.isEmpty);

    const resolved = {
      ...match,
      resolvedParticipants,
      resolvedWinner: winnerParticipant,
      isCompleted,
      hasAssignedParticipants,
      isFullyAssigned,
    };

    resolvedMatchById.set(match.id, resolved);
    return resolved;
  };

  const resolvedRounds = safeRounds.map((round) => ({
    ...round,
    matches: (round?.matches || []).map((match) => resolveMatch(match)).filter(Boolean),
  }));

  const finalRound = resolvedRounds.find((r) => r.id === "final") || resolvedRounds[resolvedRounds.length - 1];
  const finalWinner = finalRound?.matches?.[0]?.resolvedWinner || null;

  let resolvedChampion = finalWinner;
  if (!resolvedChampion && championOverride) {
    if (typeof championOverride === "string" && championOverride.trim()) {
      const fromRoster = participantById.get(championOverride.trim());
      resolvedChampion = fromRoster?.name
        ? fromRoster
        : { name: championOverride.trim(), handle: "" };
    } else if (typeof championOverride === "object" && String(championOverride.name ?? "").trim()) {
      resolvedChampion = {
        ...championOverride,
        name: String(championOverride.name).trim(),
      };
    }
  }

  return { resolvedRounds, resolvedMatchById, resolvedChampion };
}

function getMatchStatusMeta(match) {
  if (match.isCompleted && match.resolvedWinner) {
    return {
      label: "Completed",
      classes: "border-[#3b82f6]/45 bg-[#3b82f6]/15 text-[#bfdbfe]",
      dotClass: "bg-[#60a5fa]",
    };
  }
  if (match.status === "live") {
    return {
      label: "Live",
      classes: "border-[#60a5fa]/60 bg-[#2563eb]/25 text-white",
      dotClass: "bg-[#93c5fd] animate-pulse motion-reduce:animate-none",
    };
  }
  if (match.isFullyAssigned) {
    return {
      label: "Scheduled",
      classes: "border-white/20 bg-white/[0.06] text-white/80",
      dotClass: "bg-white/60",
    };
  }
  return {
    label: "Pending",
    classes: "border-white/15 bg-white/[0.03] text-white/55",
    dotClass: "bg-white/30",
  };
}

function handleCardSpotMove(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
}

function ParticipantSlot({ participant, isWinner, isEliminated, isGrandFinal }) {
  if (participant.isEmpty) {
    const label = participant.placeholder || "To be decided";
    const isUpstreamHint = Boolean(participant.sourceMatchId);

    return (
      <div className="flex min-h-[46px] items-center justify-between gap-3 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-5 shrink-0 items-center justify-center rounded-full border border-dashed border-white/25 text-white/30"
          >
            <IconUser size={11} stroke={1.8} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-[11px] italic text-white/45">{label}</p>
            {isUpstreamHint && (
              <p className="truncate font-mono text-[9.5px] uppercase tracking-[0.06em] text-white/30">
                To be decided
              </p>
            )}
          </div>
        </div>
        <span
          aria-hidden="true"
          className="h-px w-3 shrink-0 bg-white/15"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-[46px] items-center justify-between gap-3 px-3.5 py-2.5 transition-colors duration-300 ${
        isWinner
          ? "bg-[#3b82f6]/15"
          : isEliminated
            ? "bg-transparent opacity-55"
            : "bg-transparent"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
            isWinner
              ? "border-[#60a5fa]/70 bg-[#2563eb]/35 text-[#dbeafe]"
              : isEliminated
                ? "border-white/10 bg-white/[0.03] text-white/30"
                : "border-white/20 bg-white/[0.06] text-[#93c5fd]"
          }`}
        >
          {isWinner ? (
            isGrandFinal ? (
              <IconCrown size={11} stroke={2} />
            ) : (
              <IconCircleCheck size={12} stroke={2} />
            )
          ) : (
            <span className="size-1.5 rounded-full bg-current" />
          )}
        </span>

        <div className="min-w-0">
          <p
            className={`truncate text-sm font-medium leading-tight ${
              isWinner
                ? "font-semibold text-white"
                : isEliminated
                  ? "text-white/50 line-through decoration-white/25"
                  : "text-white/95"
            }`}
          >
            {participant.name}
          </p>
          {participant.handle && (
            <p className="truncate font-mono text-[10px] text-white/40">{participant.handle}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {hasDisplayScore(participant.score) && (
          <span
            className={`font-mono text-xs tabular-nums ${
              isWinner ? "font-semibold text-[#dbeafe]" : "text-white/45"
            }`}
          >
            {participant.score}
          </span>
        )}
        {isWinner && (
          <span className="sr-only">Winner</span>
        )}
        {isEliminated && (
          <span className="sr-only">Eliminated</span>
        )}
      </div>
    </div>
  );
}

function MatchCard({ match, isGrandFinal = false, showNextHint = false }) {
  const statusMeta = getMatchStatusMeta(match);

  const feedsLabel =
    match.nextMatchId === "sf-1"
      ? "SF 1"
      : match.nextMatchId === "sf-2"
        ? "SF 2"
        : match.nextMatchId === "final-1"
          ? "Final"
          : null;

  return (
    <article
      data-bracket-match
      onPointerMove={handleCardSpotMove}
      aria-label={`${match.label} match`}
      className={`solstice-team-card relative overflow-hidden rounded-xl border transition-[border-color,box-shadow] duration-300 ${
        isGrandFinal
          ? "surface-blue-card border-[#60a5fa]/40 shadow-[0_18px_48px_rgba(29,78,216,0.2)] hover:border-[#93c5fd]/65"
          : match.isCompleted
            ? "surface-card border-[#3b82f6]/35 hover:border-[#60a5fa]/55"
            : "surface-card border-white/12 hover:border-[#60a5fa]/40"
      }`}
    >
      {/* Match header */}
      <div
        className={`flex items-center justify-between gap-2 border-b px-3.5 py-2 ${
          isGrandFinal ? "border-[#93c5fd]/20 bg-white/[0.04]" : "border-white/10 bg-white/[0.02]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {isGrandFinal && (
            <IconTrophy aria-hidden="true" size={13} stroke={1.9} className="shrink-0 text-[#93c5fd]" />
          )}
          <span
            className={`truncate font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] ${
              isGrandFinal ? "text-[#dbeafe]" : "text-[#93c5fd]"
            }`}
          >
            {match.label}
          </span>
          {showNextHint && feedsLabel && (
            <span className="truncate font-mono text-[9.5px] text-white/35">→ {feedsLabel}</span>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] ${statusMeta.classes}`}
        >
          <span aria-hidden="true" className={`size-1.5 rounded-full ${statusMeta.dotClass}`} />
          {statusMeta.label}
        </span>
      </div>

      {/* Participant slots */}
      <div className="divide-y divide-white/[0.08]">
        {match.resolvedParticipants.map((participant) => {
          const isWinner =
            Boolean(match.resolvedWinner) &&
            !participant.isEmpty &&
            (participant.id === match.resolvedWinner.id ||
              matchesWinnerRef(participant, match.winnerId));
          const isEliminated = Boolean(match.resolvedWinner) && !participant.isEmpty && !isWinner;

          return (
            <ParticipantSlot
              key={participant.id}
              participant={participant}
              isWinner={isWinner}
              isEliminated={isEliminated}
              isGrandFinal={isGrandFinal}
            />
          );
        })}
      </div>

      {/* Optional schedule or notes row */}
      {(match.scheduledAt || match.notes) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-white/[0.015] px-3.5 py-2 font-mono text-[10px] text-white/50">
          {match.scheduledAt && (
            <span className="inline-flex items-center gap-1">
              <IconClock aria-hidden="true" size={11} stroke={1.7} className="text-[#60a5fa]" />
              {match.scheduledAt}
            </span>
          )}
          {match.notes && <span className="truncate">{match.notes}</span>}
        </div>
      )}
    </article>
  );
}

function ChampionCard({ champion }) {
  const isDecided = Boolean(champion?.name);

  return (
    <article
      data-bracket-match
      onPointerMove={handleCardSpotMove}
      aria-label="Tournament champion"
      className={`solstice-team-card relative overflow-hidden rounded-2xl border p-5 text-center transition-[border-color,transform] duration-300 ${
        isDecided
          ? "surface-blue-card border-[#93c5fd]/55 shadow-[0_24px_60px_rgba(37,99,235,0.28)]"
          : "surface-card border-dashed border-white/20"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 text-white/[0.04]"
      >
        <IconSnowflake size={120} stroke={0.9} />
      </div>

      <div className="relative flex flex-col items-center">
        <span
          className={`flex size-12 items-center justify-center rounded-2xl border ${
            isDecided
              ? "border-[#93c5fd]/50 bg-white/15 text-[#dbeafe] shadow-[0_0_24px_rgba(147,197,253,0.3)]"
              : "border-dashed border-white/20 bg-white/[0.03] text-[#60a5fa]/65"
          }`}
        >
          <IconTrophy aria-hidden="true" size={22} stroke={1.6} />
        </span>

        <p className="mt-3.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#93c5fd]">
          Champion
        </p>

        {isDecided ? (
          <>
            <h4 className="mt-2 text-lg font-semibold leading-snug tracking-tight text-white">
              {champion.name}
            </h4>
            {champion.handle && (
              <p className="mt-0.5 font-mono text-[11px] text-[#bfdbfe]/80">{champion.handle}</p>
            )}
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#93c5fd]/40 bg-white/10 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[#dbeafe]">
              <IconCrown aria-hidden="true" size={11} stroke={2} />
              DSA Battlegrounds Winner
            </span>
          </>
        ) : (
          <>
            <p className="mt-2 font-mono text-sm italic text-white/55">To be decided</p>
            <p className="mt-1.5 text-xs text-white/40">Winner of Grand Final</p>
          </>
        )}
      </div>
    </article>
  );
}

/**
 * SVG connector column for desktop 4 -> 2 -> 1 bracket alignment.
 * Coordinates use a 0..100 vertical space so arms always lock to match centers.
 */
function BracketPairConnectors({ pairs = [], activeStates = [] }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="h-full w-full"
    >
      {pairs.map(([topY, bottomY, outY], idx) => {
        const [topActive, bottomActive] = activeStates[idx] || [false, false];
        const anyActive = topActive || bottomActive;

        const baseStroke = "rgba(255,255,255,0.16)";
        const activeStroke = "#60a5fa";

        return (
          <g key={idx} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Top arm into midpoint */}
            <path
              d={`M 0 ${topY} H 50 V ${outY}`}
              stroke={topActive ? activeStroke : baseStroke}
              strokeWidth={topActive ? 2 : 1.25}
              vectorEffect="non-scaling-stroke"
            />
            {/* Bottom arm into midpoint */}
            <path
              d={`M 0 ${bottomY} H 50 V ${outY}`}
              stroke={bottomActive ? activeStroke : baseStroke}
              strokeWidth={bottomActive ? 2 : 1.25}
              vectorEffect="non-scaling-stroke"
            />
            {/* Outgoing arm to next match */}
            <path
              d={`M 50 ${outY} H 100`}
              stroke={anyActive ? activeStroke : baseStroke}
              strokeWidth={anyActive ? 2 : 1.25}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
}

function StraightConnector({ active = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="h-full w-full"
    >
      <path
        d="M 0 50 H 100"
        fill="none"
        stroke={active ? "#60a5fa" : "rgba(255,255,255,0.16)"}
        strokeWidth={active ? 2 : 1.25}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function UnassignedParticipantsPanel({ participants, isDummyData }) {
  if (!participants.length) return null;

  return (
    <section
      aria-labelledby="unassigned-participants-heading"
      className="surface-card relative overflow-hidden rounded-[1.5rem] border border-white/15 p-5 sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_0%_0%,rgba(59,130,246,0.12),rgba(59,130,246,0)_100%)]"
      />

      <div className="relative">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#93c5fd]">
                <IconUsers aria-hidden="true" size={14} stroke={1.7} className="text-[#3b82f6]" />
                <span>Selected Finalists</span>
              </p>
              {isDummyData && (
                <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-white/55">
                  Placeholder names
                </span>
              )}
            </div>

            <h3
              id="unassigned-participants-heading"
              className="mt-2 text-[clamp(1.35rem,2.4vw,1.9rem)] font-semibold leading-tight tracking-tight text-white"
            >
              Unassigned Participant Pool ({participants.length})
            </h3>
            <p className="mt-1.5 max-w-[64ch] text-sm leading-relaxed text-white/65">
              All {participants.length} participants have been selected, but official match pairings have not been
              decided yet. They are listed here in no particular order and are not assigned to any bracket slot.
            </p>
          </div>

          <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-[#3b82f6]/35 bg-[#3b82f6]/10 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#bfdbfe]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#60a5fa]" />
            Pairings pending
          </span>
        </div>

        <ul
          aria-label="Selected participants awaiting match pairings"
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {participants.map((participant) => (
            <li
              key={participant.id || participant.name}
              onPointerMove={handleCardSpotMove}
              className="solstice-team-card flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070b18]/85 px-4 py-3.5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-[#60a5fa]/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#93c5fd]"
                >
                  <IconUser size={15} stroke={1.7} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{participant.name}</p>
                  <p className="truncate font-mono text-[10.5px] text-white/45">
                    {participant.handle || "Selected finalist"}
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-full border border-white/12 bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-white/45">
                Unassigned
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function TournamentBracket({ data }) {
  const containerRef = useRef(null);
  const [mobileStage, setMobileStage] = useState("all");

  const {
    rounds = [],
    selectedParticipants = [],
    champion: championOverride = null,
    isDummyData = false,
    bracketSize = 8,
    totalMatches = 7,
  } = data || {};

  const { resolvedRounds, resolvedChampion } = useMemo(
    () => buildResolvedBracket(rounds, selectedParticipants, championOverride),
    [rounds, selectedParticipants, championOverride]
  );

  const qfRound = resolvedRounds.find((r) => r.id === "qf") || resolvedRounds[0];
  const sfRound = resolvedRounds.find((r) => r.id === "sf") || resolvedRounds[1];
  const finalRound = resolvedRounds.find((r) => r.id === "final") || resolvedRounds[2];

  const qfMatches = useMemo(() => qfRound?.matches || [], [qfRound]);
  const sfMatches = useMemo(() => sfRound?.matches || [], [sfRound]);
  const finalMatch = finalRound?.matches?.[0] || null;
  const champion = resolvedChampion;

  // Dynamically exclude any finalist already placed in a non-upstream bracket slot
  const unassignedParticipants = useMemo(() => {
    const assignedParticipantIds = new Set();
    const assignedNames = new Set();

    resolvedRounds.forEach((round) => {
      (round.matches || []).forEach((match) => {
        (match.resolvedParticipants || []).forEach((slot) => {
          if (slot.isFromUpstream || slot.isEmpty) return;
          if (slot.participantId) assignedParticipantIds.add(slot.participantId);
          if (slot.name && String(slot.name).trim()) {
            assignedNames.add(normalize(slot.name));
          }
        });
      });
    });

    const safeParticipants = Array.isArray(selectedParticipants) ? selectedParticipants : [];
    return safeParticipants.filter((p) => {
      if (!p?.name || !String(p.name).trim()) return false;
      if (p.id && assignedParticipantIds.has(p.id)) return false;
      if (assignedNames.has(normalize(p.name))) return false;
      return true;
    });
  }, [resolvedRounds, selectedParticipants]);

  const completedCount = useMemo(
    () =>
      resolvedRounds.reduce(
        (sum, round) => sum + round.matches.filter((m) => m.isCompleted).length,
        0
      ),
    [resolvedRounds]
  );

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const cards = containerRef.current?.querySelectorAll("[data-bracket-match]");
      if (!cards?.length) return;
      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) =>
          gsap.fromTo(
            batch,
            { y: 18, opacity: 0.45 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.05,
              ease: "power2.out",
              clearProps: "transform,opacity",
            }
          ),
      });
    },
    { scope: containerRef }
  );

  const stageFilters = [
    { id: "all", label: "All rounds" },
    { id: "qf", label: "Quarterfinals" },
    { id: "sf", label: "Semifinals" },
    { id: "final", label: "Grand Final" },
  ];

  const visibleMobileRounds =
    mobileStage === "all"
      ? resolvedRounds
      : resolvedRounds.filter((r) => r.id === mobileStage);

  const qfActiveStates = [
    [Boolean(qfMatches[0]?.resolvedWinner), Boolean(qfMatches[1]?.resolvedWinner)],
    [Boolean(qfMatches[2]?.resolvedWinner), Boolean(qfMatches[3]?.resolvedWinner)],
  ];
  const sfActiveStates = [
    [Boolean(sfMatches[0]?.resolvedWinner), Boolean(sfMatches[1]?.resolvedWinner)],
  ];

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Unassigned selected finalists pool */}
      {unassignedParticipants.length > 0 && (
        <UnassignedParticipantsPanel
          participants={unassignedParticipants}
          isDummyData={isDummyData}
        />
      )}

      {/* Main Bracket Card — outer container has NO overflow-hidden so InteractiveSnowCap isn't clipped */}
      <div className="relative pt-3">
        <div className="surface-card relative rounded-[1.5rem] border border-white/15 p-5 sm:p-7 md:p-8 shadow-[0_30px_90px_rgba(1,4,16,0.6)]">
          <InteractiveSnowCap />

          {/* Header & Legend */}
          <div className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#93c5fd]">
                Single-Elimination Bracket
              </p>
              <p className="mt-1.5 text-sm text-white/70 tabular-nums">
                {bracketSize} → 4 → 2 → 1 · {totalMatches} Matches ·{" "}
                <span className="text-white/90">{completedCount}</span> of {totalMatches} completed
              </p>
            </div>

            <ul
              aria-label="Bracket legend"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-white/60"
            >
              <li className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-dashed border-white/35"
                />
                To be decided
              </li>
              <li className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-[#60a5fa]" />
                Winner / Advancing
              </li>
              <li className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-white/25" />
                Eliminated
              </li>
            </ul>
          </div>

          {/* Mobile / Tablet stage filter */}
          <div className="mt-6 lg:hidden">
            <div
              role="tablist"
              aria-label="Filter bracket round"
              className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-full border border-white/12 bg-white/[0.04] p-1"
            >
              {stageFilters.map((tab) => {
                const active = mobileStage === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMobileStage(tab.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2 font-mono text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6] ${
                      active
                        ? "bg-white text-[#03050c]"
                        : "text-white/65 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop 4-Stage Connected Bracket (zero horizontal overflow) */}
          <div className="mt-7 hidden lg:block">
            {/* Aligned column headings */}
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)_36px_minmax(0,1fr)_36px_minmax(0,0.88fr)] items-end">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#93c5fd]">
                  Round 1
                </p>
                <h3 className="mt-0.5 text-base font-semibold tracking-tight text-white">
                  Quarterfinals <span className="font-mono text-xs font-normal text-white/45">(4)</span>
                </h3>
                {qfRound?.date && (
                  <p className="mt-0.5 font-mono text-[10px] text-white/45">{qfRound.date}</p>
                )}
              </div>
              <div />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#93c5fd]">
                  Round 2
                </p>
                <h3 className="mt-0.5 text-base font-semibold tracking-tight text-white">
                  Semifinals <span className="font-mono text-xs font-normal text-white/45">(2)</span>
                </h3>
                {sfRound?.date && (
                  <p className="mt-0.5 font-mono text-[10px] text-white/45">{sfRound.date}</p>
                )}
              </div>
              <div />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#93c5fd]">
                  Championship
                </p>
                <h3 className="mt-0.5 text-base font-semibold tracking-tight text-white">
                  Grand Final <span className="font-mono text-xs font-normal text-white/45">(1)</span>
                </h3>
                {finalRound?.date && (
                  <p className="mt-0.5 font-mono text-[10px] text-white/45">{finalRound.date}</p>
                )}
              </div>
              <div />
              <div className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#93c5fd]">
                  Winner
                </p>
                <h3 className="mt-0.5 text-base font-semibold tracking-tight text-white">
                  Champion
                </h3>
              </div>
            </div>

            {/* Aligned match grid with live SVG connectors */}
            <div className="grid min-h-[600px] grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)_36px_minmax(0,1fr)_36px_minmax(0,0.88fr)] items-stretch">
              {/* Quarterfinals (4 matches, centers at 12.5%, 37.5%, 62.5%, 87.5%) */}
              <div className="grid grid-rows-4">
                {qfMatches.map((match) => (
                  <div key={match.id} className="flex items-center py-2">
                    <div className="w-full">
                      <MatchCard match={match} />
                    </div>
                  </div>
                ))}
              </div>

              {/* QF -> SF connectors */}
              <BracketPairConnectors
                pairs={[
                  [12.5, 37.5, 25],
                  [62.5, 87.5, 75],
                ]}
                activeStates={qfActiveStates}
              />

              {/* Semifinals (2 matches, centers at 25%, 75%) */}
              <div className="grid grid-rows-2">
                {sfMatches.map((match) => (
                  <div key={match.id} className="flex items-center py-2">
                    <div className="w-full">
                      <MatchCard match={match} />
                    </div>
                  </div>
                ))}
              </div>

              {/* SF -> Final connector */}
              <BracketPairConnectors
                pairs={[[25, 75, 50]]}
                activeStates={sfActiveStates}
              />

              {/* Grand Final (1 match, center at 50%) */}
              <div className="flex items-center">
                {finalMatch && (
                  <div className="w-full">
                    <MatchCard match={finalMatch} isGrandFinal />
                  </div>
                )}
              </div>

              {/* Final -> Champion connector */}
              <StraightConnector active={Boolean(champion)} />

              {/* Champion slot */}
              <div className="flex items-center">
                <div className="w-full">
                  <ChampionCard champion={champion} />
                </div>
              </div>
            </div>
          </div>

          {/* Tablet / Mobile Vertical Stacked Bracket (no horizontal scrolling) */}
          <div className="mt-6 space-y-6 lg:hidden">
            {visibleMobileRounds.map((round, roundIdx) => {
              const isFinalRound = round.id === "final";
              const showArrowAfter =
                mobileStage === "all" && roundIdx < visibleMobileRounds.length - 1;

              return (
                <div key={round.id} className="space-y-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-semibold tracking-tight text-white">
                        {round.name}
                      </h3>
                      {round.date && (
                        <p className="mt-0.5 font-mono text-[10.5px] text-white/45">{round.date}</p>
                      )}
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#93c5fd]">
                      {round.matchCount} {round.matchCount === 1 ? "match" : "matches"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {round.matches.map((match) => (
                      <div key={match.id} className={isFinalRound ? "sm:col-span-2" : ""}>
                        <MatchCard
                          match={match}
                          isGrandFinal={isFinalRound}
                          showNextHint={!isFinalRound}
                        />
                      </div>
                    ))}
                  </div>

                  {showArrowAfter && (
                    <div
                      aria-hidden="true"
                      className="flex items-center justify-center gap-2 pt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/35"
                    >
                      <span className="h-px w-10 bg-white/15" />
                      <IconArrowDown size={14} stroke={1.6} className="text-[#60a5fa]/70" />
                      <span>Winners advance</span>
                      <span className="h-px w-10 bg-white/15" />
                    </div>
                  )}
                </div>
              );
            })}

            {(mobileStage === "all" || mobileStage === "final") && (
              <div className="pt-2">
                <div
                  aria-hidden="true"
                  className="mb-4 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-white/35"
                >
                  <span className="h-px w-10 bg-white/15" />
                  <IconArrowDown size={14} stroke={1.6} className="text-[#60a5fa]/70" />
                  <span>Crowned champion</span>
                  <span className="h-px w-10 bg-white/15" />
                </div>
                <ChampionCard champion={champion} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
