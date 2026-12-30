import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "./auth.service.js";
import { DatabaseService } from "../database/database.service.js";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";

describe("AuthService", () => {
  let service: AuthService;

  const mockConfigService = {
    getOrThrow: vi.fn((key: string) => {
      const values: Record<string, string> = {
        SL_API_KEY: "test-sendliberty-api-key",
        SL_FROM: "test@example.com",
        FRONTEND_URL: "http://localhost:3000",
      };

      if (!(key in values)) {
        throw new Error(`Missing test configuration: ${key}`);
      }

      return values[key];
    }),
    get: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DatabaseService, useValue: { db: {} } },
        { provide: JwtService, useValue: {} },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});

