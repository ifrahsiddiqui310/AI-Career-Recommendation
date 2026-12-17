import test from "node:test";
import assert from "node:assert/strict";
import { validateDataset } from "../scripts/data-validate.mjs";
import { dataVersionFor, upsertRecords } from "../scripts/seed-utils.mjs";
const base={skills:[{id:"known_skill"}],programs:[],mappings:[{courseTitle:"Course",sourceUrl:"source",mappings:[{skillId:"known_skill"}]}],careers:[]};
test("accepts a mapping to a declared skill",()=>assert.deepEqual(validateDataset(base),[]));
test("rejects a misspelled skill id",()=>assert.ok(validateDataset({...base,mappings:[{...base.mappings[0],mappings:[{skillId:"knwon_skill"}]}]}).some(e=>e.includes("unknown skill id knwon_skill"))));
test("repeating the seeder upserts leaves the same database state",async()=>{const store=new Map();const collection={async replaceOne(filter,doc){store.set(JSON.stringify(filter),structuredClone(doc));}};const rows=[{slug:"program-a",title:"Program A"},{slug:"program-b",title:"Program B"}];const version=dataVersionFor(rows);const records=rows.map(x=>({...x,dataVersion:version}));const key=x=>({slug:x.slug});await upsertRecords(collection,records,key);const once=JSON.stringify([...store]);await upsertRecords(collection,records,key);assert.equal(JSON.stringify([...store]),once);assert.equal(version,dataVersionFor(rows));});
