import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { ConfigSchema } from "@tracepath/shared";

dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

export const config = ConfigSchema.parse(process.env);
