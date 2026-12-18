import { Router } from "express";
import { HttpError, validated } from "../http.js";
import { liftId, liftInput } from "../validation.js";

function ownedLift(request) {
  return { id: validated(liftId, request.params).id, userId: request.userId };
}

function liftData(request) {
  const { date, ...data } = validated(liftInput, request.body);
  return { ...data, date: new Date(date + "T00:00:00Z") };
}

function liftView({ userId, date, ...lift }) {
  return { ...lift, date: date.toISOString().slice(0, 10) };
}

function missingLift() {
  return new HttpError(404, "LIFT_NOT_FOUND", "That lift could not be found in your log.");
}

export function liftRoutes(prisma) {
  const router = Router();

  router.get("/", async (request, response) => {
    const lifts = await prisma.lift.findMany({
      where: { userId: request.userId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });
    response.json({ data: lifts.map(liftView) });
  });

  router.get("/:id", async (request, response) => {
    const lift = await prisma.lift.findUnique({ where: ownedLift(request) });
    if (!lift) throw missingLift();
    response.json({ data: liftView(lift) });
  });

  router.post("/", async (request, response) => {
    const lift = await prisma.lift.create({ data: { ...liftData(request), userId: request.userId } });
    response.status(201).json({ data: liftView(lift) });
  });

  router.put("/:id", async (request, response) => {
    try {
      const lift = await prisma.lift.update({ where: ownedLift(request), data: liftData(request) });
      response.json({ data: liftView(lift) });
    } catch (error) {
      if (error.code === "P2025") throw missingLift();
      throw error;
    }
  });

  router.delete("/:id", async (request, response) => {
    const { count } = await prisma.lift.deleteMany({ where: ownedLift(request) });
    if (!count) throw missingLift();
    response.json({ data: { deleted: true } });
  });

  return router;
}
