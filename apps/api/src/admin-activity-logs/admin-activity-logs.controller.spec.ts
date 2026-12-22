import { Test, TestingModule } from "@nestjs/testing";
import { AdminActivityLogsController } from "./admin-activity-logs.controller.js";
import { AdminActivityLogsService } from "./admin-activity-logs.service.js";

describe("AdminActivityLogsController", () => {
  let controller: AdminActivityLogsController;

  const mockService = {
    getAllActivityLogs: vi.fn(),
    getActivityLogById: vi.fn(),
    createLog: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminActivityLogsController],
      providers: [
        { provide: AdminActivityLogsService, useValue: mockService },
      ],
    }).compile();

    controller = module.get(AdminActivityLogsController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
