<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('HomePage');
})->name('home');

Route::get('/nouveau', function () {
    return Inertia::render('CatalogPage', ['category' => 'nouveau']);
})->name('catalog.new');

Route::get('/meilleures-ventes', function () {
    return Inertia::render('CatalogPage', ['category' => 'meilleures-ventes']);
})->name('catalog.bestsellers');

Route::get('/vetements', function () {
    return Inertia::render('CatalogPage', ['category' => 'vetements']);
})->name('catalog.clothing');

Route::get('/soldes', function () {
    return Inertia::render('CatalogPage', ['category' => 'soldes']);
})->name('catalog.sales');

Route::get('/accessoires', function () {
    return Inertia::render('CatalogPage', ['category' => 'accessoires']);
})->name('catalog.accessories');

Route::get('/produit/{slug}', function (string $slug) {
    return Inertia::render('ProductPage', ['slug' => $slug]);
})->name('product.show');

Route::get('/a-propos', function () {
    return Inertia::render('AboutPage');
})->name('about');

Route::get('/panier', function () {
    return Inertia::render('CartPage');
})->name('cart');

Route::get('/favoris', function () {
    return Inertia::render('FavoritesPage');
})->name('favorites');

Route::get('/recherche', function () {
    return Inertia::render('SearchPage');
})->name('search');

Route::get('/compte', function () {
    return Inertia::render('AccountPage');
})->name('account');

Route::get('/admin', function () {
    return Inertia::render('AdminPage');
})->name('admin');

$infoRoutes = [
    'suivi-commande',
    'contact',
    'faq',
    'livraison',
    'retours',
    'confidentialite',
    'conditions',
    'club-membres',
    'carte-cadeau',
    'tombola',
];

foreach ($infoRoutes as $slug) {
    Route::get('/' . $slug, function () use ($slug) {
        return Inertia::render('InfoPage', ['pageKey' => $slug]);
    })->name('info.' . str_replace('-', '_', $slug));
}

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
