import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1798716067439 implements MigrationInterface {
    name = 'InitialSchema1798716067439'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`withdrawal_requests\` (\`id\` varchar(36) NOT NULL, \`ownerType\` varchar(20) NOT NULL, \`ownerId\` varchar(64) NOT NULL, \`ownerName\` varchar(120) NOT NULL, \`coins\` bigint NOT NULL, \`amountInrPaise\` bigint NOT NULL, \`payoutMethod\` varchar(140) NOT NULL, \`kycStatus\` varchar(20) NOT NULL DEFAULT 'Submitted', \`payoutStatus\` varchar(20) NOT NULL DEFAULT 'Pending', \`utr\` varchar(80) NULL, \`rejectionReason\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_a9eb7699c377a6e8528783f559\` (\`ownerType\`, \`ownerId\`, \`createdAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`face_filters\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(100) NOT NULL, \`category\` varchar(40) NOT NULL, \`active\` tinyint NOT NULL DEFAULT 1, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`support_tickets\` (\`id\` varchar(36) NOT NULL, \`userId\` varchar(64) NOT NULL, \`subject\` varchar(160) NOT NULL, \`message\` text NOT NULL, \`priority\` varchar(20) NOT NULL DEFAULT 'medium', \`status\` varchar(20) NOT NULL DEFAULT 'open', \`adminReply\` text NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`payment_orders\` (\`id\` varchar(36) NOT NULL, \`customerId\` varchar(64) NOT NULL, \`customerName\` varchar(120) NOT NULL, \`packageId\` varchar(255) NOT NULL, \`coinsToCredit\` bigint NOT NULL, \`amountInrPaise\` bigint NOT NULL, \`razorpayOrderId\` varchar(80) NOT NULL, \`razorpayPaymentId\` varchar(80) NULL, \`status\` varchar(20) NOT NULL DEFAULT 'created', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_536e235dcbb2d88b2b1f1ddbd8\` (\`customerId\`, \`createdAt\`), UNIQUE INDEX \`IDX_15bd4541bce7a5bf4e4932acce\` (\`razorpayOrderId\`), UNIQUE INDEX \`IDX_ff6d505df71c6fd725790eb39d\` (\`razorpayPaymentId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`coin_packages\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(100) NOT NULL, \`coins\` bigint NOT NULL, \`bonusCoins\` bigint NOT NULL DEFAULT '0', \`priceInrPaise\` bigint NOT NULL, \`badge\` varchar(40) NULL, \`active\` tinyint NOT NULL DEFAULT 1, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`push_tokens\` (\`id\` varchar(36) NOT NULL, \`userId\` varchar(64) NOT NULL, \`platform\` varchar(20) NOT NULL, \`fcmToken\` varchar(255) NOT NULL, \`voipToken\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_95b226ff93ba9b9edfd06136be\` (\`userId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`notifications\` (\`id\` varchar(36) NOT NULL, \`userId\` varchar(64) NOT NULL, \`title\` varchar(140) NOT NULL, \`body\` text NOT NULL, \`category\` varchar(40) NOT NULL DEFAULT 'system', \`isRead\` tinyint NOT NULL DEFAULT 0, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_21e65af2f4f242d4c85a92aff4\` (\`userId\`, \`createdAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`moderation_reports\` (\`id\` varchar(36) NOT NULL, \`reporterId\` varchar(64) NOT NULL, \`targetId\` varchar(64) NOT NULL, \`targetType\` varchar(30) NOT NULL, \`reason\` text NOT NULL, \`status\` varchar(20) NOT NULL DEFAULT 'open', \`actionTaken\` varchar(60) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`host_skips\` (\`id\` varchar(36) NOT NULL, \`customerId\` varchar(64) NOT NULL, \`hostId\` varchar(255) NOT NULL, \`cooldownUntil\` datetime NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_e2e99c309bbc14b9f5a994fbe6\` (\`customerId\`, \`createdAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`host_follows\` (\`id\` varchar(36) NOT NULL, \`customerId\` varchar(64) NOT NULL, \`hostId\` varchar(255) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_2eec7e5cf3999c067a97a21fc1\` (\`customerId\`, \`hostId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`cms_pages\` (\`slug\` varchar(60) NOT NULL, \`lang\` varchar(10) NOT NULL DEFAULT 'en', \`title\` varchar(160) NOT NULL, \`content\` longtext NOT NULL, \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`slug\`, \`lang\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`wallet_transactions\` CHANGE \`amountInrPaise\` \`amountInrPaise\` bigint NULL`);
        await queryRunner.query(`DROP INDEX \`IDX_740fba105e43ffdf350f0b2073\` ON \`hosts\``);
        await queryRunner.query(`ALTER TABLE \`hosts\` CHANGE \`agencyId\` \`agencyId\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`hosts\` CHANGE \`adminOverrideImageUrl\` \`adminOverrideImageUrl\` varchar(500) NULL`);
        await queryRunner.query(`ALTER TABLE \`hosts\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
        await queryRunner.query(`ALTER TABLE \`virtual_gifts\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
        await queryRunner.query(`ALTER TABLE \`customers\` CHANGE \`dateOfBirth\` \`dateOfBirth\` date NULL`);
        await queryRunner.query(`ALTER TABLE \`customers\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
        await queryRunner.query(`ALTER TABLE \`wallet_tiers\` CHANGE \`badgeText\` \`badgeText\` varchar(40) NULL`);
        await queryRunner.query(`ALTER TABLE \`chat_sessions\` CHANGE \`lastMessageAt\` \`lastMessageAt\` datetime NULL`);
        await queryRunner.query(`ALTER TABLE \`call_sessions\` CHANGE \`endReason\` \`endReason\` varchar(60) NULL`);
        await queryRunner.query(`ALTER TABLE \`call_sessions\` CHANGE \`startedAt\` \`startedAt\` datetime NULL`);
        await queryRunner.query(`ALTER TABLE \`call_sessions\` CHANGE \`endedAt\` \`endedAt\` datetime NULL`);
        await queryRunner.query(`DROP INDEX \`IDX_678217ebecd415a0db47435d15\` ON \`audit_logs\``);
        await queryRunner.query(`ALTER TABLE \`audit_logs\` CHANGE \`actorId\` \`actorId\` varchar(64) NULL`);
        await queryRunner.query(`ALTER TABLE \`audit_logs\` CHANGE \`ipAddress\` \`ipAddress\` varchar(64) NULL`);
        await queryRunner.query(`ALTER TABLE \`agencies\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
        await queryRunner.query(`ALTER TABLE \`admin_members\` CHANGE \`lastLoginAt\` \`lastLoginAt\` datetime NULL`);
        await queryRunner.query(`ALTER TABLE \`admin_members\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
        await queryRunner.query(`CREATE INDEX \`IDX_740fba105e43ffdf350f0b2073\` ON \`hosts\` (\`agencyId\`, \`createdAt\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_678217ebecd415a0db47435d15\` ON \`audit_logs\` (\`actorId\`, \`createdAt\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_678217ebecd415a0db47435d15\` ON \`audit_logs\``);
        await queryRunner.query(`DROP INDEX \`IDX_740fba105e43ffdf350f0b2073\` ON \`hosts\``);
        await queryRunner.query(`ALTER TABLE \`admin_members\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`admin_members\` CHANGE \`lastLoginAt\` \`lastLoginAt\` datetime NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`agencies\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`audit_logs\` CHANGE \`ipAddress\` \`ipAddress\` varchar(64) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`audit_logs\` CHANGE \`actorId\` \`actorId\` varchar(64) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`CREATE INDEX \`IDX_678217ebecd415a0db47435d15\` ON \`audit_logs\` (\`actorId\`, \`createdAt\`)`);
        await queryRunner.query(`ALTER TABLE \`call_sessions\` CHANGE \`endedAt\` \`endedAt\` datetime NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`call_sessions\` CHANGE \`startedAt\` \`startedAt\` datetime NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`call_sessions\` CHANGE \`endReason\` \`endReason\` varchar(60) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`chat_sessions\` CHANGE \`lastMessageAt\` \`lastMessageAt\` datetime NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`wallet_tiers\` CHANGE \`badgeText\` \`badgeText\` varchar(40) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`customers\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`customers\` CHANGE \`dateOfBirth\` \`dateOfBirth\` date NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`virtual_gifts\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`hosts\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`hosts\` CHANGE \`adminOverrideImageUrl\` \`adminOverrideImageUrl\` varchar(500) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`ALTER TABLE \`hosts\` CHANGE \`agencyId\` \`agencyId\` varchar(255) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`CREATE INDEX \`IDX_740fba105e43ffdf350f0b2073\` ON \`hosts\` (\`agencyId\`, \`createdAt\`)`);
        await queryRunner.query(`ALTER TABLE \`wallet_transactions\` CHANGE \`amountInrPaise\` \`amountInrPaise\` bigint NULL DEFAULT 'NULL'`);
        await queryRunner.query(`DROP TABLE \`cms_pages\``);
        await queryRunner.query(`DROP INDEX \`IDX_2eec7e5cf3999c067a97a21fc1\` ON \`host_follows\``);
        await queryRunner.query(`DROP TABLE \`host_follows\``);
        await queryRunner.query(`DROP INDEX \`IDX_e2e99c309bbc14b9f5a994fbe6\` ON \`host_skips\``);
        await queryRunner.query(`DROP TABLE \`host_skips\``);
        await queryRunner.query(`DROP TABLE \`moderation_reports\``);
        await queryRunner.query(`DROP INDEX \`IDX_21e65af2f4f242d4c85a92aff4\` ON \`notifications\``);
        await queryRunner.query(`DROP TABLE \`notifications\``);
        await queryRunner.query(`DROP INDEX \`IDX_95b226ff93ba9b9edfd06136be\` ON \`push_tokens\``);
        await queryRunner.query(`DROP TABLE \`push_tokens\``);
        await queryRunner.query(`DROP TABLE \`coin_packages\``);
        await queryRunner.query(`DROP INDEX \`IDX_ff6d505df71c6fd725790eb39d\` ON \`payment_orders\``);
        await queryRunner.query(`DROP INDEX \`IDX_15bd4541bce7a5bf4e4932acce\` ON \`payment_orders\``);
        await queryRunner.query(`DROP INDEX \`IDX_536e235dcbb2d88b2b1f1ddbd8\` ON \`payment_orders\``);
        await queryRunner.query(`DROP TABLE \`payment_orders\``);
        await queryRunner.query(`DROP TABLE \`support_tickets\``);
        await queryRunner.query(`DROP TABLE \`face_filters\``);
        await queryRunner.query(`DROP INDEX \`IDX_a9eb7699c377a6e8528783f559\` ON \`withdrawal_requests\``);
        await queryRunner.query(`DROP TABLE \`withdrawal_requests\``);
    }

}
