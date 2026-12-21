import { Test, TestingModule } from '@nestjs/testing';
import { AdminActivityLogsController } from './admin-activity-logs.controller.js';

describe('AdminActivityLogsController', () => {
  let controller: AdminActivityLogsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminActivityLogsController],
    }).compile();

    controller = module.get<AdminActivityLogsController>(AdminActivityLogsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
