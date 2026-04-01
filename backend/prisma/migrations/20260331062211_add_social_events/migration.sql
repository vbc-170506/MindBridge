-- CreateTable
CREATE TABLE "SocialEvent" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "problemTypes" TEXT[],
    "address" TEXT NOT NULL,
    "googleMapsLink" TEXT,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "estimatedCount" INTEGER NOT NULL,
    "actualCount" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'upcoming',
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialEvent_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SocialEvent" ADD CONSTRAINT "SocialEvent_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
