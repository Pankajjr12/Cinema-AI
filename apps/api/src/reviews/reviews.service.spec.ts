import { Test, TestingModule } from "@nestjs/testing";
import { ReviewsService } from "./reviews.service.js";
import { DatabaseService } from "../database/database.service.js";
import { RedisService } from "../redis/redis.service.js";

describe("ReviewsService", () => {
  let service: ReviewsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: DatabaseService, useValue: { db: {} } },
        { provide: RedisService, useValue: {} },
      ],
    }).compile();

    service = module.get(ReviewsService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
