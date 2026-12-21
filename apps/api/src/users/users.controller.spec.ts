import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "./users.controller.js";
import { UsersService } from "./users.service.js";
import { AdminActivityLogsService } from "../admin-activity-logs/admin-activity-logs.service.js";

describe("UsersController", () => {
  let controller: UsersController;

  const mockUsersService = {
    adminDeleteUser: vi.fn(),
    adminUpdateUser: vi.fn(),
    changeUserRole: vi.fn(),
    changePassword: vi.fn(),
    deleteAccount: vi.fn(),
    getAllUsers: vi.fn(),
    getProfile: vi.fn(),
    getUserById: vi.fn(),
    updateProfile: vi.fn(),
  };

  const mockActivityLogsService = {
    createLog: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: mockUsersService },
        {
          provide: AdminActivityLogsService,
          useValue: mockActivityLogsService,
        },
      ],
    }).compile();

    controller = module.get(UsersController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
