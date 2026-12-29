CREATE TABLE "OrganizationStructure" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "draft" JSONB NOT NULL,
    "published" JSONB,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationStructure_pkey" PRIMARY KEY ("id")
);
