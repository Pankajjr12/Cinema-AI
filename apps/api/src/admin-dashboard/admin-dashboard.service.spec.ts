import { Test, TestingModule } from "@nestjs/testing";
import { AdminDashboardService } from "./admin-dashboard.service.js";
import { DatabaseService } from "../database/database.service.js";

describe("AdminDashboardService", () => {
  let service: AdminDashboardService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminDashboardService,
        { provide: DatabaseService, useValue: { db: {} } },
      ],
    }).compile();

    service = module.get(AdminDashboardService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
