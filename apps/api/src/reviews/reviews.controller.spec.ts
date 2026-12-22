import { Test, TestingModule } from "@nestjs/testing";
import { ReviewsController } from "./reviews.controller.js";
import { ReviewsService } from "./reviews.service.js";

describe("ReviewsController", () => {
  let controller: ReviewsController;

  const mockService = {
    createReview: vi.fn(),
    deleteReview: vi.fn(),
    getMovieReviews: vi.fn(),
    getMyReview: vi.fn(),
    updateReview: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [{ provide: ReviewsService, useValue: mockService }],
    }).compile();

    controller = module.get(ReviewsController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
