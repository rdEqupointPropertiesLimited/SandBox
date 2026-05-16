-- CreateTable
CREATE TABLE "Machine" (
    "id" TEXT NOT NULL,
    "taxpayerName" TEXT NOT NULL,
    "tin" TEXT NOT NULL,
    "vrn" TEXT,
    "mobile" TEXT,
    "address" TEXT,
    "street" TEXT,
    "city" TEXT,
    "country" TEXT NOT NULL DEFAULT 'TANZANIA',
    "taxRegion" TEXT NOT NULL,
    "taxOffice" TEXT NOT NULL,
    "supplierName" TEXT,
    "supplierTin" TEXT,
    "vfdType" TEXT NOT NULL DEFAULT 'VFDNormal',
    "serial" TEXT NOT NULL,
    "certKey" TEXT NOT NULL,
    "certPassword" TEXT NOT NULL,
    "pfxFileData" BYTEA,
    "taxCodeA" INTEGER NOT NULL DEFAULT 18,
    "taxCodeB" INTEGER NOT NULL DEFAULT 0,
    "taxCodeC" INTEGER NOT NULL DEFAULT 0,
    "taxCodeD" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'READY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Machine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registration" (
    "id" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "regId" TEXT NOT NULL,
    "uin" TEXT NOT NULL,
    "receiptCode" TEXT NOT NULL,
    "routingKey" TEXT NOT NULL DEFAULT 'vfdrct',
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "tokenPath" TEXT NOT NULL DEFAULT 'vfdtoken',
    "gc" INTEGER NOT NULL DEFAULT 0,
    "dc" INTEGER NOT NULL DEFAULT 0,
    "lastDcReset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "commandCode" INTEGER NOT NULL DEFAULT 7,
    "commandMsg" TEXT NOT NULL DEFAULT 'ACTIVATED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Registration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Token" (
    "id" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "expiresIn" INTEGER NOT NULL DEFAULT 86400,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "rctNum" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "tin" TEXT NOT NULL,
    "regId" TEXT NOT NULL,
    "efdSerial" TEXT NOT NULL,
    "custIdType" TEXT NOT NULL,
    "custId" TEXT,
    "custName" TEXT,
    "mobileNum" TEXT,
    "dc" INTEGER NOT NULL,
    "gc" INTEGER NOT NULL,
    "zNum" TEXT NOT NULL,
    "rctvNum" TEXT NOT NULL,
    "totalTaxExcl" DOUBLE PRECISION NOT NULL,
    "totalTaxIncl" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "items" JSONB NOT NULL,
    "payments" JSONB NOT NULL,
    "vatTotals" JSONB NOT NULL,
    "rawXml" TEXT NOT NULL,
    "ackCode" INTEGER NOT NULL DEFAULT 0,
    "ackMsg" TEXT NOT NULL DEFAULT 'Success',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZReport" (
    "id" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "zNumber" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "tin" TEXT NOT NULL,
    "regId" TEXT NOT NULL,
    "efdSerial" TEXT NOT NULL,
    "dailyTotalAmount" DOUBLE PRECISION NOT NULL,
    "gross" DOUBLE PRECISION NOT NULL,
    "discounts" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ticketsFiscal" INTEGER NOT NULL DEFAULT 0,
    "ticketsNonFiscal" INTEGER NOT NULL DEFAULT 0,
    "ticketsVoid" INTEGER NOT NULL DEFAULT 0,
    "ticketsVoidTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "vatTotals" JSONB NOT NULL,
    "payments" JSONB NOT NULL,
    "rawXml" TEXT NOT NULL,
    "ackCode" INTEGER NOT NULL DEFAULT 0,
    "ackMsg" TEXT NOT NULL DEFAULT 'Success',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ZReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Machine_serial_key" ON "Machine"("serial");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_machineId_key" ON "Registration"("machineId");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_regId_key" ON "Registration"("regId");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_username_key" ON "Registration"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Token_accessToken_key" ON "Token"("accessToken");

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Token" ADD CONSTRAINT "Token_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZReport" ADD CONSTRAINT "ZReport_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
