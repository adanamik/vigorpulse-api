import { NotFoundException } from "@nestjs/common";
import { FitPlanService } from "./fit-plan.service";

describe("FitPlanService", () => {
  const logRepo = {
    find: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn((value) => Promise.resolve({ id: 1, ...value })),
  };
  const userRepo = { exist: jest.fn() };
  const service = new FitPlanService(logRepo as never, userRepo as never);

  beforeEach(() => jest.clearAllMocks());

  it("creates one daily log for an existing user", async () => {
    userRepo.exist.mockResolvedValue(true);
    logRepo.findOneBy.mockResolvedValue(null);

    const result = await service.upsert(18, "2026-11-29", {
      completedMealIds: ["breakfast"],
      extraFoods: [{ id: "extra-1", name: "Alma", calories: 80, protein: 0 }],
      workoutSets: [],
      waterMl: 1500,
      weightKg: 79.5,
      waistCm: 101,
    });

    expect(logRepo.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 18, date: "2026-11-29" }));
    expect(result.waterMl).toBe(1500);
  });

  it("updates the existing date instead of creating a duplicate", async () => {
    userRepo.exist.mockResolvedValue(true);
    const existing = { id: 7, userId: 18, date: "2026-11-29", waterMl: 500 };
    logRepo.findOneBy.mockResolvedValue(existing);

    await service.upsert(18, "2026-11-29", { waterMl: 2000 });

    expect(logRepo.create).not.toHaveBeenCalled();
    expect(logRepo.save).toHaveBeenCalledWith(expect.objectContaining({ id: 7, waterMl: 2000 }));
  });

  it("rejects logs for a missing user", async () => {
    userRepo.exist.mockResolvedValue(false);

    await expect(service.upsert(404, "2026-11-29", { waterMl: 500 })).rejects.toBeInstanceOf(NotFoundException);
  });
});
