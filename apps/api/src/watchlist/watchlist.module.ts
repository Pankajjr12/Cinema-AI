import { Module } from "@nestjs/common";
import { WatchlistController } from "./watchlist.controller.js";
import { WatchlistService } from "./watchlist.service.js";

@Module({
    providers: [WatchlistService],
    controllers: [WatchlistController]
})
export class WatchlistModule { }