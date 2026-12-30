import { Test, TestingModule } from "@nestjs/testing";
import { MoviesController } from "./movies.controller.js";
import { MoviesService } from "./movies.service.js";
import { AdminActivityLogsService } from "../admin-activity-logs/admin-activity-logs.service.js";
import { YouTubeTrailersService } from "./youtube-trailers.service.js";

describe("MoviesController", () => {
  let controller: MoviesController;

  const mockMoviesService = {
    create: vi.fn(),
    remove: vi.fn(),
    update: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    getRelatedMovies: vi.fn(),
    getTopRated: vi.fn(),
    getTrending: vi.fn(),
    recordView: vi.fn(),
  };

  const mockActivityLogsService = {
    createLog: vi.fn(),
  };

  const mockYouTubeTrailersService = {
    searchTrailers: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MoviesController],
      providers: [
        { provide: MoviesService, useValue: mockMoviesService },
        {
          provide: AdminActivityLogsService,
          useValue: mockActivityLogsService,
        },
        {
          provide: YouTubeTrailersService,
          useValue: mockYouTubeTrailersService,
        },
      ],
    }).compile();

    controller = module.get(MoviesController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
