import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, ErrorNotice, LoadingBlock, SectionMarker, Table } from "../components/ui.js";
import { getAdminAudit, getAdminFeedback, getAdminMappings, getAdminReport, getCareers, getCurrentUser, getFeatures, getPrograms, importProgram, login, logout, updateAdminCareer, updateCourseSkills } from "../lib/api.js";

export function AdminPage() {
  const client = useQueryClient();
  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });
  const user = useQuery({ queryKey: ["current-user"], queryFn: getCurrentUser, retry: false });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const signIn = useMutation({ mutationFn: () => login(email, password), onSuccess: (result) => { client.setQueryData(["current-user"], result); setPassword(""); } });
  const signOut = useMutation({ mutationFn: logout, onSuccess: () => { client.removeQueries({ queryKey: ["current-user"] }); } });
  if (features.isLoading || user.isLoading) return <div className="container page-intro"><LoadingBlock label="Checking faculty access" /></div>;
  if (!features.data?.adminConsole) return <div className="container page-intro"><h1>Faculty review is unavailable.</h1><p>This workspace is disabled by the server feature flag.</p></div>;
  if (user.data?.user.role !== "admin") {
    return <div className="container admin-page"><header className="page-intro"><p className="mono-label eyebrow">FACULTY WORKSPACE</p><h1>Sign in to review the knowledge base.</h1><p>Only administrator accounts can edit program, skill, and career data.</p></header>{signIn.isError && <ErrorNotice message={signIn.error.message} />}<form className="admin-login" onSubmit={(event) => { event.preventDefault(); signIn.mutate(); }}><div className="field"><label htmlFor="admin-email">Email</label><input className="input" id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></div><div className="field"><label htmlFor="admin-password">Password</label><input className="input" id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div><Button type="submit" disabled={signIn.isPending}>Sign in</Button></form></div>;
  }
  return <div className="container admin-page"><header className="page-intro"><p className="mono-label eyebrow">ADMIN · DATA REVIEW</p><h1>Review the map’s source data.</h1><p>Edits are validated, versioned, and recorded with the administrator account that made them.</p><div className="admin-toolbar"><span>{user.data.user.name} · {user.data.user.email}</span><Button className="secondary" onClick={() => signOut.mutate()}>Sign out</Button></div></header>
    <DataDashboard /><ProgramImporter /><MappingEditor /><CareerEditor /><FeedbackDashboard /><AuditTrail />
  </div>;
}

function DataDashboard() {
  const query = useQuery({ queryKey: ["admin-report"], queryFn: getAdminReport });
  if (query.isLoading) return <section className="section"><LoadingBlock /></section>;
  if (query.isError || !query.data) return <section className="section"><ErrorNotice message="The data report could not be loaded." onRetry={() => void query.refetch()} /></section>;
  const { programs, skills, courseSkills, careers } = query.data;
  return <section className="section"><SectionMarker number="01" label="Data completeness" /><p className="small muted">Data version <span className="mono">{query.data.dataVersion?.slice(0, 12) ?? "unavailable"}</span></p><div className="admin-metrics"><p><strong>{programs.total}</strong><span>programs · {programs.needsReview} under review</span></p><p><strong>{skills.total}</strong><span>skills · {skills.draft} drafts</span></p><p><strong>{courseSkills.total}</strong><span>course-skill links · {courseSkills.draft} drafts</span></p><p><strong>{careers.total}</strong><span>careers · {careers.draft} drafts</span></p></div>{programs.flaggedCourses.length > 0 && <Table label="Roadmap fields requiring review"><thead><tr><th scope="col">Program</th><th scope="col">Course</th><th scope="col">Semester</th><th scope="col">Credit hours</th></tr></thead><tbody>{programs.flaggedCourses.map((item, index) => <tr key={`${item.programSlug}-${item.title}-${index}`}><th scope="row">{item.programSlug}</th><td>{item.title}</td><td>{item.semester ?? "Under review"}</td><td>{item.creditHours ?? "Under review"}</td></tr>)}</tbody></Table>}</section>;
}

function ProgramImporter() {
  const client = useQueryClient();
  const programs = useQuery({ queryKey: ["programs"], queryFn: getPrograms });
  const [slug, setSlug] = useState("");
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const importRequest = useMutation({ mutationFn: ({ program, dryRun }: { program: unknown; dryRun: boolean }) => importProgram(program, dryRun), onSuccess: async (_result, variables) => { if (!variables.dryRun) { await client.invalidateQueries({ queryKey: ["programs"] }); await client.invalidateQueries({ queryKey: ["admin-report"] }); await client.invalidateQueries({ queryKey: ["admin-audit"] }); } } });
  const choose = (value: string) => { setSlug(value); const program = programs.data?.find((item) => item.slug === value); setJson(program ? JSON.stringify(program, null, 2) : ""); setError(""); importRequest.reset(); };
  const submit = (dryRun: boolean) => { try { setError(""); importRequest.mutate({ program: JSON.parse(json), dryRun }); } catch { setError("Paste a valid program JSON document before previewing the import."); } };
  return <section className="section"><SectionMarker number="02" label="Program importer" /><p>Paste a program seed to validate it and inspect changed fields before saving.</p><div className="field"><label htmlFor="import-program">Program</label><select className="select" id="import-program" value={slug} onChange={(event) => choose(event.target.value)}><option value="">Select existing program or paste a new one</option>{programs.data?.map((program) => <option key={program.slug} value={program.slug}>{program.name}</option>)}</select></div><div className="field"><label htmlFor="program-json">Program JSON</label><textarea className="textarea code-editor" id="program-json" spellCheck={false} value={json} onChange={(event) => setJson(event.target.value)} /></div>{error && <p className="error-text" role="alert">{error}</p>}{importRequest.isError && <ErrorNotice message={importRequest.error.message} />}{importRequest.data && <div className="notice" role="status"><strong>{importRequest.data.dryRun ? "Preview ready" : "Program saved"}</strong><p>{importRequest.data.created ? "This slug will create a program." : `Fields changed: ${importRequest.data.changedFields.join(", ") || "none"}.`}</p>{importRequest.data.dataVersion && <span className="mono">Data version {importRequest.data.dataVersion.slice(0, 12)}</span>}</div>}<div className="button-row"><Button className="secondary" onClick={() => submit(true)} disabled={!json || importRequest.isPending}>Validate and preview</Button><Button onClick={() => submit(false)} disabled={!json || importRequest.isPending || !importRequest.data?.dryRun}>Apply import</Button></div></section>;
}

type MappingRecord = Record<string, unknown> & { courseId: string; skillId: string; contribution: number; rationale: string; reviewStatus: string; sourceUrl: string; verifiedAt: string; dataConfidence: string };
function MappingEditor() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin-mappings"], queryFn: getAdminMappings });
  const [index, setIndex] = useState("");
  const [contribution, setContribution] = useState("0");
  const [rationale, setRationale] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const save = useMutation({ mutationFn: (mapping: MappingRecord) => updateCourseSkills([mapping], reviewed), onSuccess: async () => { await client.invalidateQueries({ queryKey: ["admin-mappings"] }); await client.invalidateQueries({ queryKey: ["admin-report"] }); await client.invalidateQueries({ queryKey: ["admin-audit"] }); } });
  const mappings = (query.data ?? []) as MappingRecord[];
  const selected = mappings.find((_, rowIndex) => String(rowIndex) === index);
  const select = (value: string) => { setIndex(value); const row = mappings[Number(value)]; setContribution(String(row?.contribution ?? 0)); setRationale(String(row?.rationale ?? "")); setReviewed(row?.reviewStatus === "reviewed"); save.reset(); };
  const submit = () => { if (!selected) return; save.mutate({ ...selected, contribution: Number(contribution), rationale, reviewStatus: reviewed ? "reviewed" : "draft" }); };
  return <section className="section"><SectionMarker number="03" label="Course-skill mapping editor" /><p>Adjust a mapping’s contribution and rationale. Review status is recorded with your account.</p>{query.isLoading ? <LoadingBlock /> : query.isError ? <ErrorNotice message="Course-skill mappings could not be loaded." onRetry={() => void query.refetch()} /> : <><div className="field"><label htmlFor="mapping-choice">Course and skill</label><select className="select" id="mapping-choice" value={index} onChange={(event) => select(event.target.value)}><option value="">Choose a mapping</option>{mappings.map((item, rowIndex) => <option key={`${item.courseId}-${item.skillId}`} value={rowIndex}>{item.courseId} → {item.skillId} · {item.reviewStatus}</option>)}</select></div>{selected && <div className="mapping-edit"><div className="field"><label htmlFor="mapping-contribution">Contribution (0 to 1)</label><input className="input" id="mapping-contribution" type="number" min="0" max="1" step="0.05" value={contribution} onChange={(event) => setContribution(event.target.value)} /></div><div className="field"><label htmlFor="mapping-rationale">Rationale</label><textarea className="textarea" id="mapping-rationale" value={rationale} onChange={(event) => setRationale(event.target.value)} /></div><label className="check-row"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />Mark this mapping reviewed</label><Button onClick={submit} disabled={save.isPending || !rationale.trim() || Number(contribution) < 0 || Number(contribution) > 1}>Save mapping</Button>{save.isError && <ErrorNotice message={save.error.message} />}{save.data && <p className="notice" role="status">Saved; data version {save.data.dataVersion.slice(0, 12)}.</p>}</div>}</>}</section>;
}

function CareerEditor() {
  const client = useQueryClient();
  const careers = useQuery({ queryKey: ["careers"], queryFn: getCareers });
  const [slug, setSlug] = useState("");
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const save = useMutation({ mutationFn: (career: unknown) => updateAdminCareer(slug, career), onSuccess: async () => { await client.invalidateQueries({ queryKey: ["careers"] }); await client.invalidateQueries({ queryKey: ["admin-report"] }); await client.invalidateQueries({ queryKey: ["admin-audit"] }); } });
  const choose = (value: string) => { setSlug(value); const career = careers.data?.find((item) => item.slug === value); setJson(career ? JSON.stringify(career, null, 2) : ""); setError(""); save.reset(); };
  const submit = () => { try { setError(""); save.mutate(JSON.parse(json) as unknown); } catch { setError("Paste a valid career JSON document before saving."); } };
  return <section className="section"><SectionMarker number="04" label="Career profile editor" /><p>Update requirements, project ideas, sources, or the review state. Shared schemas validate the full document.</p><div className="field"><label htmlFor="career-choice">Career</label><select className="select" id="career-choice" value={slug} onChange={(event) => choose(event.target.value)}><option value="">Choose a career profile</option>{careers.data?.map((career) => <option key={career.slug} value={career.slug}>{career.title}</option>)}</select></div><div className="field"><label htmlFor="career-json">Career JSON</label><textarea className="textarea code-editor" id="career-json" spellCheck={false} value={json} onChange={(event) => setJson(event.target.value)} /></div>{error && <p className="error-text" role="alert">{error}</p>}{save.isError && <ErrorNotice message={save.error.message} />}{save.data && <p className="notice" role="status">Saved; data version {save.data.dataVersion.slice(0, 12)}.</p>}<Button onClick={submit} disabled={!slug || !json || save.isPending}>Validate and save career</Button></section>;
}

function FeedbackDashboard() {
  const query = useQuery({ queryKey: ["admin-feedback"], queryFn: getAdminFeedback });
  return <section className="section"><SectionMarker number="05" label="Student feedback" />{query.isLoading ? <LoadingBlock /> : query.isError ? <ErrorNotice message="Feedback could not be loaded." onRetry={() => void query.refetch()} /> : <><p>{query.data?.total ?? 0} responses · average rating {query.data?.averageRating?.toFixed(1) ?? "not available"} · agreement {query.data?.agreementRate === null || query.data?.agreementRate === undefined ? "not available" : `${Math.round(query.data.agreementRate * 100)}%`}</p><Table label="Recent student feedback"><thead><tr><th scope="col">Career</th><th scope="col">Rating</th><th scope="col">Agrees</th><th scope="col">Comment</th></tr></thead><tbody>{(query.data?.entries ?? []).slice(0, 30).map((entry, index) => <tr key={String(entry._id ?? index)}><th scope="row">{String(entry.careerSlug ?? "")}</th><td>{String(entry.rating ?? "")}</td><td>{entry.agrees ? "Yes" : "No"}</td><td>{String(entry.comment ?? "")}</td></tr>)}</tbody></Table></>}</section>;
}

function AuditTrail() {
  const query = useQuery({ queryKey: ["admin-audit"], queryFn: getAdminAudit });
  return <section className="section"><SectionMarker number="06" label="Audit trail" />{query.isLoading ? <LoadingBlock /> : query.isError ? <ErrorNotice message="The audit trail could not be loaded." onRetry={() => void query.refetch()} /> : <Table label="Recent audited edits"><thead><tr><th scope="col">Time</th><th scope="col">Administrator</th><th scope="col">Change</th><th scope="col">Target</th></tr></thead><tbody>{(query.data ?? []).map((entry, index) => <tr key={String(entry._id ?? index)}><td>{String(entry.createdAt ?? "")}</td><td>{String(entry.actorId ?? "")}</td><td>{String(entry.action ?? "")}</td><td>{String(entry.target ?? "")}</td></tr>)}</tbody></Table>}</section>;
}
