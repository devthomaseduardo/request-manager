/*
  Warnings:

  - The values [WAITING] on the enum `RequestStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `categoryId` on the `Request` table. All the data in the column will be lost.
  - You are about to drop the column `changedById` on the `RequestHistory` table. All the data in the column will be lost.
  - You are about to drop the column `field` on the `RequestHistory` table. All the data in the column will be lost.
  - You are about to drop the column `newValue` on the `RequestHistory` table. All the data in the column will be lost.
  - You are about to drop the column `oldValue` on the `RequestHistory` table. All the data in the column will be lost.
  - The `role` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `Category` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Comment` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `actorId` to the `RequestHistory` table without a default value. This is not possible if the table is not empty.
  - Added the required column `toStatus` to the `RequestHistory` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- AlterEnum
BEGIN;
CREATE TYPE "RequestStatus_new" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED');
ALTER TABLE "public"."Request" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Request" ALTER COLUMN "status" TYPE "RequestStatus_new" USING ("status"::text::"RequestStatus_new");
ALTER TABLE "RequestHistory" ALTER COLUMN "fromStatus" TYPE "RequestStatus_new" USING ("fromStatus"::text::"RequestStatus_new");
ALTER TABLE "RequestHistory" ALTER COLUMN "toStatus" TYPE "RequestStatus_new" USING ("toStatus"::text::"RequestStatus_new");
ALTER TYPE "RequestStatus" RENAME TO "RequestStatus_old";
ALTER TYPE "RequestStatus_new" RENAME TO "RequestStatus";
DROP TYPE "public"."RequestStatus_old";
ALTER TABLE "Request" ALTER COLUMN "status" SET DEFAULT 'OPEN';
COMMIT;

-- DropForeignKey
ALTER TABLE "Comment" DROP CONSTRAINT "Comment_authorId_fkey";

-- DropForeignKey
ALTER TABLE "Comment" DROP CONSTRAINT "Comment_requestId_fkey";

-- DropForeignKey
ALTER TABLE "Request" DROP CONSTRAINT "Request_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "RequestHistory" DROP CONSTRAINT "RequestHistory_changedById_fkey";

-- AlterTable
ALTER TABLE "Request" DROP COLUMN "categoryId",
ADD COLUMN     "closedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "RequestHistory" DROP COLUMN "changedById",
DROP COLUMN "field",
DROP COLUMN "newValue",
DROP COLUMN "oldValue",
ADD COLUMN     "actorId" TEXT NOT NULL,
ADD COLUMN     "fromStatus" "RequestStatus",
ADD COLUMN     "note" TEXT,
ADD COLUMN     "toStatus" "RequestStatus" NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "role",
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'USER';

-- DropTable
DROP TABLE "Category";

-- DropTable
DROP TABLE "Comment";

-- DropEnum
DROP TYPE "UserRole";

-- CreateIndex
CREATE INDEX "Request_createdById_idx" ON "Request"("createdById");

-- CreateIndex
CREATE INDEX "Request_assignedToId_idx" ON "Request"("assignedToId");

-- CreateIndex
CREATE INDEX "Request_status_idx" ON "Request"("status");

-- CreateIndex
CREATE INDEX "Request_priority_idx" ON "Request"("priority");

-- CreateIndex
CREATE INDEX "RequestHistory_requestId_idx" ON "RequestHistory"("requestId");

-- CreateIndex
CREATE INDEX "RequestHistory_actorId_idx" ON "RequestHistory"("actorId");

-- AddForeignKey
ALTER TABLE "RequestHistory" ADD CONSTRAINT "RequestHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
