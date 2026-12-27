/* eslint-disable react/prop-types */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  IconAward,
  IconCircleCheck,
  IconClock,
  IconSearch,
  IconSnowflake,
  IconSparkles,
  IconTrophy,
  IconX,
} from "@tabler/icons-react";
import PillButton from "../ui/pill-button";
import { InteractiveSnowCap } from "./InteractiveSnow";
import { INSTAGRAM_URL } from "../../lib/constants";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const COLLATOR = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

const COLUMN_DEFS = [
  { key: "rank", label: "Rank", type: "number" },
  { key: "teamName", label: "Team", type: "text", isPrimary: true },
  { key: "leader", label: "Team Lead", type: "text" },
  { key: "members", label: "Members", type: "text" },
  { key: "track", label: "Track", type: "text" },
  { key: "college", label: "Institution", type: "text" },
  { key: "score", label: "Score", type: "number" },
  { key: "status", label: "Status", type: "text" },
  { key: "remarks", label: "Remarks", type: "text" },
];

function formatValue(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeSearchText(value) {
  return String(value)
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

function getStatusPresentation(status) {
  const normalized = formatValue(status).toLowerCase();
  if (normalized.includes("win") || normalized.includes("1st") || normalized.includes("2nd") || normalized.includes("3rd")) {
    return {
      icon: IconTrophy,
      classes: "border-[#60a5fa]/50 bg-[#1d4ed8]/25 text-[#dbeafe]",
      iconClass: "text-[#93c5fd]",
    };
  }
  if (normalized.includes("final") || normalized.includes("shortlist") || normalized.includes("qualif") || normalized.includes("select")) {
    return {
      icon: IconCircleCheck,
      classes: "border-[#3b82f6]/45 bg-[#3b82f6]/15 text-[#bfdbfe]",
      iconClass: "text-[#60a5fa]",
    };
  }
  if (normalized.includes("wait") || normalized.includes("hold") || normalized.includes("review")) {
    return {
      icon: IconClock,
      classes: "border-white/25 bg-white/[0.06] text-white/85",
      iconClass: "text-white/70",
    };
  }
  return {
    icon: IconSparkles,
    classes: "border-white/20 bg-white/[0.05] text-white/85",
    iconClass: "text-[#60a5fa]",
  };
}

function StatusBadge({ status }) {
  const label = formatValue(status);
  if (!label) return <span className="text-white/35">—</span>;
  const { icon: Icon, classes, iconClass } = getStatusPresentation(label);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-medium ${classes}`}>
      <Icon aria-hidden="true" size={14} stroke={1.8} className={`shrink-0 ${iconClass}`} />
      <span>{label}</span>
    </span>
  );
}

function TopPodium({ teams }) {
  const topThree = teams.slice(0, 3);
  if (topThree.length === 0) return null;

  return (
    <div className="mb-6 grid grid-cols-3 gap-4 max-[1025px]:grid-cols-1">
      {topThree.map((team, idx) => {
        const displayRank = String(team.rank ?? idx + 1).padStart(2, "0");
        const isFirst = idx === 0;
        return (
          <article
            key={team.teamId || team.teamName || idx}
            className={`relative overflow-hidden rounded-2xl border p-5 ${
              isFirst
                ? "surface-blue-card border-[#60a5fa]/40"
                : "surface-card border-white/15"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-[#93c5fd]">
                <IconAward aria-hidden="true" size={16} stroke={1.7} />
                Rank #{displayRank}
              </span>
              {team.score !== undefined && team.score !== "" && (
                <span className="font-mono text-xs tabular-nums text-white/75">
                  Score: <strong className="font-semibold text-white">{team.score}</strong>
                </span>
              )}
            </div>
            <h3 className="mt-4 text-[clamp(1.25rem,1.9vw,1.65rem)] font-semibold leading-tight tracking-tight text-white">
              {team.teamName}
            </h3>
            {team.projectTitle && (
              <p className="mt-1.5 text-sm text-white/75">{team.projectTitle}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs text-white/65">
              <span>{team.leader || formatValue(team.members) || team.college || "Qualified Team"}</span>
              {team.track && <span className="font-mono text-[#93c5fd]">{team.track}</span>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

/**
 * Elevated 3-column TDS surface-card grid with subtle scroll-in stagger,
 * pointer-tracked radial spotlight glow, snowflake badge, and bottom sweep.
 */
function ShortlistGrid({ teams, isSearching, hasMultipleStatuses }) {
  const gridRef = useRef(null);

  useGSAP(
    () => {
      if (isSearching || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const cards = gridRef.current?.querySelectorAll("[data-team-card]");
      if (!cards?.length) return;
      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) =>
          gsap.fromTo(
            batch,
            { y: 20, opacity: 0.4 },
            { y: 0, opacity: 1, duration: 0.6, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" }
          ),
      });
    },
    { scope: gridRef }
  );

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
  };

  return (
    <ol
      ref={gridRef}
      aria-label="Qualified teams"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {teams.map((team) => {
        const numDisplay = String(team.displayNumber).padStart(2, "0");
        const rowKey = team.id || team.teamId || `${team.teamName}-${team._originalIndex}`;
        const statusLabel = formatValue(team.status) || "Qualified";

        return (
          <li
            key={rowKey}
            data-team-card
            onPointerMove={handleCardMove}
            className={`solstice-team-card group flex min-h-[126px] flex-col justify-between gap-5 overflow-hidden rounded-xl border p-6 transition-[border-color,transform] duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
              isSearching
                ? "surface-blue-card border-[#60a5fa]/50"
                : "surface-card border-white/10 hover:border-[#60a5fa]/45"
            }`}
          >
            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold tabular-nums tracking-[0.08em] text-[#93c5fd]">
                #{numDisplay}
              </span>
              {hasMultipleStatuses ? (
                <StatusBadge status={statusLabel} />
              ) : (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-white/50">
                  <IconSnowflake
                    aria-hidden="true"
                    size={13}
                    stroke={1.7}
                    className="text-[#60a5fa] transition-transform duration-500 group-hover:rotate-45 motion-reduce:transition-none"
                  />
                  <span>{statusLabel}</span>
                </span>
              )}
            </div>

            <div className="relative z-10 min-w-0">
              <h3 className="break-words text-[clamp(1.2rem,1.5vw,1.45rem)] font-semibold leading-[1.2] tracking-tight text-white">
                {team.teamName}
              </h3>
              {team.projectTitle && (
                <p className="mt-1.5 text-xs leading-relaxed text-white/65">{team.projectTitle}</p>
              )}
            </div>

            {/* Subtle giant background number watermark for editorial depth */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 right-3 select-none font-mono text-[4.5rem] font-bold leading-none text-white/[0.025] tabular-nums transition-colors duration-300 group-hover:text-[#60a5fa]/[0.07]"
            >
              {numDisplay}
            </span>

            {/* Signature TDS blue hairline sweep on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-[linear-gradient(90deg,#2563eb_0%,#93c5fd_100%)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 motion-reduce:transition-none"
            />
          </li>
        );
      })}
    </ol>
  );
}

export default function CodeSolsticeResultsTable({
  teams = [],
  totalTeams,
  showPodium = false,
  roundLabel = "Round 1",
}) {
  const searchId = useId();
  const inputRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Press `/` anywhere outside form inputs to jump straight into search
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sorted alphabetically (natural, case-insensitive) with 01..N numbering
  const indexedTeams = useMemo(() => {
    const sortedAlpha = [...teams].sort((a, b) =>
      COLLATOR.compare(formatValue(a.teamName), formatValue(b.teamName))
    );
    return sortedAlpha.map((team, idx) => ({
      ...team,
      _originalIndex: idx,
      displayNumber: team.rank ?? idx + 1,
    }));
  }, [teams]);

  const hasMultipleStatuses = useMemo(
    () => new Set(indexedTeams.map((t) => formatValue(t.status)).filter(Boolean)).size > 1,
    [indexedTeams]
  );

  const hasExplicitRanks = useMemo(
    () => indexedTeams.some((t) => t.rank !== undefined && t.rank !== null && t.rank !== ""),
    [indexedTeams]
  );

  const visibleColumns = useMemo(() => {
    if (indexedTeams.length === 0) return [];
    return COLUMN_DEFS.filter((col) => {
      if (col.key === "teamName") return true;
      if (col.key === "rank") return true;
      return indexedTeams.some((t) => formatValue(t[col.key]) !== "");
    }).map((col) => (col.key === "rank" && !hasExplicitRanks ? { ...col, label: "#" } : col));
  }, [indexedTeams, hasExplicitRanks]);

  const isRichTabularDataset = useMemo(
    () =>
      visibleColumns.some((col) =>
        ["leader", "members", "track", "college", "score", "remarks"].includes(col.key)
      ),
    [visibleColumns]
  );

  const searchPlaceholder = useMemo(() => {
    const extraFields = visibleColumns
      .filter((col) => ["leader", "members", "track", "college"].includes(col.key))
      .map((col) => col.label.toLowerCase());
    if (extraFields.length === 0) return "Search by team name or #...";
    return `Search by team, ${extraFields.join(", ")}...`;
  }, [visibleColumns]);

  const filteredTeams = useMemo(() => {
    const query = normalizeSearchText(searchQuery.trim());
    if (!query) return indexedTeams;
    return indexedTeams.filter((team) => {
      const numStr = String(team.displayNumber);
      const paddedNumStr = numStr.padStart(2, "0");
      const searchable = normalizeSearchText(
        [
          numStr,
          paddedNumStr,
          `#${paddedNumStr}`,
          team.teamId,
          team.teamName,
          team.leader,
          formatValue(team.members),
          team.track,
          team.projectTitle,
          team.college,
          team.status,
          team.remarks,
        ]
          .filter(Boolean)
          .join(" ")
      );
      return searchable.includes(query);
    });
  }, [indexedTeams, searchQuery]);

  if (indexedTeams.length === 0) {
    return (
      <div className="surface-card relative rounded-2xl border border-white/10 px-6 py-12 md:px-12 md:py-16">
        <InteractiveSnowCap />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl bg-[radial-gradient(50%_65%_at_50%_0%,rgba(59,130,246,0.14),rgba(59,130,246,0)_100%)]"
        />
        <div className="relative mx-auto flex max-w-[54ch] flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 font-mono text-xs font-medium text-[#93c5fd]">
            <IconSnowflake aria-hidden="true" size={14} stroke={1.7} />
            <span>Awaiting {roundLabel} list</span>
          </p>
          <h3 className="mt-5 text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-tight text-white">
            The shortlist will appear here
          </h3>
          <p className="mt-4 text-[clamp(1rem,1.15vw,1.125rem)] leading-[1.6] text-white/75">
            We are finalizing the CodeSolstice Round 1 evaluations. Once published, you will be able to search and
            verify qualified teams right here.
          </p>
          <div className="mt-8">
            <PillButton href={INSTAGRAM_URL}>Follow us</PillButton>
          </div>
        </div>
      </div>
    );
  }

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="relative pt-3">
      <div className="surface-card relative rounded-[1.5rem] border border-white/15 p-5 sm:p-7 md:p-9 shadow-[0_30px_90px_rgba(1,4,16,0.6)]">
        <InteractiveSnowCap />

        <div className="space-y-7">
          {showPodium && <TopPodium teams={indexedTeams} />}

          {/* Precision Command Search Bar */}
          <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full sm:max-w-lg">
              <label
                htmlFor={searchId}
                className="mb-2 block font-mono text-[11px] uppercase tracking-[0.08em] text-[#93c5fd]"
              >
                Find your team
              </label>
              <div className="relative flex items-center">
                <IconSearch
                  aria-hidden="true"
                  size={18}
                  stroke={1.7}
                  className="pointer-events-none absolute left-4 text-white/50"
                />
                <input
                  ref={inputRef}
                  id={searchId}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && searchQuery) {
                      e.preventDefault();
                      setSearchQuery("");
                    }
                  }}
                  placeholder={searchPlaceholder}
                  className="min-h-12 w-full rounded-xl border border-white/20 bg-[#050814]/90 py-3 pl-11 pr-12 text-sm text-white placeholder:text-white/45 transition-colors focus-visible:border-[#60a5fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6]"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-1.5 flex size-9 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
                  >
                    <IconX aria-hidden="true" size={16} stroke={1.8} />
                  </button>
                ) : (
                  <kbd
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 hidden rounded border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] text-white/45 sm:inline-block"
                  >
                    /
                  </kbd>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 pb-1">
              <p role="status" className="font-mono text-xs text-white/70 tabular-nums sm:text-sm">
                {isSearching ? (
                  <>
                    Showing <span className="font-semibold text-white">{filteredTeams.length}</span> of{" "}
                    <span className="font-semibold text-white">{indexedTeams.length}</span> teams
                  </>
                ) : totalTeams ? (
                  <>
                    <span className="font-semibold text-white">{indexedTeams.length}</span> out of{" "}
                    <span className="font-semibold text-white">{totalTeams.toLocaleString("en-IN")}</span> teams
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-white">{indexedTeams.length}</span> qualified teams
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Results Display */}
          {filteredTeams.length === 0 ? (
            <div className="surface-card flex flex-col items-center justify-center rounded-xl border border-white/10 px-6 py-16 text-center">
              <p className="text-xl font-semibold text-white">No matching teams found</p>
              <p className="mt-2 max-w-[44ch] text-sm text-white/65">
                Try checking your spelling or searching by team number.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-6 min-h-11 rounded-full border border-white/25 bg-white/10 px-6 py-2 font-mono text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6]"
              >
                Show all teams
              </button>
            </div>
          ) : !isRichTabularDataset ? (
            <ShortlistGrid
              teams={filteredTeams}
              isSearching={isSearching}
              hasMultipleStatuses={hasMultipleStatuses}
            />
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="codesolstice-results-caption"
              className="tds-table-wrapper rounded-xl border border-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6]"
            >
              <table className="tds-results-table w-full text-left">
                <caption id="codesolstice-results-caption" className="visually-hidden">
                  CodeSolstice Round 1 shortlisted teams
                </caption>
                <thead>
                  <tr>
                    {visibleColumns.map((col) => {
                      const widthClass =
                        col.key === "rank"
                          ? "w-24"
                          : col.key === "status"
                            ? "w-44"
                            : col.key === "score"
                              ? "w-28"
                              : "";
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          className={`px-5 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.06em] text-white/65 ${widthClass}`}
                        >
                          {col.label}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {filteredTeams.map((team) => {
                    const rowKey = team.id || team.teamId || `${team.teamName}-${team._originalIndex}`;
                    const rankDisplay = String(team.displayNumber).padStart(2, "0");

                    return (
                      <tr key={rowKey}>
                        {visibleColumns.map((col) => {
                          if (col.isPrimary) {
                            return (
                              <th
                                key={col.key}
                                scope="row"
                                className="px-5 py-4 text-left font-normal"
                              >
                                <div className="flex flex-wrap items-baseline gap-2.5">
                                  <span className="text-[clamp(1rem,1.2vw,1.15rem)] font-semibold tracking-tight text-white">
                                    {team.teamName}
                                  </span>
                                  {team.teamId && (
                                    <span className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#93c5fd]">
                                      {team.teamId}
                                    </span>
                                  )}
                                </div>
                                {team.projectTitle && (
                                  <p className="mt-1 text-xs leading-relaxed text-white/65">
                                    {team.projectTitle}
                                  </p>
                                )}
                              </th>
                            );
                          }

                          if (col.key === "rank") {
                            return (
                              <td
                                key={col.key}
                                data-label={hasExplicitRanks ? "Rank" : "No."}
                                className="px-5 py-4 font-mono text-sm font-semibold tabular-nums text-[#60a5fa]"
                              >
                                {hasExplicitRanks ? `#${rankDisplay}` : rankDisplay}
                              </td>
                            );
                          }

                          if (col.key === "status") {
                            return (
                              <td key={col.key} data-label={col.label} className="px-5 py-4">
                                <StatusBadge status={team.status} />
                              </td>
                            );
                          }

                          if (col.key === "track") {
                            return (
                              <td key={col.key} data-label={col.label} className="px-5 py-4 font-mono text-xs text-[#93c5fd]">
                                {formatValue(team.track) || <span className="text-white/35">—</span>}
                              </td>
                            );
                          }

                          if (col.key === "score") {
                            return (
                              <td
                                key={col.key}
                                data-label={col.label}
                                className="px-5 py-4 font-mono text-sm font-medium tabular-nums text-white"
                              >
                                {formatValue(team.score) || <span className="text-white/35">—</span>}
                              </td>
                            );
                          }

                          return (
                            <td
                              key={col.key}
                              data-label={col.label}
                              className="px-5 py-4 text-sm leading-relaxed text-white/80"
                            >
                              {formatValue(team[col.key]) || <span className="text-white/35">—</span>}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
