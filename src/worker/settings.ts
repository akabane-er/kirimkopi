// The settings table: one JSON value per key.
import type { MidtransMode } from "../shared/midtrans";
import type { Profile } from "../shared/profile";

export interface MidtransSettings {
	mode: MidtransMode;
	/** encrypt() output under Keys.serverKey. Never leaves the Worker. */
	server_key_enc: string;
	client_key: string;
	/** Epoch ms of the last successful test of these stored keys. */
	tested_at?: number;
}

interface Settings {
	midtrans: MidtransSettings;
	/** Set when the wizard finishes; the /api/setup routes close after that. */
	setup_done: true;
	profile: Profile;
	/** IMAGES keys, served from /img/:key. */
	avatar: string;
	cover: string;
	/** Epoch ms of the last webhook with a good signature. */
	last_webhook_at: number;
}

export async function getSetting<K extends keyof Settings>(db: D1Database, key: K): Promise<Settings[K] | null> {
	const value = await db.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first<string>("value");
	return value === null ? null : JSON.parse(value);
}

export const deleteSetting = (db: D1Database, key: keyof Settings) => db.prepare("DELETE FROM settings WHERE key = ?").bind(key).run();

export const putSetting = <K extends keyof Settings>(db: D1Database, key: K, value: Settings[K]) =>
	db
		.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
		.bind(key, JSON.stringify(value))
		.run();
