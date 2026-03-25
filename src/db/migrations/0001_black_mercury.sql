CREATE TABLE `payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` integer NOT NULL,
	`reference` text NOT NULL,
	`amount` real NOT NULL,
	`vendor` text,
	`notes` text
);
