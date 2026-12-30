import { Test, TestingModule } from "@nestjs/testing";
import { MoviesService } from "./movies.service.js";
import { DatabaseService } from "../database/database.service.js";
import { TrailersService } from "../trailers/trailers.service.js";
import { RedisService } from "../redis/redis.service.js";

describe("MoviesService", () => {
  let service: MoviesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MoviesService,
        { provide: DatabaseService, useValue: { db: {} } },
        { provide: TrailersService, useValue: {} },
        { provide: RedisService, useValue: {} },
      ],
    }).compile();

    service = module.get(MoviesService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
