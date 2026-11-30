import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { RedisService } from '@/redis/redis.service';
import { CreateReviewDto, ProductQueryDto } from './dto/catalog.dto';

@Injectable()
export class CatalogService {
    constructor(
        private prisma: PrismaService,
        private redis: RedisService,
    ) {}

    async findProducts(query: ProductQueryDto) {
        const page = query.page ?? 1;
        const limit = [12, 24, 48].includes(query.limit ?? 12) ? (query.limit ?? 12) : 12;
        const skip = (page - 1) * limit;

        const where: Prisma.ProductWhereInput = { isActive: true };

        if (query.gender) {
            where.OR = [{ gender: query.gender }, { gender: 'UNISEX' }];
        }
        if (query.categorySlug || query.type) {
            const slug = query.categorySlug || query.type;
            const cat = await this.prisma.category.findUnique({
                where: { slug },
                include: { children: { include: { children: true } } },
            });
            if (cat) {
                const ids = [cat.id];
                for (const c of cat.children) {
                    ids.push(c.id);
                    for (const gc of c.children) ids.push(gc.id);
                }
                where.categoryId = { in: ids };
            }
        }
        if (query.minPrice !== undefined || query.maxPrice !== undefined) {
            where.basePrice = {
                ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
                ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
            };
        }
        if (query.fit) where.fit = query.fit;
        if (query.pattern) where.pattern = query.pattern;
        if (query.isNew !== undefined) where.isNew = query.isNew;
        if (query.isBestSeller !== undefined) where.isBestSeller = query.isBestSeller;
        if (query.isOnSale !== undefined) where.isOnSale = query.isOnSale;
        if (query.q) {
            where.OR = [
                { sku: { contains: query.q } },
                { slug: { contains: query.q } },
            ];
        }
        if (query.color || query.size) {
            where.variants = {
                some: {
                    isActive: true,
                    ...(query.color ? { colorName: { equals: query.color } } : {}),
                    ...(query.size ? { size: query.size } : {}),
                },
            };
        }

        let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
        if (query.sort === 'price_asc') orderBy = { basePrice: 'asc' };
        else if (query.sort === 'price_desc') orderBy = { basePrice: 'desc' };
        else if (query.sort === 'popular') orderBy = { soldCount: 'desc' };

        const [items, total, genderFacets] = await Promise.all([
            this.prisma.product.findMany({
                where,
                include: {
                    category: true,
                    images: { orderBy: { position: 'asc' } },
                    variants: { where: { isActive: true } },
                },
                orderBy,
                skip,
                take: limit,
            }),
            this.prisma.product.count({ where }),
            this.prisma.product.groupBy({ by: ['gender'], where: { isActive: true }, _count: true }),
        ]);

        return {
            items: items.map((p) => this.enrichProduct(p)),
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit)),
            facets: {
                genders: genderFacets.map((g) => ({ gender: g.gender, count: g._count })),
            },
        };
    }

    async findOneBySlug(slug: string) {
        const product = await this.prisma.product.findFirst({
            where: { OR: [{ slug }, { sku: slug.toUpperCase() }], isActive: true },
            include: {
                category: { include: { sizeGuides: true } },
                images: { orderBy: { position: 'asc' } },
                variants: { where: { isActive: true } },
                reviews: { where: { isApproved: true }, orderBy: { createdAt: 'desc' }, take: 10 },
            },
        });
        if (!product) {
            throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Produit introuvable.' });
        }

        const avgRating =
            product.reviews.length > 0
                ? Math.round((product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length) * 10) / 10
                : 5.0;

        const similar = await this.prisma.product.findMany({
            where: { categoryId: product.categoryId, id: { not: product.id }, isActive: true },
            include: { images: { orderBy: { position: 'asc' } }, variants: { where: { isActive: true } } },
            take: 4,
        });

        return {
            ...this.enrichProduct(product),
            averageRating: avgRating,
            similarProducts: similar.map((s) => this.enrichProduct(s)),
        };
    }

    async getSizeGuide(productId: string) {
        const product = await this.prisma.product.findUnique({
            where: { id: productId },
            include: { category: { include: { sizeGuides: true, parent: { include: { sizeGuides: true } } } } },
        });
        if (!product) throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Produit introuvable.' });
        return product.category.sizeGuides[0] ?? product.category.parent?.sizeGuides[0] ?? { rows: [] };
    }

    async getCategoriesTree() {
        const cached = await this.redis.get('catalog:categories');
        if (cached) return cached;

        const tree = await this.prisma.category.findMany({
            where: { parentId: null },
            include: {
                children: {
                    orderBy: { position: 'asc' },
                    include: { children: { orderBy: { position: 'asc' } } },
                },
            },
            orderBy: { position: 'asc' },
        });
        await this.redis.set('catalog:categories', tree, 600);
        return tree;
    }

    async getCollection(type: 'new' | 'best-sellers' | 'sale') {
        const key = `catalog:collection:${type}`;
        const cached = await this.redis.get(key);
        if (cached) return cached;

        const where: Prisma.ProductWhereInput = { isActive: true };
        if (type === 'new') where.isNew = true;
        if (type === 'best-sellers') where.isBestSeller = true;
        if (type === 'sale') where.isOnSale = true;

        const items = await this.prisma.product.findMany({
            where,
            include: { images: { orderBy: { position: 'asc' } }, variants: { where: { isActive: true } } },
            orderBy: type === 'best-sellers' ? { soldCount: 'desc' } : { createdAt: 'desc' },
            take: 24,
        });
        const result = items.map((p) => this.enrichProduct(p));
        await this.redis.set(key, result, 300);
        return result;
    }

    async getHomePayload() {
        const cached = await this.redis.get('catalog:home');
        if (cached) return cached;

        const [heroSlides, marqueeItems, newArrivals, bestSellers, sales, accessories] = await Promise.all([
            this.prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: { position: 'asc' } }),
            this.prisma.marqueeItem.findMany({ where: { isActive: true }, orderBy: { position: 'asc' } }),
            this.prisma.product.findMany({
                where: { isActive: true, isNew: true },
                include: { images: true, variants: true },
                take: 6,
            }),
            this.prisma.product.findMany({
                where: { isActive: true, isBestSeller: true },
                include: { images: true, variants: true },
                orderBy: { soldCount: 'desc' },
                take: 6,
            }),
            this.prisma.product.findMany({
                where: { isActive: true, isOnSale: true },
                include: { images: true, variants: true },
                take: 6,
            }),
            this.prisma.product.findMany({
                where: { isActive: true, category: { type: 'ACCESSORY' } },
                include: { images: true, variants: true },
                take: 3,
            }),
        ]);

        const payload = {
            heroSlides,
            marqueeItems,
            newArrivals: newArrivals.map((p) => this.enrichProduct(p)),
            bestSellers: bestSellers.map((p) => this.enrichProduct(p)),
            sales: sales.map((p) => this.enrichProduct(p)),
            accessories: accessories.map((p) => this.enrichProduct(p)),
        };
        await this.redis.set('catalog:home', payload, 300);
        return payload;
    }

    async getSuggestions(q: string) {
        if (!q || q.trim().length < 2) return [];
        const items = await this.prisma.product.findMany({
            where: {
                isActive: true,
                OR: [
                    { slug: { contains: q.trim() } },
                    { sku: { contains: q.trim() } },
                ],
            },
            select: { id: true, sku: true, slug: true, name: true, basePrice: true },
            take: 8,
        });
        return items;
    }

    async addReview(productId: string, userId: string, dto: CreateReviewDto) {
        return this.prisma.review.create({
            data: { productId, userId, rating: dto.rating, comment: dto.comment },
        });
    }

    async getReviews(productId: string) {
        return this.prisma.review.findMany({
            where: { productId, isApproved: true },
            orderBy: { createdAt: 'desc' },
        });
    }

    private enrichProduct<
        T extends {
            basePrice: number;
            compareAtPrice: number | null;
            discountPercent: number;
            variants?: Array<{ stock: number; reservedStock: number }>;
        },
    >(product: T) {
        const availableStock = (product.variants ?? []).reduce(
            (sum, v) => sum + Math.max(0, v.stock - v.reservedStock),
            0,
        );
        const computedDiscount =
            product.compareAtPrice && product.compareAtPrice > product.basePrice
                ? Math.round(((product.compareAtPrice - product.basePrice) / product.compareAtPrice) * 100)
                : product.discountPercent;

        return {
            ...product,
            discountPercent: computedDiscount,
            availableStock,
            stockLabel:
                availableStock > 0
                    ? `En stock (${availableStock} articles disponibles)`
                    : 'Rupture de stock',
        };
    }
}
