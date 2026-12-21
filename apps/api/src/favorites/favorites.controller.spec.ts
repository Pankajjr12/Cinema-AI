import { Test, TestingModule } from "@nestjs/testing";
import { FavoritesController } from "./favorites.controller.js";
import { FavoritesService } from "./favorites.service.js";

describe("FavoritesController", () => {
  let controller: FavoritesController;

  const mockService = {
    addFavorite: vi.fn(),
    checkFavorite: vi.fn(),
    getFavorites: vi.fn(),
    getFavoritesCount: vi.fn(),
    removeFavorite: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [FavoritesController],
      providers: [{ provide: FavoritesService, useValue: mockService }],
    }).compile();

    controller = module.get(FavoritesController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
