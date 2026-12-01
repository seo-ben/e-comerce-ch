import { Link } from '@inertiajs/react';
import { Mail, MessageCircle } from 'lucide-react';
import { useStore } from '@/contexts/StoreContext';

export function Footer() {
    const { t } = useStore();

    return (
        <footer className="mt-auto w-full">
            <div className="bg-[var(--sm-footer-bg)] text-[var(--sm-fg)] py-12 px-6">
                <div className="mx-auto max-w-6xl">
                    <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
                        {/* Column 1 */}
                        <div>
                            <h2 className="text-xs font-bold tracking-[0.12em] uppercase mb-3 font-serif">
                                {t('footer.customerService')}
                            </h2>
                            <ul className="space-y-1.5 text-sm text-[var(--sm-footer-fg)]">
                                <li>
                                    <Link href="/suivi-commande" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.trackOrder')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/contact" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.contactUs')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/faq" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.faq')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        {/* Column 2 */}
                        <div>
                            <h2 className="text-xs font-bold tracking-[0.12em] uppercase mb-3 font-serif">
                                {t('footer.infoPolicy')}
                            </h2>
                            <ul className="space-y-1.5 text-sm text-[var(--sm-footer-fg)]">
                                <li>
                                    <Link href="/livraison" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.shippingPolicy')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/retours" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.returnsRefunds')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/confidentialite" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.privacyPolicy')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/conditions" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.terms')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        {/* Column 3 */}
                        <div>
                            <h2 className="text-xs font-bold tracking-[0.12em] uppercase mb-3 font-serif">
                                {t('footer.explore')}
                            </h2>
                            <ul className="space-y-1.5 text-sm text-[var(--sm-footer-fg)]">
                                <li>
                                    <Link href="/club-membres" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.memberClub')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/carte-cadeau" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.giftCard')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/vetements" className="hover:text-[var(--sm-fg)] transition-colors">
                                        {t('footer.streetwear')}
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Social Icons */}
                    <div className="mt-10 flex items-center justify-end gap-4 text-[var(--sm-fg)]">
                        <a
                            href="https://wa.me/33000000000"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="WhatsApp"
                            className="p-1.5 hover:text-[#E58A00] transition-colors"
                        >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        </a>
                        <Link href="/contact" aria-label="E-mail" className="p-1.5 hover:text-[#E58A00] transition-colors">
                            <Mail className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <a
                            href="https://instagram.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Instagram"
                            className="p-1.5 hover:text-[#E58A00] transition-colors"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <rect x="2" y="2" width="20" height="20" rx="5" />
                                <circle cx="12" cy="12" r="4" />
                                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                            </svg>
                        </a>
                        <a
                            href="https://facebook.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Facebook"
                            className="p-1.5 hover:text-[#E58A00] transition-colors"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                            </svg>
                        </a>
                        <a
                            href="https://tiktok.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="TikTok"
                            className="p-1.5 hover:text-[#E58A00] transition-colors"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
                            </svg>
                        </a>
                        <a
                            href="https://pinterest.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Pinterest"
                            className="p-1.5 hover:text-[#E58A00] transition-colors"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M12 2C6.48 2 2 6.48 2 12c0 4.24 2.65 7.86 6.39 9.29-.09-.78-.17-1.98.04-2.83.18-.77 1.18-5.01 1.18-5.01s-.3-.6-.3-1.49c0-1.4.81-2.44 1.82-2.44.86 0 1.27.64 1.27 1.42 0 .86-.55 2.15-.83 3.35-.24 1 .5 1.81 1.48 1.81 1.78 0 3.14-1.87 3.14-4.58 0-2.39-1.72-4.07-4.18-4.07-2.85 0-4.52 2.14-4.52 4.34 0 .86.33 1.78.74 2.28.08.1.09.19.07.29-.08.31-.24 1-.28 1.14-.04.18-.15.22-.34.13-1.25-.58-2.03-2.41-2.03-3.88 0-3.16 2.3-6.06 6.62-6.06 3.48 0 6.18 2.48 6.18 5.79 0 3.45-2.18 6.23-5.2 6.23-1.02 0-1.97-.53-2.3-1.15l-.63 2.38c-.23.87-.84 1.97-1.25 2.64.94.29 1.94.45 2.98.45 5.52 0 10-4.48 10-10S17.52 2 12 2z" />
                            </svg>
                        </a>
                    </div>
                </div>
            </div>

            {/* Bottom black copyright bar */}
            <div className="bg-black py-3 text-center text-xs text-white font-serif">
                <span>
                    ©<span className="font-bold">LO</span>
                    <span className="text-[#8e8e93] font-bold">GO</span> 2026 Tous droits réservés.
                </span>
            </div>
        </footer>
    );
}
