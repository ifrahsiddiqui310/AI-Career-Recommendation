import {createHash} from "node:crypto";
export const dataVersionFor=(data)=>createHash("sha256").update(JSON.stringify(data)).digest("hex");
export async function upsertRecords(collection,items,keyFor){for(const item of items)await collection.replaceOne(keyFor(item),item,{upsert:true});}
