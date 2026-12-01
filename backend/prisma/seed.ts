import { CategoryType, FitType, Gender, PatternType, PrismaClient, PromoType, SizeCode, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding Supermade database...');

    // 1. Users (Admin + Customer)
    const adminHash = await argon2.hash('AdminSupermade2026!');
    const customerHash = await argon2.hash('ClientSupermade2026!');

    await prisma.user.upsert({
        where: { email: 'admin@supermade.store' },
        update: {},
        create: {
            email: 'admin@supermade.store',
            passwordHash: adminHash,
            firstName: 'Admin',
            lastName: 'Supermade',
            role: UserRole.ADMIN,
            emailVerifiedAt: new Date(),
        },
    });

    await prisma.user.upsert({
        where: { email: 'client@supermade.store' },
        update: {},
        create: {
            email: 'client@supermade.store',
            passwordHash: customerHash,
            firstName: 'Camille',
            lastName: 'Laurent',
            role: UserRole.CUSTOMER,
            emailVerifiedAt: new Date(),
            isFirstOrderDone: false,
            loyaltyPoints: 120,
        },
    });

    // 2. Categories (Tree: Vêtements > Pantalons > sub-types + Accessoires)
    const clothingRoot = await prisma.category.upsert({
        where: { slug: 'vetements' },
        update: {},
        create: { slug: 'vetements', name: { fr: 'Vêtements', en: 'Clothing' }, gender: Gender.UNISEX, type: CategoryType.CLOTHING, position: 1 },
    });

    const accessoriesRoot = await prisma.category.upsert({
        where: { slug: 'accessoires' },
        update: {},
        create: { slug: 'accessoires', name: { fr: 'Accessoires', en: 'Accessories' }, gender: Gender.UNISEX, type: CategoryType.ACCESSORY, position: 2 },
    });

    const clothingChildren = [
        { slug: 't-shirts', fr: 'T-shirts', en: 'T-shirts' },
        { slug: 'chemises', fr: 'Chemises', en: 'Shirts' },
        { slug: 'polos', fr: 'Polos', en: 'Polos' },
        { slug: 'tops-debardeurs', fr: 'Tops et débardeurs', en: 'Tops & Tanks' },
        { slug: 'blouses', fr: 'Blouses', en: 'Blouses' },
        { slug: 'sweats-hoodies', fr: 'Sweats et hoodies', en: 'Sweatshirts & Hoodies' },
        { slug: 'pulls-cardigans', fr: 'Pulls et cardigans', en: 'Knitwear & Cardigans' },
        { slug: 'jeans', fr: 'Jeans', en: 'Jeans' },
        { slug: 'pantalons', fr: 'Pantalons', en: 'Trousers' },
        { slug: 'shorts', fr: 'Shorts', en: 'Shorts' },
    ];

    const categoryMap: Record<string, string> = {};
    for (let i = 0; i < clothingChildren.length; i++) {
        const c = clothingChildren[i];
        const cat = await prisma.category.upsert({
            where: { slug: c.slug },
            update: {},
            create: {
                slug: c.slug,
                name: { fr: c.fr, en: c.en },
                parentId: clothingRoot.id,
                gender: Gender.UNISEX,
                type: CategoryType.CLOTHING,
                position: i + 1,
            },
        });
        categoryMap[c.slug] = cat.id;
    }

    const pantalonSubtypes = [
        { slug: 'pantalon-jean', fr: 'Jean', en: 'Denim Jeans' },
        { slug: 'pantalon-droit', fr: 'Pantalon droit', en: 'Straight Trousers' },
        { slug: 'pantalon-slim', fr: 'Pantalon slim', en: 'Slim Trousers' },
        { slug: 'pantalon-skinny', fr: 'Pantalon skinny', en: 'Skinny Trousers' },
        { slug: 'pantalon-palazzo', fr: 'Pantalon palazzo', en: 'Palazzo Trousers' },
        { slug: 'pantalon-cargo', fr: 'Pantalon cargo', en: 'Cargo Pants' },
        { slug: 'pantalon-chino', fr: 'Pantalon chino', en: 'Chino Pants' },
        { slug: 'pantalon-cigarette', fr: 'Pantalon cigarette', en: 'Cigarette Trousers' },
        { slug: 'pantalon-tailleur', fr: 'Pantalon tailleur', en: 'Tailored Trousers' },
        { slug: 'pantalon-fluide', fr: 'Pantalon fluide', en: 'Fluid Trousers' },
    ];

    for (let i = 0; i < pantalonSubtypes.length; i++) {
        const s = pantalonSubtypes[i];
        const cat = await prisma.category.upsert({
            where: { slug: s.slug },
            update: {},
            create: {
                slug: s.slug,
                name: { fr: s.fr, en: s.en },
                parentId: categoryMap['pantalons'],
                gender: Gender.UNISEX,
                type: CategoryType.CLOTHING,
                position: i + 1,
            },
        });
        categoryMap[s.slug] = cat.id;
    }

    const accessoryChildren = [
        { slug: 'sacoches', fr: 'Sacoches', en: 'Crossbody Bags' },
        { slug: 'casquettes', fr: 'Casquettes', en: 'Caps' },
        { slug: 'sacs', fr: 'Sacs', en: 'Bags & Backpacks' },
    ];

    for (let i = 0; i < accessoryChildren.length; i++) {
        const a = accessoryChildren[i];
        const cat = await prisma.category.upsert({
            where: { slug: a.slug },
            update: {},
            create: {
                slug: a.slug,
                name: { fr: a.fr, en: a.en },
                parentId: accessoriesRoot.id,
                gender: Gender.UNISEX,
                type: CategoryType.ACCESSORY,
                position: i + 1,
            },
        });
        categoryMap[a.slug] = cat.id;
    }

    // Size guide
    await prisma.sizeGuide.upsert({
        where: { categoryId: clothingRoot.id },
        update: {},
        create: {
            categoryId: clothingRoot.id,
            rows: [
                { size: 'XS', chest: '84-88 cm', waist: '66-70 cm', hips: '90-94 cm', length: '64 cm' },
                { size: 'S', chest: '88-94 cm', waist: '70-76 cm', hips: '94-100 cm', length: '66 cm' },
                { size: 'M', chest: '94-100 cm', waist: '76-82 cm', hips: '100-106 cm', length: '69 cm' },
                { size: 'L', chest: '100-106 cm', waist: '82-88 cm', hips: '106-112 cm', length: '72 cm' },
                { size: 'XL', chest: '106-112 cm', waist: '88-94 cm', hips: '112-118 cm', length: '74 cm' },
                { size: 'XXL', chest: '112-120 cm', waist: '94-102 cm', hips: '118-126 cm', length: '77 cm' },
            ],
        },
    });

    // 3. ~60 Products (including HO-001) with clean editorial names & category-matched images
    const categoryImages: Record<string, string[]> = {
        't-shirts': [
            'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
        ],
        chemises: [
            'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80',
        ],
        polos: [
            'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80',
        ],
        'tops-debardeurs': [
            'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80',
        ],
        blouses: [
            'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=80',
        ],
        'sweats-hoodies': [
            'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80',
        ],
        'pulls-cardigans': [
            'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
        ],
        jeans: [
            'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=80',
        ],
        pantalons: [
            'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=900&q=80',
        ],
        shorts: [
            'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1565084888279-aff607ecce8c?auto=format&fit=crop&w=900&q=80',
        ],
        casquettes: [
            'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=900&q=80',
        ],
        sacs: [
            'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=900&q=80',
        ],
        sacoches: [
            'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80',
        ],
    };

    const adjectivesFr = ['Essentiel', 'Studio', 'Atelier', 'Urbain', 'Minimal', 'Structuré', 'Brut', 'Signature'];
    const adjectivesEn = ['Essential', 'Studio', 'Atelier', 'Urban', 'Minimal', 'Structured', 'Raw', 'Signature'];
    const catLabels: Record<string, { fr: string; en: string }> = {
        't-shirts': { fr: 'T-shirt', en: 'T-shirt' },
        chemises: { fr: 'Chemise', en: 'Shirt' },
        polos: { fr: 'Polo', en: 'Polo' },
        'tops-debardeurs': { fr: 'Haut', en: 'Top' },
        blouses: { fr: 'Blouse', en: 'Blouse' },
        'sweats-hoodies': { fr: 'Hoodie', en: 'Hoodie' },
        'pulls-cardigans': { fr: 'Pull', en: 'Knitwear' },
        jeans: { fr: 'Jean', en: 'Jeans' },
        pantalons: { fr: 'Pantalon', en: 'Trousers' },
        shorts: { fr: 'Short', en: 'Shorts' },
        'pantalon-jean': { fr: 'Jean Coupe Droite', en: 'Straight Jeans' },
        'pantalon-droit': { fr: 'Pantalon Droit', en: 'Straight Trousers' },
        'pantalon-slim': { fr: 'Pantalon Slim', en: 'Slim Trousers' },
        'pantalon-skinny': { fr: 'Pantalon Skinny', en: 'Skinny Trousers' },
        'pantalon-palazzo': { fr: 'Pantalon Palazzo', en: 'Palazzo Trousers' },
        'pantalon-cargo': { fr: 'Pantalon Cargo', en: 'Cargo Pants' },
        'pantalon-chino': { fr: 'Pantalon Chino', en: 'Chino Pants' },
        'pantalon-cigarette': { fr: 'Pantalon Cigarette', en: 'Cigarette Trousers' },
        'pantalon-tailleur': { fr: 'Pantalon Tailleur', en: 'Tailored Trousers' },
        'pantalon-fluide': { fr: 'Pantalon Fluide', en: 'Fluid Trousers' },
        casquettes: { fr: 'Casquette', en: 'Cap' },
        sacs: { fr: 'Sac à Dos', en: 'Backpack' },
        sacoches: { fr: 'Sacoche', en: 'Crossbody Bag' },
    };

    const catKeys = Object.keys(categoryMap);
    const genders: Gender[] = [Gender.MEN, Gender.WOMEN, Gender.UNISEX];
    const sizes: SizeCode[] = [SizeCode.S, SizeCode.M, SizeCode.L, SizeCode.XL, SizeCode.XXL];

    for (let i = 1; i <= 60; i++) {
        const isFirst = i === 1;
        const sku = isFirst ? 'HO-001' : `SM-${String(i).padStart(3, '0')}`;
        const slug = isFirst ? 'haut-femme' : `supermade-piece-${i}`;
        const catSlug = isFirst ? 'tops-debardeurs' : catKeys[i % catKeys.length];
        const gender = isFirst ? Gender.WOMEN : genders[i % genders.length];
        const baseCents = isFirst ? 9000 : (50 + ((i * 7) % 51)) * 100; // 50€ to 100€
        const onSale = isFirst || i % 3 === 0;
        const discountPercent = isFirst ? 15 : onSale ? (i % 2 === 0 ? 20 : 15) : 0;
        const compareAtPrice = onSale ? Math.round(baseCents / (1 - discountPercent / 100)) : null;

        const label = catLabels[catSlug] ?? { fr: 'Pièce', en: 'Piece' };
        const adjFr = adjectivesFr[i % adjectivesFr.length];
        const adjEn = adjectivesEn[i % adjectivesEn.length];
        const imgPool = categoryImages[catSlug] ?? categoryImages.pantalons;
        const imageUrl = imgPool[i % imgPool.length];

        const existing = await prisma.product.findUnique({ where: { sku } });
        if (existing) {
            await prisma.product.update({
                where: { id: existing.id },
                data: {
                    name: {
                        fr: isFirst ? 'Haut Femme' : `${label.fr} ${adjFr}`,
                        en: isFirst ? 'Women Top' : `${adjEn} ${label.en}`,
                    },
                },
            });
            await prisma.productImage.updateMany({
                where: { productId: existing.id, isPrimary: true },
                data: { url: imageUrl },
            });
            continue;
        }

        await prisma.product.create({
            data: {
                sku,
                slug,
                name: {
                    fr: isFirst ? 'Haut Femme' : `${label.fr} ${adjFr}`,
                    en: isFirst ? 'Women Top' : `${adjEn} ${label.en}`,
                },
                description: {
                    fr: isFirst
                        ? 'Un haut confortable et stylé, parfait pour un look moderne. Idéal pour toutes les saisons.'
                        : 'Pièce streetwear Supermade à coupe contemporaine, finitions soignées et matière durable.',
                    en: 'Contemporary streetwear piece by Supermade with durable fabric and clean finishes.',
                },
                categoryId: categoryMap[catSlug],
                gender,
                basePrice: baseCents,
                compareAtPrice,
                discountPercent,
                material: 'Coton 80% / Polyester 20%',
                fit: i % 2 === 0 ? FitType.OVERSIZE : FitType.NORMAL,
                pattern: i % 5 === 0 ? PatternType.IMPRIME : PatternType.UNI,
                length: 'Standard',
                isNew: i <= 18,
                isBestSeller: i % 4 === 0,
                isOnSale: onSale,
                soldCount: (61 - i) * 3,
                images: {
                    create: [
                        {
                            url: imageUrl,
                            alt: isFirst ? 'Haut Femme Supermade' : `${label.fr} ${adjFr}`,
                            position: 0,
                            isPrimary: true,
                        },
                    ],
                },
                variants: {
                    create: [
                        { name: 'Noir', hex: '#111111' },
                        { name: 'Crème', hex: '#F4EFE6' },
                        { name: 'Kaki', hex: '#4B5320' },
                    ].flatMap((color) =>
                        (catSlug === 'sacoches' || catSlug === 'casquettes' || catSlug === 'sacs'
                            ? [SizeCode.UNIQUE]
                            : sizes
                        ).map((size) => ({
                            sku: `${sku}-${color.name.slice(0, 2).toUpperCase()}-${size}`,
                            colorName: color.name,
                            colorHex: color.hex,
                            size,
                            fit: FitType.NORMAL,
                            pattern: PatternType.UNI,
                            stock: 12,
                        })),
                    ),
                },
            },
        });
    }

    // 4. Promo codes
    const promos = [
        { code: 'BIENVENUE15', type: PromoType.PERCENT, value: 15, firstOrderOnly: true, appliesToCategoryIds: [] },
        { code: 'PROMO10', type: PromoType.PERCENT, value: 10, firstOrderOnly: false, appliesToCategoryIds: [] },
        { code: 'FREESHIP', type: PromoType.FREE_SHIPPING, value: 0, firstOrderOnly: false, appliesToCategoryIds: [] },
    ];
    for (const p of promos) {
        await prisma.promoCode.upsert({
            where: { code: p.code },
            update: {},
            create: p,
        });
    }

    // 5. Shipping Method (2-8 business days, realistic 4.90€, free >= 120€)
    const shippingCount = await prisma.shippingMethod.count();
    if (shippingCount === 0) {
        await prisma.shippingMethod.create({
            data: {
                name: 'Livraison Standard Suivie',
                minDays: 2,
                maxDays: 8,
                price: 490,
                freeThreshold: 12000,
                countries: ['FR', 'BE', 'CH', 'LU'],
            },
        });
    }

    // 6. Hero Slides & Marquee Items
    if ((await prisma.heroSlide.count()) === 0) {
        await prisma.heroSlide.createMany({
            data: [
                { imageUrl: categoryImages['tops-debardeurs'][0], title: 'Collection Automne', subtitle: 'Essentiels urbains', ctaLabel: 'Découvrir', ctaUrl: '/nouveau', position: 0 },
                { imageUrl: categoryImages['sweats-hoodies'][0], title: 'Hoodies Oversize', subtitle: 'Coton lourd 460g', ctaLabel: 'Voir', ctaUrl: '/vetements?type=sweats-hoodies', position: 1 },
                { imageUrl: categoryImages.pantalons[0], title: 'Cargo & Denim', subtitle: 'Coupes architecturales', ctaLabel: 'Explorer', ctaUrl: '/vetements?type=pantalons', position: 2 },
                { imageUrl: categoryImages.casquettes[0], title: 'Accessoires', subtitle: 'La touche finale', ctaLabel: 'Voir tout', ctaUrl: '/accessoires', position: 3 },
            ],
        });
    }

    if ((await prisma.marqueeItem.count()) === 0) {
        await prisma.marqueeItem.createMany({
            data: [
                { label: 'Promo 10%', url: '/soldes', color: 'white', position: 0 },
                { label: 'Code promo', url: '/soldes?promo=PROMO10', color: 'orange', position: 1 },
                { label: 'Tombola', url: '/tombola', color: 'white', position: 2 },
                { label: 'Livraison', url: '/livraison', color: 'orange', position: 3 },
            ],
        });
    }

    // 7. CMS Pages & FAQ & Tombola
    await prisma.page.upsert({
        where: { slug_locale: { slug: 'a-propos', locale: 'FR' } },
        update: {},
        create: {
            slug: 'a-propos',
            locale: 'FR',
            title: 'À PROPOS DE SUPERMADE',
            blocks: [
                { heading: 'Plus qu’un style, une identité.', body: 'Chez Supermade, la mode est bien plus qu’une question de vêtements...' },
                { heading: 'Notre vision', body: 'Nous croyons que chacun mérite de porter des vêtements qui reflètent sa personnalité.' },
                { heading: 'Exprime ton style. Assume ta différence.', body: 'Supermade t’accompagne pour composer des tenues à ton image.' },
            ],
        },
    });

    if ((await prisma.tombolaCampaign.count()) === 0) {
        await prisma.tombolaCampaign.create({
            data: {
                name: 'Tombola Supermade 2026',
                startsAt: new Date('2026-01-01'),
                endsAt: new Date('2026-12-31'),
                prizes: ['Capsule Hoodie Collector', 'Bon d’achat 150 €'],
                winningTickets: [],
                isActive: true,
            },
        });
    }

    console.log('Seed completed successfully.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
