import { Test, TestingModule } from "@nestjs/testing";
import { AdminDashboardController } from "./admin-dashboard.controller.js";
import { AdminDashboardService } from "./admin-dashboard.service.js";

describe("AdminDashboardController", () => {
  let controller: AdminDashboardController;

  const mockService = {
    getActivitySummary: vi.fn(),
    getAdminActivityOverview: vi.fn(),
    getAllUsers: vi.fn(),
    getDailyActivityBreakdown: vi.fn(),
    getDailyMovieViews: vi.fn(),
    getDashboardStats: vi.fn(),
    getMonthlyUserRegistrations: vi.fn(),
    getMostWatchedMovies: vi.fn(),
    getMoviesByGenre: vi.fn(),
    getRecentUserActivity: vi.fn(),
    getRecentUsers: vi.fn(),
    getTopRatedMovies: vi.fn(),
    getUserActivityAnalytics: vi.fn(),
    getUserDetails: vi.fn(),
    getUserEngagementRankings: vi.fn(),
    getUserFavorites: vi.fn(),
    getUserReviews: vi.fn(),
    getUserWatchHistory: vi.fn(),
    getUserWatchlist: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminDashboardController],
      providers: [
        { provide: AdminDashboardService, useValue: mockService },
      ],
    }).compile();

    controller = module.get(AdminDashboardController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
