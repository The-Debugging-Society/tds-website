import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  IconArrowLeft,
  IconCalendarEvent,
  IconGift,
  IconSnowflake,
  IconTrophy,
  IconUsers,
} from "@tabler/icons-react";
import TextReveal from "../components/ui/text-reveal";
import SectionLabel from "../components/ui/section-label";
import StringLine from "../components/ui/string-line";
import PillButton from "../components/ui/pill-button";
import { InteractiveSnowfall } from "../components/Events/InteractiveSnow";
import CodeSolsticeResultsTable from "../components/Events/CodeSolsticeResultsTable";
import resultsData from "../data/codesolsticeRound2.json";
import { INSTAGRAM_URL } from "../lib/constants";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function CodeSolsticeResults() {
  const pageRef = useRef(null);
  const dividerRef = useRef(null);
  const statRef = useRef(null);

  const teams = resultsData.teams || [];
  const hasResults = teams.length > 0;
  const totalTeams = resultsData.totalTeams;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${resultsData.eventTitle} ${resultsData.roundLabel} | TDS`;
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

      // Matches TeamRoster.jsx on the About page: draws the string line in from the left on scroll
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
    { icon: IconCalendarEvent, label: "Stage", value: resultsData.roundShort || "Round 2" },
    { icon: IconUsers, label: "Total Teams", value: totalTeams ? totalTeams.toLocaleString("en-IN") : `${teams.length}` },
    { icon: IconTrophy, label: "Prize Pool", value: resultsData.prizePool || "30K" },
    { icon: IconGift, label: "Perks", value: resultsData.perks || "Certificates & Goodies" },
  ];

  return (
    <main
      ref={pageRef}
      className="surface relative w-full overflow-x-clip text-white"
      style={{ "--glow-pos": "75% 14vw", "--glow-size": "55vw 34vw" }}
    >
      {/* Interactive snowfall canvas (pointer-events-none so controls and StringLine stay unobstructed) */}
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
            <SectionLabel path="codesolstice/round-2" animateOnScroll={false} className="mb-4" />

            <TextReveal stagger={0.015} animateOnScroll={false}>
              <h1 className="text-[clamp(3.1rem,7.8vw,7.4rem)] font-semibold leading-[0.92] tracking-[-0.03em] text-white">
                {resultsData.eventTitle}
              </h1>
            </TextReveal>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-[clamp(1.4rem,2.7vw,2.45rem)] font-medium leading-[1.1] tracking-tight text-white/75">
                {resultsData.roundLabel}
              </p>
              <span aria-hidden="true" className="hidden h-px w-10 bg-white/25 sm:block" />
              <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-[#93c5fd]">
                <IconSnowflake aria-hidden="true" size={14} stroke={1.7} className="text-[#60a5fa]" />
                The Debugging Society
              </p>
            </div>

            <div className="mt-6 max-w-[56ch]">
              <TextReveal splitBy="lines" animateOnScroll={false} delay={0.2}>
                <p className="text-[clamp(1rem,1.2vw,1.1875rem)] leading-[1.6] text-white/75">
                  {hasResults
                    ? resultsData.roundTagline ||
                      "Teams advancing from Round 2 of The Debugging Society's winter virtual hackathon."
                    : "Official Round 2 shortlist for The Debugging Society's winter virtual hackathon."}
                </p>
              </TextReveal>
            </div>

            {resultsData.tagline && (
              <p className="mt-3.5 font-mono text-xs italic text-[#93c5fd]/80 sm:text-sm">
                &ldquo;{resultsData.tagline}&rdquo;
              </p>
            )}
          </div>

          {/* Clean editorial count lockup directly on the canvas */}
          <div ref={statRef} className="col-span-5 max-[1025px]:col-span-1">
            <div className="flex flex-col items-start lg:items-end lg:border-l lg:border-white/10 lg:pl-10 lg:text-right">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#93c5fd]">
                Qualified Teams
              </p>
              <p className="mt-2 flex items-baseline gap-3">
                <span className="text-[clamp(4.5rem,8vw,7.5rem)] font-semibold leading-[0.88] tracking-[-0.04em] text-white tabular-nums">
                  {hasResults ? teams.length : "—"}
                </span>
                {totalTeams && (
                  <span className="font-mono text-[clamp(1.1rem,1.6vw,1.5rem)] text-white/45 tabular-nums">
                    / {totalTeams.toLocaleString("en-IN")}
                  </span>
                )}
              </p>
              <p className="mt-3 max-w-[28ch] text-sm leading-relaxed text-white/60">
                {hasResults && totalTeams
                  ? `Selected out of ${totalTeams.toLocaleString("en-IN")} competing teams`
                  : "Shortlisted for the next round"}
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

      {/* z-30 keeps the full 100px hit zone & bow unobstructed above the adjacent z-20 sections (identical to About page) */}
      <div className="relative z-30 px-[4vw] max-[1025px]:px-[5vw]">
        <div ref={dividerRef} className="origin-left">
          <StringLine note={0} />
        </div>
      </div>

      {/* Results List */}
      <section
        aria-labelledby="round-2-shortlist-heading"
        className="relative z-20 px-[4vw] py-[5vw] max-[1025px]:px-[5vw] max-[1025px]:py-[10vw]"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel path="shortlist" className="mb-3" />
            <h2
              id="round-2-shortlist-heading"
              className="text-[clamp(2.25rem,4.6vw,4.25rem)] font-semibold leading-[1] tracking-tight text-white"
            >
              Qualified Teams
            </h2>
          </div>
          <p className="max-w-[38ch] text-sm leading-relaxed text-white/60 sm:text-right">
            Congratulations to every team advancing from Round 2. Press{" "}
            <kbd className="rounded border border-white/20 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-white/85">
              /
            </kbd>{" "}
            to jump straight to search.
          </p>
        </div>

        <CodeSolsticeResultsTable
          teams={teams}
          totalTeams={totalTeams}
          showPodium={Boolean(resultsData.showPodium)}
          roundLabel={resultsData.roundShort || "Round 2"}
        />
      </section>

      {/* Grand Closing Card */}
      <section
        aria-labelledby="codesolstice-next-steps-heading"
        className="relative z-20 px-[4vw] pb-[8vw] max-[1025px]:px-[5vw] max-[1025px]:pb-[16vw]"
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
              <SectionLabel path="next-steps" className="mb-3 !text-[#bfdbfe]" />
              <h2
                id="codesolstice-next-steps-heading"
                className="max-w-[18ch] text-[clamp(1.85rem,3.6vw,3.15rem)] font-semibold leading-[1.06] tracking-tight text-white"
              >
                Congratulations to the {hasResults ? `${teams.length} ` : ""}qualified teams.
              </h2>
              <p className="mt-4 max-w-[58ch] text-[clamp(0.95rem,1.15vw,1.1rem)] leading-[1.65] text-white/80">
                {resultsData.nextStep}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <PillButton href={INSTAGRAM_URL}>Follow us</PillButton>
              {resultsData.unstopUrl && (
                <PillButton
                  href={resultsData.unstopUrl}
                  bgColor="rgba(255,255,255,0.12)"
                  textColor="#ffffff"
                  fillColor="#03050c"
                >
                  View on Unstop
                </PillButton>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
