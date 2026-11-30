import { StoreLayout } from '@/components/store/StoreLayout';

export default function AboutPage() {
    return (
        <StoreLayout
            title="À propos de Supermade"
            description="Plus qu'un style, une identité. Découvrez la vision streetwear de Supermade."
        >
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-20">
                {/* Block 1: Text left + Black Hoodie image right */}
                <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-6 space-y-6">
                        <h1 className="text-3xl sm:text-4xl font-serif font-bold uppercase tracking-tight text-[var(--sm-fg)]">
                            À PROPOS DE SUPERMADE
                        </h1>
                        <p className="text-lg sm:text-xl font-serif text-[var(--sm-muted-fg)]">
                            Plus qu&apos;un style, une identité.
                        </p>
                        <p className="text-base sm:text-lg leading-relaxed text-[var(--sm-fg)]/90 font-serif">
                            Chez Supermade, la mode est bien plus qu&apos;une question de vêtements : c&apos;est une
                            façon de s&apos;exprimer, d&apos;affirmer sa personnalité et de se démarquer sans avoir à
                            dire un mot. Inspirée par la culture streetwear et les tendances urbaines, notre marque
                            propose des pièces qui allient originalité, caractère et liberté. Des t-shirts graphiques aux
                            hoodies oversize, en passant par les jeans baggy et les accessoires, chaque détail contribue
                            à créer un style qui te ressemble.
                        </p>
                    </div>
                    <div className="lg:col-span-6">
                        <div className="overflow-hidden bg-[var(--sm-surface)] aspect-[4/4.2]">
                            <img
                                src="https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=80"
                                alt="Hoodie noir Supermade porté de dos"
                                className="h-full w-full object-cover"
                            />
                        </div>
                    </div>
                </section>

                {/* Block 2: Couple hoodies image left (1 PACK) + Vision text right */}
                <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                        <div className="relative overflow-hidden bg-[var(--sm-surface)] aspect-[4/4.2]">
                            <img
                                src="https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=1000&q=80"
                                alt="Duo en hoodies oversize assortis"
                                className="h-full w-full object-cover"
                                loading="lazy"
                            />
                            {/* Corner Ribbon 1 PACK */}
                            <div className="absolute -left-10 top-6 -rotate-45 bg-black px-12 py-1.5 text-center font-sans text-xs font-bold tracking-widest text-white shadow-md border border-neutral-700">
                                1 PACK
                            </div>
                        </div>
                    </div>
                    <div className="lg:col-span-6 space-y-5">
                        <h2 className="text-xl sm:text-2xl font-serif text-[var(--sm-muted-fg)]">Notre vision</h2>
                        <p className="text-base sm:text-lg leading-relaxed text-[var(--sm-fg)]/90 font-serif">
                            Nous croyons que chacun mérite de porter des vêtements qui reflètent sa personnalité.
                            C&apos;est pourquoi nous mettons en avant des designs audacieux, des coupes modernes et des
                            associations qui transforment chaque tenue en une véritable déclaration de style.
                        </p>
                    </div>
                </section>

                {/* Block 3: Text left + Customized jacket image right */}
                <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 pb-6">
                    <div className="lg:col-span-6 space-y-5">
                        <h2 className="text-xl sm:text-2xl font-serif text-[var(--sm-muted-fg)]">
                            Exprime ton style. Assume ta différence.
                        </h2>
                        <p className="text-base sm:text-lg leading-relaxed text-[var(--sm-fg)]/90 font-serif">
                            Que tu préfères un look décontracté, urbain ou audacieux, Supermade t&apos;accompagne pour
                            composer des tenues à ton image. Parce que suivre les tendances, c&apos;est bien, mais
                            créer son propre style, c&apos;est encore mieux.
                        </p>
                    </div>
                    <div className="lg:col-span-6">
                        <div className="overflow-hidden bg-[var(--sm-surface)] aspect-[4/4.2]">
                            <img
                                src="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=80"
                                alt="Veste streetwear customisée Supermade"
                                className="h-full w-full object-cover"
                                loading="lazy"
                            />
                        </div>
                    </div>
                </section>
            </div>
        </StoreLayout>
    );
}
