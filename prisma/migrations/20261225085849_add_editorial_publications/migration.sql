-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PublicationTemplate" AS ENUM ('TRAVEL_BRIEF', 'TRAVEL_GUIDE', 'DESTINATION_SPOTLIGHT', 'STEP_BY_STEP_GUIDE', 'COMPARISON', 'TRAVEL_CHECKLIST', 'TRAVEL_UPDATE');

-- CreateTable
CREATE TABLE "PublicationCategory" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PublicationCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Publication" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(200) NOT NULL,
    "excerpt" VARCHAR(300),
    "coverImageUrl" TEXT,
    "coverImageAlt" VARCHAR(200),
    "template" "PublicationTemplate" NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "content" JSONB,
    "seoTitle" VARCHAR(70),
    "seoDescription" VARCHAR(170),
    "publishedAt" TIMESTAMPTZ(3),
    "authorId" TEXT NOT NULL,
    "categoryId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PublicationCategory_name_key" ON "PublicationCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PublicationCategory_slug_key" ON "PublicationCategory"("slug");

-- CreateIndex
CREATE INDEX "PublicationCategory_isActive_sortOrder_idx" ON "PublicationCategory"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Publication_slug_key" ON "Publication"("slug");

-- CreateIndex
CREATE INDEX "Publication_status_publishedAt_idx" ON "Publication"("status", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "Publication_categoryId_status_publishedAt_idx" ON "Publication"("categoryId", "status", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "Publication_authorId_createdAt_idx" ON "Publication"("authorId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "PublicationCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
