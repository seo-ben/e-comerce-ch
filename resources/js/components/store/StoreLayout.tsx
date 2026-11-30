import { Head } from '@inertiajs/react';
import React from 'react';
import { useStore } from '@/contexts/StoreContext';
import { Footer } from './Footer';
import { Header } from './Header';

interface StoreLayoutProps {
    title: string;
    description?: string;
    children: React.ReactNode;
}

export function StoreLayout({ title, description, children }: StoreLayoutProps) {
    const { toastMessage } = useStore();

    return (
        <div className="flex min-h-screen flex-col bg-[var(--sm-bg)] text-[var(--sm-fg)] transition-colors duration-200">
            <Head title={title}>
                {description && <meta name="description" content={description} />}
            </Head>

            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#E58A00] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-black"
            >
                Aller au contenu principal
            </a>

            <Header />

            <main id="main-content" className="flex-1">
                {children}
            </main>

            <Footer />

            {/* Live region toast */}
            {toastMessage && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed bottom-5 right-5 z-50 rounded-xl bg-black px-4 py-3 font-sans text-sm font-medium text-white shadow-xl border border-neutral-800 dark:bg-white dark:text-black"
                >
                    {toastMessage}
                </div>
            )}
        </div>
    );
}
