import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const read=async file=>JSON.parse(await readFile(path.join(root,file),"utf8"));
export function validateDataset({skills,programs,mappings,careers,courseIdeas={}}){
  const errors=[];
  const ids=new Set();
  for(const [i,s] of skills.entries()){
    if(!/^[a-z][a-z0-9_]*$/.test(s.id))errors.push(`skills[${i}]: invalid id ${s.id}`);
    if(ids.has(s.id))errors.push(`duplicate skill id ${s.id}`);
    ids.add(s.id);
  }
  for(const p of programs){
    if(!p.sourceUrl)errors.push(`${p.slug}: missing sourceUrl`);
    const seen=new Set();
    for(const c of p.courses){
      if(seen.has(c.title))errors.push(`${p.slug}: duplicate course ${c.title}`);
      seen.add(c.title);
      if((c.creditHours===null||c.semester===null)&&!c.needsReview)errors.push(`${p.slug}: unknown course field without needsReview: ${c.title}`);
    }
  }
  const programSlugs=new Set(programs.map(program=>program.slug));
  for(const [slug,ideas] of Object.entries(courseIdeas)){
    if(!programSlugs.has(slug))errors.push(`course ideas: unknown program ${slug}`);
    if(!Array.isArray(ideas)||ideas.length===0){
      errors.push(`${slug}: course ideas must contain at least one idea`);
      continue;
    }
    const ideaTitles=new Set();
    const officialTitles=new Set((programs.find(program=>program.slug===slug)?.courses??[]).map(course=>course.title.trim().toLowerCase()));
    for(const idea of ideas){
      if(!idea||typeof idea.title!=="string"||!idea.title.trim()||typeof idea.rationale!=="string"||!idea.rationale.trim()){
        errors.push(`${slug}: each course idea needs a title and rationale`);
        continue;
      }
      const title=idea.title.trim().toLowerCase();
      if(ideaTitles.has(title))errors.push(`${slug}: duplicate course idea ${idea.title}`);
      if(officialTitles.has(title))errors.push(`${slug}: course idea duplicates an official course ${idea.title}`);
      ideaTitles.add(title);
    }
  }
  for(const program of programs){
    if(!courseIdeas[program.slug]?.length)errors.push(`${program.slug}: missing course ideas`);
  }
  for(const row of mappings){
    if(!row.sourceUrl)errors.push(`${row.courseTitle}: missing sourceUrl`);
    for(const m of row.mappings)if(!ids.has(m.skillId))errors.push(`${row.courseTitle}: unknown skill id ${m.skillId}`);
  }
  for(const c of careers){
    if(!c.sourceUrl)errors.push(`${c.slug}: missing sourceUrl`);
    for(const x of [...c.requirements,...c.projectIdeas.flatMap(i=>i.skills)])if(!ids.has(x.skillId))errors.push(`${c.slug}: unknown skill id ${x.skillId}`);
  }
  return errors;
}
async function main(){const skills=await read("data/seed/skills.json"),mappings=await read("data/seed/course-skills.json"),careers=await read("data/seed/careers.json"),courseIdeas=await read("data/suggestions/course-ideas.json");const dir=path.join(root,"data/seed/programs");const programs=await Promise.all((await readdir(dir)).filter(f=>f.endsWith(".json")).map(f=>read(`data/seed/programs/${f}`)));const errors=validateDataset({skills,mappings,careers,programs,courseIdeas});if(errors.length){for(const e of errors)console.error(`data:validate: ${e}`);process.exitCode=1;}else console.log(`Validated ${skills.length} skills, ${mappings.length} course mappings, ${careers.length} careers, ${programs.length} programs and ${Object.values(courseIdeas).flat().length} non-official course ideas.`);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e);process.exitCode=1;});
