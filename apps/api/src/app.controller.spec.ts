import { Test, TestingModule } from "@nestjs/testing";
import { AppController } from "./app.controller.js";

describe("AppController", () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it("should return API health status", () => {
    expect(appController.getHealth()).toEqual({
      success: true,
      message: "Cinema AI API is healthy",
    });
  });
});
