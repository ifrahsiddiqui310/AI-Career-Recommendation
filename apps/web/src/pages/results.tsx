import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getCareer, getExplanation, getFeatures, getProgram, getRecommendation, getSkills, saveFeedback, simulateRecommendation, type Career, type CareerResult, type SimulationAction, type StudentInput } from "../lib/api.js";
import { Button, Chip, EmptyState, ErrorNotice, LoadingBlock, SectionMarker, Sheet } from "../components/ui.js";
import { TraceMap } from "../components/trace-map.js";

function MatchNumeral({ result }: { result: CareerResult }) {
  return <div className="match-grid" aria-label={`Current match ${result.matchPercent} percent; projected match ${result.projectedPercent} percent; change plus ${result.deltaPercent} points`}>
    <div className="match-main"><span className="match-number figure">{result.matchPercent}<span className="percent-sign">%</span></span><span className="match-label mono-label">MATCH · NOW</span><div className="trace-bar" aria-hidden="true"><span style={{ width: `${result.matchPercent}%` }} /></div></div>
    <div className="match-side"><span className="mono-label">AT GRADUATION</span><strong>{result.projectedPercent}%</strong><span className="small">if you complete the remaining roadmap</span></div>
    <div className="match-side"><span className="mono-label">CHANGE</span><strong>+{result.deltaPercent}</strong><span className="small">percentage points</span></div>
  </div>;
}

function SkillLedger({ result, career, names }: { result: CareerResult; career?: Career | undefined; names: Map<string, string> }) {
  const [sort, setSort] = useState<"status" | "skill">("status");
  const reqs = career?.requirements ?? [];
  const rows = useMemo(() => reqs.map((requirement) => {
    const strength = result.strengths.find((item) => item.skillId === requirement.skillId);
    const partial = result.partial.find((item) => item.skillId === requirement.skillId);
    const gap = result.gaps.find((item) => item.skillId === requirement.skillId);
    const level = strength?.level ?? partial?.level ?? gap?.level ?? 0;
    const status = strength ? "Strong" : partial ? "Partial" : "Gap";
    const sources = strength?.because.filter((source) => source.type === "course").map((source) => source.courseTitle ?? source.courseId ?? "Course") ?? [];
    return { requirement, level, status, sources };
  }).sort((a, b) => sort === "skill" ? a.requirement.skillId.localeCompare(b.requirement.skillId) : ["Gap", "Partial", "Strong"].indexOf(a.status) - ["Gap", "Partial", "Strong"].indexOf(b.status) || a.requirement.skillId.localeCompare(b.requirement.skillId)), [career, result, sort]);
  return <div className="ledger-wrap"><table className="ledger"><caption className="sr-only">Skill evidence for {career?.title ?? result.title}</caption><thead><tr><th scope="col"><button className="table-sort" type="button" onClick={() => setSort("skill")}>Skill / ID</button></th><th scope="col">Required / current</th><th scope="col"><button className="table-sort" type="button" onClick={() => setSort("status")}>Status</button></th><th scope="col">Evidence</th></tr></thead><tbody>{rows.map(({ requirement, level, status, sources }) => <tr key={requirement.skillId}><th scope="row"><span>{names.get(requirement.skillId) ?? requirement.skillId.replaceAll("_", " ")}</span><br /><span className="mono muted">{requirement.skillId}</span></th><td><span className="mono">{requirement.requiredLevel.toFixed(1)} / {level.toFixed(2)}</span><div className="scale" aria-label={`Required ${requirement.requiredLevel.toFixed(1)}; current ${level.toFixed(2)}`}><i className="scale-required" style={{ left: `${requirement.requiredLevel * 100}%` }} /><i className="scale-current" style={{ left: `${Math.min(1, level) * 100}%` }} /></div></td><td><span className={`status-word ${status.toLowerCase()}`}>{status}</span></td><td className="small">{sources.length ? sources.join(", ") : "No course evidence yet"}</td></tr>)}</tbody></table></div>;
}

function ConfidenceNote({ confidence }: { confidence: CareerResult["confidence"] }) {
  const message = confidence === "low"
    ? "This degree’s roadmap is still being verified, so treat this ranking as a rough guide."
    : confidence === "medium"
      ? "Some of this match comes from reported skills or roadmap details that still need review."
      : "This estimate is mostly supported by completed coursework and skill evidence.";
  return <p className="score-caption"><span className="mono-label">{confidence} confidence</span> · {message} A fit estimate, not a prediction.</p>;
}

function CareerDetailSheet({ slug, result, onClose }: { slug: string; result?: CareerResult | undefined; onClose: () => void }) {
  const query = useQuery({ queryKey: ["career", slug], queryFn: () => getCareer(slug) });
  return <Sheet title={query.data?.title ?? "Career details"} onClose={onClose}>
    {query.isLoading ? <LoadingBlock /> : query.isError || !query.data ? <ErrorNotice message="We couldn't load this career profile. Try again on the full page." /> : <CareerSheetContent career={query.data} result={result} />}
  </Sheet>;
}

function CareerSheetContent({ career, result }: { career: Career; result?: CareerResult | undefined }) {
  return <div className="sheet-content"><p className="mono-label eyebrow">CAREER DETAIL · {career.family}</p><h2>{career.title}</h2><p>{career.summary}</p>{result && <><MatchNumeral result={result} /><ConfidenceNote confidence={result.confidence} /></>}
    <SectionMarker number="01" label="Path in" /><ol>{career.pathSteps.map((step) => <li key={step}>{step}</li>)}</ol>
    <SectionMarker number="02" label="Starter projects" /><ul>{career.projectIdeas.map((idea) => <li key={idea.title}><strong>{idea.title}</strong><span className="muted"> · {idea.skills.map((skill) => skill.skillId.replaceAll("_", " ")).join(", ")}</span></li>)}</ul>
    {result?.nextBestActions.length ? <><SectionMarker number="03" label="Next useful actions" /><ul className="action-list">{result.nextBestActions.map((action) => <li key={action.id}><span><strong>{action.title}</strong><br /><span className="small muted">{action.reason}</span></span><span className="gain">+{action.deltaPercent}</span></li>)}</ul></> : null}
    <p className="small muted">Career requirement profile pending expert review. <Link to={`/careers/${career.slug}`}>Open full career page →</Link></p>
  </div>;
}

function CareerExplanation({ id, careerSlug }: { id: string; careerSlug: string }) {
  const explanation = useMutation({ mutationFn: () => getExplanation(id, careerSlug) });
  return <div className="explanation-wrap"><Button className="secondary" type="button" onClick={() => explanation.mutate()} disabled={explanation.isPending}>{explanation.isPending ? "Preparing explanation…" : "Explain this comparison"}</Button>{explanation.isError && <ErrorNotice message="An explanation is unavailable right now. The deterministic scores above are unchanged." />}{explanation.data && <section className="explanation" aria-label="Career fit explanation"><p className="mono-label">{explanation.data.mode === "ai" ? "AI-WRITTEN SUMMARY OF THE SCORES ABOVE" : "TEMPLATE SUMMARY OF THE SCORES ABOVE"}</p><p>{explanation.data.summary}</p><h3>Four-week plan</h3><ol>{explanation.data.fourWeekPlan.map((step) => <li key={step}>{step}</li>)}</ol></section>}</div>;
}

function CareerFeedback({ recommendationId, careerSlug, enabled }: { recommendationId: string; careerSlug: string; enabled: boolean }) {
  const [rating, setRating] = useState(3);
  const [agrees, setAgrees] = useState(true);
  const [comment, setComment] = useState("");
  const feedback = useMutation({ mutationFn: () => saveFeedback({ recommendationId, careerSlug, rating, agrees, ...(comment.trim() ? { comment: comment.trim() } : {}) }) });
  if (!enabled) return null;
  return <form className="feedback-form" onSubmit={(event) => { event.preventDefault(); feedback.mutate(); }}><h3>Does this ranking look right to you?</h3><div className="field"><span className="field-label">Rate this career match</span><div className="feedback-options" role="radiogroup" aria-label="Career match rating">{[1, 2, 3, 4, 5].map((value) => <label key={value}><input type="radio" name={`rating-${careerSlug}`} value={value} checked={rating === value} onChange={() => setRating(value)} />{value}</label>)}</div></div><div className="field"><span className="field-label">Do you agree with this match?</span><div className="feedback-options"><label><input type="radio" name={`agree-${careerSlug}`} checked={agrees} onChange={() => setAgrees(true)} />Yes</label><label><input type="radio" name={`agree-${careerSlug}`} checked={!agrees} onChange={() => setAgrees(false)} />No</label></div></div><div className="field"><label htmlFor={`feedback-${careerSlug}`}>What should we understand about this match? (optional)</label><textarea className="textarea" id={`feedback-${careerSlug}`} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} /></div><Button type="submit" disabled={feedback.isPending || feedback.isSuccess}>{feedback.isPending ? "Sending…" : feedback.isSuccess ? "Feedback received" : "Send feedback"}</Button>{feedback.isError && <ErrorNotice message="Your feedback could not be saved. Try again later." />}{feedback.isSuccess && <p role="status" className="small muted">Thanks. Your response will inform the next evaluation.</p>}</form>;
}

function WhatIfPanel({ student, results, skills, enabled, electiveEnabled }: { student: StudentInput; results: CareerResult[]; skills: { id: string; name: string }[]; enabled: boolean; electiveEnabled: boolean }) {
  const [actions, setActions] = useState<SimulationAction[]>([]);
  const [courseId, setCourseId] = useState("");
  const [projectKey, setProjectKey] = useState("");
  const [skillId, setSkillId] = useState("");
  const [level, setLevel] = useState<"aware" | "working" | "strong">("working");
  const program = useQuery({ queryKey: ["program", student.programSlug], queryFn: () => getProgram(student.programSlug), enabled });
  const simulation = useMutation({ mutationFn: () => simulateRecommendation(student, actions) });
  if (!enabled) return null;
  const projects = results.flatMap((result) => result.nextBestActions.filter((item) => item.type === "project").map((item) => ({ careerSlug: result.careerSlug, title: item.title })));
  const addCourse = () => { if (courseId && !actions.some((item) => item.type === "course" && item.courseId === courseId)) setActions((items) => [...items, { type: "course", courseId }]); setCourseId(""); simulation.reset(); };
  const addProject = () => { const [careerSlug, ...titleParts] = projectKey.split("|"); const projectTitle = titleParts.join("|"); if (careerSlug && projectTitle) setActions((items) => [...items, { type: "project", careerSlug, projectTitle }]); setProjectKey(""); simulation.reset(); };
  const addSkill = () => { if (skillId && !actions.some((item) => item.type === "skill" && item.skillId === skillId)) setActions((items) => [...items, { type: "skill", skillId, level }]); setSkillId(""); simulation.reset(); };
  const removeAction = (index: number) => { setActions((items) => items.filter((_, itemIndex) => itemIndex !== index)); simulation.reset(); };
  return <section className="section what-if-panel"><SectionMarker number="03" label="Try a next step" /><p>Add a roadmap course, project, or skill to see how the deterministic estimates could change. A course scenario assumes completion; a skill scenario assumes project evidence. These scenarios are temporary and do not edit your saved result.</p>
    {program.isLoading ? <LoadingBlock /> : program.isError || !program.data ? <ErrorNotice message="The roadmap needed for simulation is unavailable." /> : <div className="what-if-controls"><div className="field"><label htmlFor="whatif-course">Course or elective</label><select className="select" id="whatif-course" value={courseId} onChange={(event) => setCourseId(event.target.value)}><option value="">Choose a course</option>{program.data.courses.map((course) => { const id = course.title.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); const status = student.courseStatus[id]; const isElective = course.kind === "elective" || program.data.electivePools.some((pool) => pool.courses.some((title) => title.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === id)); if (status === "completed" || status === "skipped" || (isElective && !electiveEnabled)) return null; return <option key={id} value={id}>{isElective ? "Elective · " : ""}{course.title}{status === "in_progress" ? " · in progress" : ""}</option>; })}</select></div><Button className="secondary" type="button" onClick={addCourse} disabled={!courseId}>Add course</Button>
      <div className="field"><label htmlFor="whatif-project">Project idea</label><select className="select" id="whatif-project" value={projectKey} onChange={(event) => setProjectKey(event.target.value)}><option value="">Choose a suggested project</option>{projects.map((item) => <option key={`${item.careerSlug}-${item.title}`} value={`${item.careerSlug}|${item.title}`}>{item.title} · {item.careerSlug}</option>)}</select></div><Button className="secondary" type="button" onClick={addProject} disabled={!projectKey}>Add project</Button>
      <div className="field"><label htmlFor="whatif-skill">Skill to practise</label><select className="select" id="whatif-skill" value={skillId} onChange={(event) => setSkillId(event.target.value)}><option value="">Choose a skill</option>{skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}</select></div><div className="field"><label htmlFor="whatif-level">Self-reported level</label><select className="select" id="whatif-level" value={level} onChange={(event) => setLevel(event.target.value as typeof level)}><option value="aware">Aware</option><option value="working">Working</option><option value="strong">Strong</option></select></div><Button className="secondary" type="button" onClick={addSkill} disabled={!skillId}>Add skill</Button></div>}
    {actions.length > 0 && <><ul className="action-list">{actions.map((action, index) => <li key={`${action.type}-${index}`}><span>{action.type === "course" ? `Course · ${action.courseId}` : action.type === "project" ? `Project · ${action.projectTitle}` : `Skill · ${action.skillId} · ${action.level}`}</span><button type="button" className="button text" onClick={() => removeAction(index)}>Remove</button></li>)}</ul><Button type="button" onClick={() => simulation.mutate()} disabled={simulation.isPending}>{simulation.isPending ? "Recalculating…" : "Calculate scenario"}</Button></>}
    {simulation.isError && <ErrorNotice message="This scenario could not be calculated. Your saved ranking is unchanged." />}
    {simulation.data && <div className="simulation-results" role="status"><h3>Estimated change by career</h3><ul>{simulation.data.deltas.map((delta) => <li key={delta.careerSlug}><span>{results.find((item) => item.careerSlug === delta.careerSlug)?.title ?? delta.careerSlug}</span><span className="mono">{delta.beforePercent}% → {delta.afterPercent}% ({delta.deltaPercent >= 0 ? "+" : ""}{delta.deltaPercent})</span></li>)}</ul></div>}
  </section>;
}

export function ResultsPage() {
  const { id = "" } = useParams();
  const [careerSlug, setCareerSlug] = useState<string | null>(null);
  const recommendation = useQuery({ queryKey: ["recommendation", id], queryFn: () => getRecommendation(id), enabled: Boolean(id) });
  const skills = useQuery({ queryKey: ["skills"], queryFn: getSkills });
  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });
  const careers = useQuery({ queryKey: ["careers"], queryFn: async () => (await import("../lib/api.js")).getCareers() });
  const names = useMemo(() => new Map((skills.data ?? []).map((skill) => [skill.id, skill.name] as const)), [skills.data]);
  if (recommendation.isLoading) return <div className="container page-intro"><LoadingBlock label="Loading career results" /></div>;
  if (recommendation.isError || !recommendation.data) return <div className="container page-intro"><ErrorNotice message="We couldn't load your results. Your answers are saved, so try again in a moment." onRetry={() => void recommendation.refetch()} /></div>;
  const results = recommendation.data.results;
  const completedCourseSources = Object.values(recommendation.data.profileSnapshot?.courseStatus ?? {}).filter((status) => status === "completed").length;
  const traceCareers = results.slice(0, 3).map((result) => ({ slug: result.careerSlug, title: result.title }));
  return <div className="container results-page">
    <header className="page-intro"><p className="mono-label eyebrow">YOUR CAREER MAP · {recommendation.data.engineVersion}</p><h1>Here’s where your evidence points.</h1><p>These fit estimates compare your courses and reported skills with the requirements in each career profile.</p>{features.data?.pdfExport && <div className="export-tools"><Button className="secondary" type="button" onClick={() => window.print()}>Print or save as PDF</Button></div>}</header>
    <p className="score-caption">Fit estimate based on {completedCourseSources} of your completed courses. Not a prediction.</p>
    {completedCourseSources === 0 && <EmptyState title="Mark the courses you’ve finished and your results will appear here."><Link to="/start">Update your roadmap</Link> to add course evidence. This snapshot stays available while you do.</EmptyState>}
    <section className="section"><SectionMarker number="01" label="The routes" /><TraceMap careers={traceCareers} completedCourses={completedCourseSources} /><p className="small muted">The map links course evidence to skills and example careers. The ranked list below has the complete results.</p></section>
    <div className="results-layout"><aside className="results-rail"><p className="mono-label">CAREER INDEX · {results.length}</p><ol>{results.map((result, index) => <li key={result.careerSlug}><a href={`#${result.careerSlug}`}><span className="mono">{String(index + 1).padStart(2, "0")}</span> {result.title}<span className="mono"> · {result.matchPercent}%</span></a></li>)}</ol><Link className="button secondary compare-link" to={`/compare?careers=${results.slice(0, 3).map((result) => result.careerSlug).join(",")}`}>Compare top three</Link></aside>
      <section aria-label="Ranked career matches"><SectionMarker number="02" label="Ranked careers" />{results.map((result, index) => {
        const career = careers.data?.find((item) => item.slug === result.careerSlug);
        return <article className="career-result" id={result.careerSlug} key={result.careerSlug}>
          <div className="career-heading"><div><p className="mono-label">{String(index + 1).padStart(2, "0")} / {career?.family ?? "CAREER PATH"}</p><h2>{result.title}</h2></div><Chip tone={result.confidence === "high" ? "ok" : result.confidence === "medium" ? "partial" : "gap"}>{result.confidence} confidence</Chip></div>
          <MatchNumeral result={result} /><ConfidenceNote confidence={result.confidence} />
          <CareerExplanation id={id} careerSlug={result.careerSlug} />
          {result.gateApplied && <p className="notice small">A core skill is below 0.25 coverage, so the core gate limits this match estimate to 70%.</p>}
          <div className="result-columns"><div className="result-block"><h3>Where evidence is strongest</h3>{result.strengths.length ? <ul>{result.strengths.slice(0, 5).map((item) => <li key={item.skillId}><strong>{names.get(item.skillId) ?? item.skillId.replaceAll("_", " ")}</strong><span className="mono muted"> · {item.skillId}</span></li>)}</ul> : <p className="small muted">No skill has reached the strong threshold yet.</p>}</div>
            <div className="result-block"><h3>Gaps to work on</h3>{result.gaps.length ? <ul>{result.gaps.slice(0, 5).map((item) => <li key={item.skillId}><strong>{names.get(item.skillId) ?? item.skillId.replaceAll("_", " ")}</strong><span className="small muted"> · {item.tier} · needs {item.required.toFixed(1)}</span></li>)}</ul> : <p className="small muted">No defining gaps in the listed requirements.</p>}</div></div>
          <div className="result-block next-actions"><h3>Next useful steps</h3>{result.nextBestActions.length ? <ul className="action-list">{result.nextBestActions.map((action) => <li key={action.id}><span><strong>{action.title}</strong><br /><span className="small muted">{action.reason}</span></span><span className="gain">+{action.deltaPercent}</span></li>)}</ul> : <p className="small muted">More course and project evidence will make useful next steps clearer.</p>}{features.data?.electiveAdvisor && result.nextBestActions.some((action) => action.type === "elective") && <div className="elective-advisor"><h4 className="mono-label">ELECTIVE ADVISOR · {result.title}</h4><p className="small muted">Based on the skills this career requires and your current evidence.</p><ol>{result.nextBestActions.filter((action) => action.type === "elective").map((action) => <li key={action.id}><strong>{action.title}</strong><span className="gain">+{action.deltaPercent}</span><br /><span className="small muted">{action.reason}</span></li>)}</ol></div>}</div>
          <details className="ledger-details"><summary>Open the skill ledger</summary><SkillLedger result={result} career={career} names={names} /></details>
          <div className="career-actions"><button className="button secondary" type="button" onClick={() => setCareerSlug(result.careerSlug)}>Career detail</button><Link className="button text" to={`/careers/${result.careerSlug}?recommendation=${id}`}>Full career page →</Link></div>
          <CareerFeedback recommendationId={id} careerSlug={result.careerSlug} enabled={features.data?.feedback ?? false} />
        </article>;
      })}</section>
    </div>
    {recommendation.data.profileSnapshot && features.data?.whatIf && <WhatIfPanel student={recommendation.data.profileSnapshot} results={results} skills={skills.data ?? []} enabled={features.data.whatIf} electiveEnabled={features.data.electiveAdvisor} />}
    {careerSlug && <CareerDetailSheet slug={careerSlug} result={results.find((item) => item.careerSlug === careerSlug)} onClose={() => setCareerSlug(null)} />}
    <p className="small muted data-version">Data version <span className="mono">{recommendation.data.dataVersion.slice(0, 12)}</span>. Percentages are similarity estimates, not predictions.</p>
  </div>;
}
