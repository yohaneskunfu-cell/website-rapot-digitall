-- AlterTable
ALTER TABLE `behaviorgrade` ADD COLUMN `kedisiplinan` VARCHAR(191) NULL,
    ADD COLUMN `p5` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `class` ADD COLUMN `waliId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `Subject` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL DEFAULT 'UMUM',
    `kkm` INTEGER NOT NULL DEFAULT 75,
    `kktp` INTEGER NOT NULL DEFAULT 75,
    `weightTugas` INTEGER NOT NULL DEFAULT 20,
    `weightUts` INTEGER NOT NULL DEFAULT 30,
    `weightUas` INTEGER NOT NULL DEFAULT 50,
    `weightPraktik` INTEGER NOT NULL DEFAULT 0,
    `classId` VARCHAR(191) NOT NULL,
    `teacherId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Subject_classId_idx`(`classId`),
    UNIQUE INDEX `Subject_name_classId_teacherId_key`(`name`, `classId`, `teacherId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SubjectGrade` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `subjectId` VARCHAR(191) NOT NULL,
    `tugas` DECIMAL(5, 2) NOT NULL,
    `uts` DECIMAL(5, 2) NOT NULL,
    `uas` DECIMAL(5, 2) NOT NULL,
    `praktik` DECIMAL(5, 2) NULL,
    `remedial` DECIMAL(5, 2) NULL,
    `average` DECIMAL(5, 2) NOT NULL,
    `finalScore` DECIMAL(5, 2) NOT NULL,
    `isFinished` BOOLEAN NOT NULL DEFAULT false,
    `remedialNote` TEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SubjectGrade_subjectId_idx`(`subjectId`),
    UNIQUE INDEX `SubjectGrade_studentId_subjectId_key`(`studentId`, `subjectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Attendance` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Attendance_studentId_date_key`(`studentId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Extracurricular` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'EKSTRAKURIKULER',

    UNIQUE INDEX `Extracurricular_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StudentExtracurricular` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `extracurricularId` VARCHAR(191) NOT NULL,
    `predicate` VARCHAR(191) NOT NULL,
    `note` TEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `StudentExtracurricular_studentId_extracurricularId_key`(`studentId`, `extracurricularId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PromotionRecord` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `semester` VARCHAR(191) NOT NULL,
    `unfinishedCount` INTEGER NOT NULL DEFAULT 0,
    `alpaCount` INTEGER NOT NULL DEFAULT 0,
    `attendancePercent` DECIMAL(5, 2) NOT NULL,
    `ekskulComplete` BOOLEAN NOT NULL DEFAULT false,
    `sikapComplete` BOOLEAN NOT NULL DEFAULT false,
    `recommendation` VARCHAR(191) NOT NULL,
    `plenoNote` TEXT NULL,
    `decidedBy` VARCHAR(191) NULL,
    `decidedAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PromotionRecord_studentId_semester_key`(`studentId`, `semester`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Class` ADD CONSTRAINT `Class_waliId_fkey` FOREIGN KEY (`waliId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Subject` ADD CONSTRAINT `Subject_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Subject` ADD CONSTRAINT `Subject_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SubjectGrade` ADD CONSTRAINT `SubjectGrade_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SubjectGrade` ADD CONSTRAINT `SubjectGrade_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `Subject`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Attendance` ADD CONSTRAINT `Attendance_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StudentExtracurricular` ADD CONSTRAINT `StudentExtracurricular_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StudentExtracurricular` ADD CONSTRAINT `StudentExtracurricular_extracurricularId_fkey` FOREIGN KEY (`extracurricularId`) REFERENCES `Extracurricular`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionRecord` ADD CONSTRAINT `PromotionRecord_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
