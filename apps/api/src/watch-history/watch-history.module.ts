import { Module } from '@nestjs/common';
import { WatchHistoryService } from './watch-history.service.js';
import { WatchHistoryController } from './watch-history.controller.js';

@Module({
    providers: [WatchHistoryService],
    controllers: [WatchHistoryController]
})
export class WatchHistoryModule { }