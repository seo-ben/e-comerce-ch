import { Module } from '@nestjs/common';
import { GiftCardsController } from './giftcards.controller';

@Module({
    controllers: [GiftCardsController],
})
export class GiftCardsModule {}
