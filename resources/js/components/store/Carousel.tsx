import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface CarouselSlide {
    src: string;
    alt: string;
    caption?: string;
}

interface CarouselProps {
    slides: CarouselSlide[];
    autoPlayMs?: number;
}

export function Carousel({ slides, autoPlayMs = 5500 }: CarouselProps) {
    const [index, setIndex] = useState(0);

    const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
    const next = () => setIndex((i) => (i + 1) % slides.length);

    useEffect(() => {
        if (slides.length <= 1 || autoPlayMs <= 0) return;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mq.matches) return;
        const id = setInterval(() => {
            setIndex((i) => (i + 1) % slides.length);
        }, autoPlayMs);
        return () => clearInterval(id);
    }, [slides.length, autoPlayMs]);

    const current = slides[index] ?? slides[0];

    return (
        <div
            className="relative w-full overflow-hidden bg-[var(--sm-surface)] aspect-[4/5] sm:aspect-[4/4.6] max-h-[520px]"
            role="region"
            aria-roledescription="carousel"
            aria-label="Collection Supermade en vedette"
        >
            <img
                src={current.src}
                alt={current.alt}
                className="h-full w-full object-cover transition-opacity duration-500"
                loading="eager"
            />

            {slides.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={prev}
                        aria-label="Image précédente"
                        className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-black shadow-md backdrop-blur-sm transition hover:bg-white cursor-pointer"
                    >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={next}
                        aria-label="Image suivante"
                        className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-black shadow-md backdrop-blur-sm transition hover:bg-white cursor-pointer"
                    >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>

                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                        {slides.map((_, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => setIndex(i)}
                                aria-label={`Afficher l'image ${i + 1}`}
                                aria-current={i === index ? 'true' : undefined}
                                className={`h-2 rounded-full transition-all cursor-pointer ${
                                    i === index ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                                }`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
