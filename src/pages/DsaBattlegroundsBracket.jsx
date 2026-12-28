import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  IconArrowLeft,
  IconCode,
  IconSnowflake,
  IconSwords,
  IconTournament,
  IconUsers,
} from "@tabler/icons-react";
import TextReveal from "../components/ui/text-reveal";
import SectionLabel from "../components/ui/section-label";
import StringLine from "../components/ui/string-line";
import PillButton from "../components/ui/pill-button";
import { InteractiveSnowfall } from "../components/Events/InteractiveSnow";
import TournamentBracket from "../components/Events/TournamentBracket";
import bracketData from "../data/dsaBattlegroundsBracket.json";
import { INSTAGRAM_URL } from "../lib/constants";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function DsaBattlegroundsBracket() {
  const pageRef = useRef(null);
  const dividerRef = useRef(null);
  const statRef = useRef(null);

  const { completedMatches, totalMatches, hasChampion, tournamentStatus, finalistsCount } = useMemo(() => {
    const safeRounds = Array.isArray(bracketData?.rounds) ? bracketData.rounds : [];
    const safeParticipants = Array.isArray(bracketData?.selectedParticipants)
      ? bracketData.selectedParticipants
      : [];
    const participantById = new Map(safeParticipants.filter((p) => p?.id).map((p) => [p.id, p]));
    const allMatches = safeRounds.flatMap((r) => r?.matches || []).filter((m) => m?.id);
    const matchById = new Map(allMatches.map((m) => [m.id, m]));
    const norm = (v) => String(v ?? "").trim().toLowerCase();

    const getWinner = (match, visited = new Set()) => {
      if (!match?.winnerId || visited.has(match.id)) return null;
      visited.add(match.id);
      const ref = norm(match.winnerId);
      for (const slot of match.participants || []) {
        if (!slot) continue;
        const linked = slot.participantId ? participantById.get(slot.participantId) : null;
        let name = String(slot.name ?? "").trim() || String(linked?.name ?? "").trim();
        let pid = slot.participantId || null;
        if (!name && slot.sourceMatchId && matchById.has(slot.sourceMatchId)) {
          const up = getWinner(matchById.get(slot.sourceMatchId), new Set(visited));
          if (up) {
            name = up.name;
            pid = pid || up.participantId || null;
          }
        }
        if (
          name &&
          ((slot.id && norm(slot.id) === ref) ||
            (pid && norm(pid) === ref) ||
            norm(name) === ref)
        ) {
          return { name, participantId: pid };
        }
      }
      return null;
    };

    const completed = allMatches.filter((m) => Boolean(getWinner(m))).length;
    const total = bracketData?.totalMatches || allMatches.length || 7;
    const finalMatch = matchById.get("final-1");
    const crowned = Boolean((finalMatch && getWinner(finalMatch)) || bracketData?.champion);
    const finalists = safeParticipants.length || bracketData?.selectedCount || 8;

    let statusLabel = "Pairings Pending";
    if (crowned) statusLabel = "Completed";
    else if (completed > 0) statusLabel = "In Progress";
    else if (bracketData?.pairingsAnnounced) statusLabel = "Pairings Live";

    return {
      completedMatches: completed,
      totalMatches: total,
      hasChampion: crowned,
      tournamentStatus: statusLabel,
      finalistsCount: finalists,
    };
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${bracketData.eventTitle} Bracket | TDS`;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      if (statRef.current) {
        gsap.fromTo(
          statRef.current,
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.85, ease: "power3.out", delay: 0.2 }
        );
      }

      if (dividerRef.current) {
        gsap.fromTo(
          dividerRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.8,
            ease: "power2.inOut",
            scrollTrigger: { trigger: dividerRef.current, start: "top 85%", once: true },
          }
        );
      }
    },
    { scope: pageRef }
  );

  const overviewStats = [
    { icon: IconUsers, label: "Finalists", value: `${finalistsCount} Selected` },
    { icon: IconTournament, label: "Format", value: "Single Elimination" },
    { icon: IconSwords, label: "Matches", value: `${totalMatches} Total (4 · 2 · 1)` },
    { icon: IconCode, label: "Platform", value: bracketData.platform || "HackerRank" },
  ];

  const closingHeading = hasChampion
    ? "Congratulations to our Champion."
    : completedMatches > 0
      ? "The knockout rounds are underway."
      : "The tournament begins with the Quarterfinals.";

  return (
    <main
      ref={pageRef}
      className="surface relative w-full overflow-x-clip text-white"
      style={{ "--glow-pos": "74% 14vw", "--glow-size": "56vw 35vw" }}
    >
      {/* Reuse CodeSolstice's interactive snowfall canvas unchanged */}
      <InteractiveSnowfall />

      {/* Monumental Hero Stage */}
      <section className="relative z-20 px-[4vw] pb-[4.5vw] pt-[3vw] max-[1025px]:px-[5vw] max-[1025px]:pb-[8vw] max-[1025px]:pt-[6vw]">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Link
            to="/events"
            className="link-underline inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-white/70 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3b82f6]"
          >
            <IconArrowLeft aria-hidden="true" size={15} stroke={1.8} />
            Back to events
          </Link>
        </div>

        <div className="grid grid-cols-12 items-end gap-[4vw] max-[1025px]:grid-cols-1 max-[1025px]:gap-10">
          <div className="col-span-7 max-[1025px]:col-span-1">
            <SectionLabel
              path="dsa-battlegrounds/bracket"
              animateOnScroll={false}
              className="mb-4"
            />

            <TextReveal stagger={0.015} animateOnScroll={false}>
              <h1 className="pb-[0.08em] text-[clamp(2.8rem,6.8vw,6.4rem)] font-semibold leading-[1.16] tracking-[-0.03em] text-white">
                {bracketData.eventTitle}
              </h1>
            </TextReveal>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-[clamp(1.35rem,2.5vw,2.2rem)] font-medium leading-[1.1] tracking-tight text-white/75">
                Tournament Bracket
              </p>
              <span aria-hidden="true" className="hidden h-px w-10 bg-white/25 sm:block" />
              <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-[#93c5fd]">
                <IconSnowflake aria-hidden="true" size={14} stroke={1.7} className="text-[#60a5fa]" />
                The Debugging Society
              </p>
            </div>

            <div className="mt-6 max-w-[58ch]">
              <TextReveal splitBy="lines" animateOnScroll={false} delay={0.2}>
                <p className="text-[clamp(1rem,1.2vw,1.15rem)] leading-[1.6] text-white/75">
                  Eight finalists enter the knockout stage across Quarterfinals, Semifinals, and the Grand Final.
                  Every match is single elimination — win to advance, lose and you&apos;re out.
                </p>
              </TextReveal>
            </div>

            {bracketData.tagline && (
              <p className="mt-3.5 font-mono text-xs italic text-[#93c5fd]/80 sm:text-sm">
                &ldquo;{bracketData.tagline}&rdquo;
              </p>
            )}
          </div>

          {/* Editorial knockout progression lockup */}
          <div ref={statRef} className="col-span-5 max-[1025px]:col-span-1">
            <div className="flex flex-col items-start lg:items-end lg:border-l lg:border-white/10 lg:pl-10 lg:text-right">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#93c5fd]">
                {tournamentStatus}
              </p>
              <p className="mt-2 flex items-baseline gap-3">
                <span className="text-[clamp(4rem,7.2vw,6.8rem)] font-semibold leading-[0.88] tracking-[-0.04em] text-white tabular-nums">
                  {bracketData.bracketSize || 8}
                </span>
                <span className="font-mono text-[clamp(1.1rem,1.6vw,1.45rem)] text-white/45 tabular-nums">
                  → 4 → 2 → 1
                </span>
              </p>
              <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-white/60">
                {completedMatches > 0
                  ? `${completedMatches} of ${totalMatches} knockout matches completed`
                  : bracketData.pairingsAnnounced
                    ? "All quarterfinal matchups announced · Matches pending"
                    : `All ${finalistsCount} finalists selected · Match pairings to be decided`}
              </p>
            </div>
          </div>
        </div>

        {/* Architectural Spec Strip */}
        <dl className="mt-10 grid grid-cols-2 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#070c1a]/70 backdrop-blur-md md:grid-cols-4 md:divide-x md:divide-y-0">
          {overviewStats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="px-5 py-5 sm:px-7">
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#93c5fd]">
                <Icon aria-hidden="true" size={14} stroke={1.7} className="shrink-0 text-[#3b82f6]" />
                <span>{label}</span>
              </dt>
              <dd className="mt-2 text-lg font-semibold leading-snug tracking-tight text-white tabular-nums sm:text-xl">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* z-30 keeps the full 100px hit zone unobstructed above adjacent z-20 sections */}
      <div className="relative z-30 px-[4vw] max-[1025px]:px-[5vw]">
        <div ref={dividerRef} className="origin-left">
          <StringLine note={0} />
        </div>
      </div>

      {/* Tournament Bracket Section */}
      <section
        aria-labelledby="knockout-bracket-heading"
        className="relative z-20 px-[4vw] py-[5vw] max-[1025px]:px-[5vw] max-[1025px]:py-[10vw]"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel path="knockout-bracket" className="mb-3" />
            <h2
              id="knockout-bracket-heading"
              className="text-[clamp(2.1rem,4.4vw,3.9rem)] font-semibold leading-[1] tracking-tight text-white"
            >
              Road to the Final
            </h2>
          </div>
          <p className="max-w-[40ch] text-sm leading-relaxed text-white/60 sm:text-right">
            Single-elimination bracket across {totalMatches} matches. Empty slots will update once pairings and
            match results are announced.
          </p>
        </div>

        <TournamentBracket data={bracketData} />
      </section>

      {/* Grand Closing Card */}
      <section
        aria-labelledby="dsa-battlegrounds-updates-heading"
        className="relative z-20 px-[4vw] pb-4 max-[1025px]:px-[5vw] max-[1025px]:pb-4"
      >
        <div className="surface-blue-card relative overflow-hidden rounded-[1.75rem] border border-[#93c5fd]/25 p-8 sm:p-10 md:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 text-white/[0.05]"
          >
            <IconSnowflake size={320} stroke={0.8} />
          </div>

          <div className="relative flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <div>
              <SectionLabel path="updates" className="mb-3 !text-[#bfdbfe]" />
              <h2
                id="dsa-battlegrounds-updates-heading"
                className="max-w-[20ch] text-[clamp(1.85rem,3.6vw,3.15rem)] font-semibold leading-[1.06] tracking-tight text-white"
              >
                {closingHeading}
              </h2>
              <p className="mt-4 max-w-[58ch] text-[clamp(0.95rem,1.15vw,1.1rem)] leading-[1.65] text-white/80">
                {bracketData.nextStep}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <PillButton href={INSTAGRAM_URL}>Follow us</PillButton>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}