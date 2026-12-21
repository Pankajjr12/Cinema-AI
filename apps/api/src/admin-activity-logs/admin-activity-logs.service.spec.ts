import { Test, TestingModule } from "@nestjs/testing";
import { AdminActivityLogsService } from "./admin-activity-logs.service.js";
import { DatabaseService } from "../database/database.service.js";

describe("AdminActivityLogsService", () => {
  let service: AdminActivityLogsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminActivityLogsService,
        { provide: DatabaseService, useValue: { db: {} } },
      ],
    }).compile();

    service = module.get(AdminActivityLogsService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
