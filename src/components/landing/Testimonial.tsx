import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TESTIMONIALS } from '../../data/landingContent';

export function Testimonial() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('init', onSelect);
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('init', onSelect);
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  const active = TESTIMONIALS[selectedIndex] ?? TESTIMONIALS[0];

  return (
    <section className="py-[110px] sm:py-[140px]">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,820px)_1fr] lg:gap-16">
          {/* Left Blurred Horizontal-Banded Grainy Card */}
          <div
            className="relative flex min-h-[380px] items-center justify-center overflow-hidden rounded-[8px] sm:min-h-[540px] lg:h-[580px]"
            style={{ background: active.gradient }}
          >
            <div className="landing-grain absolute inset-0 opacity-20" />
            <div className="relative z-10 flex items-center gap-3.5 text-white">
              <Compass className="h-11 w-11 stroke-[1.75]" />
              <span className="text-[38px] font-medium tracking-[-0.03em]">
                {active.company}
              </span>
            </div>
          </div>

          {/* Right Embla Quote Column */}
          <div>
            <div ref={emblaRef} className="overflow-hidden">
              <div className="flex">
                {TESTIMONIALS.map((item) => (
                  <div key={item.id} className="min-w-0 flex-[0_0_100%]">
                    <blockquote
                      style={{ fontSize: 'clamp(26px, 2.7vw, 48px)' }}
                      className="font-sans font-normal leading-[1.15] tracking-[-0.035em] text-white"
                    >
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>

                    <div className="mt-10 flex items-center gap-4">
                      <img
                        src={item.avatar}
                        alt={item.author}
                        loading="lazy"
                        className="h-[60px] w-[60px] rounded-[4px] object-cover"
                      />
                      <div>
                        <div className="text-[16px] font-medium text-white">
                          {item.author}
                        </div>
                        <div className="mt-0.5 text-[15px] text-[#9e9ea7]">
                          {item.role}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Arrows & Link */}
            <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Previous testimonial"
                  onClick={() => emblaApi?.scrollPrev()}
                  className="flex h-[50px] w-[50px] cursor-pointer items-center justify-center rounded-[2px] border border-white/[0.15] bg-transparent text-white transition-colors hover:border-white/[0.35] hover:bg-white/[0.04]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next testimonial"
                  onClick={() => emblaApi?.scrollNext()}
                  className="flex h-[50px] w-[50px] cursor-pointer items-center justify-center rounded-[2px] border border-white/[0.15] bg-transparent text-white transition-colors hover:border-white/[0.35] hover:bg-white/[0.04]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <Link
                to="/memory-bank"
                className="group inline-flex items-center gap-1.5 text-[15px] text-[#a99bff] hover:text-[#c7bdff]"
              >
                <span>See all customer stories</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
