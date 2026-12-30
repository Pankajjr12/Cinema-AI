import { Test, TestingModule } from "@nestjs/testing";
import { FavoritesService } from "./favorites.service.js";
import { DatabaseService } from "../database/database.service.js";
import { RedisService } from "../redis/redis.service.js";

describe("FavoritesService", () => {
  let service: FavoritesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FavoritesService,
        { provide: DatabaseService, useValue: { db: {} } },
        { provide: RedisService, useValue: {} },
      ],
    }).compile();

    service = module.get(FavoritesService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
