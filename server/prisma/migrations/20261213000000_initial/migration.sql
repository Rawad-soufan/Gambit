CREATE TYPE "Exercise" AS ENUM ('squat', 'bench', 'deadlift');

CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Lift" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "exercise" "Exercise" NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "sets" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "notes" VARCHAR(300) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Lift_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Lift_weight_range" CHECK ("weightKg" > 0 AND "weightKg" <= 500),
    CONSTRAINT "Lift_sets_range" CHECK ("sets" BETWEEN 1 AND 10),
    CONSTRAINT "Lift_reps_range" CHECK ("reps" BETWEEN 1 AND 10)
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "Lift_userId_date_createdAt_idx" ON "Lift"("userId", "date", "createdAt");
ALTER TABLE "Lift" ADD CONSTRAINT "Lift_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
