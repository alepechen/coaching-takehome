-- CreateEnum
CREATE TYPE "session_status" AS ENUM ('BOOKED', 'CANCELLED');

-- CreateTable
CREATE TABLE "availability_block" (
    "id" UUID NOT NULL,
    "coach_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "availability_block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" UUID NOT NULL,
    "block_id" UUID NOT NULL,
    "coach_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "session_status" NOT NULL DEFAULT 'BOOKED',
    "booked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelled_at" TIMESTAMPTZ(3),

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "session_block_id_idx" ON "session"("block_id");

-- CreateIndex
CREATE INDEX "session_student_id_starts_at_idx" ON "session"("student_id", "starts_at");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_block_id_fkey" FOREIGN KEY ("block_id") REFERENCES "availability_block"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
