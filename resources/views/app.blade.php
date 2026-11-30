<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="color-scheme" content="light dark">
        <script>
            try {
                const stored = localStorage.getItem('supermade-theme');
                const meta = document.querySelector('meta[name="color-scheme"]');
                if (meta && (stored === 'light' || stored === 'dark')) {
                    meta.content = stored;
                }
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (stored === 'dark' || (!stored && prefersDark)) {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
            } catch (_) {}
        </script>

        <title inertia>{{ config('app.name', 'Supermade') }}</title>
        <meta name="description" content="Supermade — Mode streetwear éditoriale, coupes modernes et essentiels urbains.">

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-serif antialiased bg-[var(--sm-bg)] text-[var(--sm-fg)]">
        @inertia
    </body>
</html>
