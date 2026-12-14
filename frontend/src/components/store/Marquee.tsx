/**
 * A slow band of words that drifts across the page. Pauses while the mouse is over it,
 * and stands still for visitors who prefer less motion.
 */
export function Marquee({ items, speed = 45 }: { items: string[]; speed?: number }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <li key={i} className="flex items-center">
          <span className="display whitespace-nowrap px-8 text-[2rem] md:text-[2.6rem]">{item}</span>
          <span className="size-2 rounded-full bg-ink/70" aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="group overflow-hidden border-y border-line py-6" role="marquee">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none" style={{ ["--marquee-duration" as string]: `${speed}s` }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
