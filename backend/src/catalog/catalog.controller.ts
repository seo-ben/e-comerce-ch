import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CatalogService } from './catalog.service';
import { CreateReviewDto, ProductQueryDto } from './dto/catalog.dto';

@ApiTags('Catalog')
@Controller()
export class CatalogController {
    constructor(private readonly catalogService: CatalogService) {}

    @Get('home')
    @ApiOperation({ summary: 'Données agrégées de la page d’accueil (cachées Redis)' })
    getHome() {
        return this.catalogService.getHomePayload();
    }

    @Get('categories')
    @ApiOperation({ summary: 'Arbre des catégories pour le méga-menu' })
    getCategories() {
        return this.catalogService.getCategoriesTree();
    }

    @Get('products')
    @ApiOperation({ summary: 'Catalogue filtrable, triable et paginé' })
    getProducts(@Query() query: ProductQueryDto) {
        return this.catalogService.findProducts(query);
    }

    @Get('products/:slug')
    @ApiOperation({ summary: 'Fiche produit complète par slug ou SKU' })
    getProduct(@Param('slug') slug: string) {
        return this.catalogService.findOneBySlug(slug);
    }

    @Get('products/:id/size-guide')
    getSizeGuide(@Param('id') id: string) {
        return this.catalogService.getSizeGuide(id);
    }

    @Get('collections/:type')
    getCollection(@Param('type') type: 'new' | 'best-sellers' | 'sale') {
        return this.catalogService.getCollection(type);
    }

    @Get('search/suggestions')
    getSuggestions(@Query('q') q: string) {
        return this.catalogService.getSuggestions(q);
    }

    @Get('products/:id/reviews')
    getReviews(@Param('id') id: string) {
        return this.catalogService.getReviews(id);
    }

    @Post('products/:id/reviews')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    addReview(
        @Param('id') id: string,
        @CurrentUser() user: AuthUserPayload,
        @Body() dto: CreateReviewDto,
    ) {
        return this.catalogService.addReview(id, user.sub, dto);
    }
}
