-- CreateTable
CREATE TABLE "SiteRequestReply" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "byEmail" BOOLEAN NOT NULL DEFAULT false,
    "byText" BOOLEAN NOT NULL DEFAULT false,
    "emailOk" BOOLEAN,
    "textOk" BOOLEAN,
    "error" TEXT,
    "sentBy" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteRequestReply_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SiteRequestReply_requestId_createdAt_idx" ON "SiteRequestReply"("requestId", "createdAt");

-- AddForeignKey
ALTER TABLE "SiteRequestReply" ADD CONSTRAINT "SiteRequestReply_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SiteRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
