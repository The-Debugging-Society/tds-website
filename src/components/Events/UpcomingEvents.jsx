import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconCalendarEvent,
  IconCode,
  IconGift,
  IconQrcode,
  IconTournament,
  IconTrophy,
} from "@tabler/icons-react";
import PillButton from "../ui/pill-button";
import eventsData from "../../data/events.json";
import { INSTAGRAM_URL, WHATSAPP_URL } from "../../lib/constants";

gsap.registerPlugin(useGSAP);

function FeaturedUpcomingEvent({ event }) {
  const cardRef = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        cardRef.current,
        { autoAlpha: 0, y: 32 },
        { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out" }
      );
    },
    { scope: cardRef }
  );

  const isOngoing = event.status === "ongoing";

  const details = [
    event.schedule && { icon: IconCalendarEvent, label: "Dates", value: event.schedule },
    event.platform && { icon: IconCode, label: "Platform", value: event.platform },
    event.deadline && {
      icon: IconCalendarEvent,
      label: "Registrations",
      value: isOngoing ? `Closed on ${event.deadline}` : `Live till ${event.deadline}`,
    },
    event.format && { icon: IconTournament, label: "Format", value: event.format },
    event.prizePool && { icon: IconTrophy, label: "Prize pool", value: event.prizePool },
    event.perks && { icon: IconGift, label: "Perks", value: event.perks },
  ].filter(Boolean);

  return (
    <article
      ref={cardRef}
      className="surface-card relative overflow-hidden rounded-2xl border border-white/10 p-[3vw] max-[1025px]:p-[5vw] max-md:p-[5vw]"
    >
      {/* Subtle ambient glow pulled from the poster + brand blue so the card sits naturally on #03050c */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(48%_60%_at_22%_50%,rgba(59,130,246,0.12),rgba(59,130,246,0)_100%)]"
      />
      {event.image && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(60%_70%_at_25%_50%,black,transparent)] [-webkit-mask-image:radial-gradient(60%_70%_at_25%_50%,black,transparent)]"
        >
          <img
            src={event.image}
            alt=""
            className="h-full w-1/2 object-cover opacity-20 blur-[80px] saturate-150"
          />
        </div>
      )}

      <div className="relative grid grid-cols-12 items-center gap-[4vw] max-[1025px]:grid-cols-1 max-[1025px]:gap-[6vw]">
        <div className="col-span-5 max-[1025px]:col-span-1">
          <div className="relative overflow-hidden rounded-xl bg-[#060914] ring-1 ring-inset ring-white/10 shadow-[0_24px_60px_rgba(1,4,16,0.65)]">
            {event.image ? (
              <img
                src={event.image}
                alt={`${event.title} poster`}
                className="block h-auto w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] [transform:scale(1)] hover:[transform:scale(1.02)] motion-reduce:transition-none"
                style={event.imageStyle}
              />
            ) : (
              <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-[1.5vw] p-[2vw] text-center">
                <img
                  src="/tds-logo-transparent.png"
                  alt=""
                  className="w-[30%] opacity-[0.12] [filter:grayscale(1)_brightness(2.2)]"
                />
                <p className="text-[2vw] font-semibold leading-tight text-white/80 max-[1025px]:text-[4vw] max-md:text-[6vw]">
                  {event.title}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="col-span-7 flex flex-col max-[1025px]:col-span-1">
          <p className="flex items-center gap-[0.65vw] font-mono text-[0.9vw] font-medium text-[#3b82f6] max-[1025px]:gap-[1.6vw] max-[1025px]:text-[2.2vw] max-md:gap-2 max-md:text-[3.4vw]">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#3b82f6]" />
            <span>{event.tags.join(" • ")}</span>
          </p>

          <h2 className="mt-[1vw] text-[4vw] font-semibold leading-[1.05] tracking-tight text-white max-[1025px]:mt-[2vw] max-[1025px]:text-[7.5vw] max-md:text-[10vw]">
            {event.title}
          </h2>

          {event.subtitle && (
            <p className="mt-[0.5vw] text-[1.4vw] font-medium leading-[1.35] text-white/85 max-[1025px]:mt-[1.2vw] max-[1025px]:text-[3vw] max-md:text-[4.4vw]">
              {event.subtitle}
            </p>
          )}

          <p className="mt-[1.2vw] max-w-[54ch] text-[1.1vw] leading-[1.6] text-white/70 max-[1025px]:mt-[2.5vw] max-[1025px]:text-[2.5vw] max-md:text-[3.9vw]">
            {event.description}
          </p>

          {event.tagline && (
            <p className="mt-[0.8vw] font-mono text-[0.95vw] italic text-white/55 max-[1025px]:mt-[2vw] max-[1025px]:text-[2.2vw] max-md:text-[3.4vw]">
              &ldquo;{event.tagline}&rdquo;
            </p>
          )}

          {details.length > 0 && (
            <dl className="mt-[2vw] divide-y divide-white/10 border-y border-white/10 max-[1025px]:mt-[5vw]">
              {details.map(({ icon: Icon, label, value }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-[1vw] max-[1025px]:py-[2.6vw] max-md:py-3.5"
                >
                  <dt className="flex items-center gap-[0.7vw] font-mono text-[0.9vw] text-white/55 max-[1025px]:gap-2 max-[1025px]:text-[2.2vw] max-md:text-[3.4vw]">
                    <Icon aria-hidden="true" className="size-[1.25em] shrink-0 text-[#3b82f6]" stroke={1.6} />
                    <span>{label}</span>
                  </dt>
                  <dd className="text-right text-[1.05vw] font-medium text-white max-[1025px]:text-[2.4vw] max-md:text-[3.6vw]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-[2.2vw] flex flex-wrap items-center gap-[1.8vw] max-[1025px]:mt-[5vw] max-[1025px]:gap-[4vw]">
            {event.title === "DSA Battlegrounds" ? (
              <PillButton to="/dsa-battlegrounds/bracket">
                View Tournament Bracket
              </PillButton>
            ) : isOngoing && event.resultsPath ? (
              <>
                <PillButton to={event.resultsPath}>Round 1 results</PillButton>
                {event.link && (
                  <a
                    href={event.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline inline-flex items-center gap-1.5 text-[1.05vw] font-medium text-white max-[1025px]:text-[2.4vw] max-md:text-[3.8vw]"
                  >
                    View on Unstop
                    <IconArrowUpRight aria-hidden="true" size={16} stroke={1.8} />
                  </a>
                )}
              </>
            ) : (
              <>
                <PillButton href={event.link || INSTAGRAM_URL}>
                  {event.link ? "Register now" : "Follow for updates"}
                </PillButton>
                {event.resultsPath && (
                  <Link
                    to={event.resultsPath}
                    className="link-underline inline-flex items-center gap-1.5 text-[1.05vw] font-medium text-white max-[1025px]:text-[2.4vw] max-md:text-[3.8vw]"
                  >
                    Round 1 results
                    <IconArrowRight aria-hidden="true" size={16} stroke={1.8} />
                  </Link>
                )}
                {event.registrationNote && (
                  <p className="inline-flex items-center gap-[0.6vw] font-mono text-[0.9vw] text-white/65 max-[1025px]:gap-2 max-[1025px]:text-[2.2vw] max-md:text-[3.4vw]">
                    <IconQrcode aria-hidden="true" className="size-[1.3em] shrink-0 text-[#3b82f6]" stroke={1.6} />
                    <span>{event.registrationNote}</span>
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function UpcomingEvents() {
  const events = eventsData.upcoming;

  if (events.length === 1) return <FeaturedUpcomingEvent event={events[0]} />;
  if (events.length > 1) {
    return (
      <div className="flex flex-col gap-[3vw] max-[1025px]:gap-[6vw]">
        {events.map((event) => (
          <FeaturedUpcomingEvent key={event.title} event={event} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-[1.5vw] surface-card rounded-2xl border border-white/10 px-[4vw] py-[6vw] text-center max-[1025px]:gap-[4vw] max-[1025px]:py-[12vw]">
      <p className="text-[3vw] font-semibold leading-tight tracking-tight max-[1025px]:text-[6vw] max-md:text-[8vw]">
        Nothing scheduled right now
      </p>
      <p className="max-w-[46ch] text-[1.15vw] leading-[1.6] text-white/70 max-[1025px]:text-[2.6vw] max-md:text-[4vw]">
        New events are announced in our WhatsApp community first. Join to hear about the next one.
      </p>
      <div className="mt-[1vw] max-[1025px]:mt-[2vw]">
        <PillButton href={WHATSAPP_URL}>Join the community</PillButton>
      </div>
    </div>
  );
}

export default UpcomingEvents;
