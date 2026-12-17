import "dotenv/config";
import {ConfigSchema} from "@tracepath/shared";
export const config=ConfigSchema.parse(process.env);
