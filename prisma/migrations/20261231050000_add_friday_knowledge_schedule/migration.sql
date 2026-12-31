CREATE TABLE "FridayKnowledgeSession" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "topic" TEXT NOT NULL,
    "material" TEXT,
    "zoomUrl" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FridayKnowledgeSession_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FridayKnowledgeSession_isPublished_date_idx" ON "FridayKnowledgeSession"("isPublished", "date");
