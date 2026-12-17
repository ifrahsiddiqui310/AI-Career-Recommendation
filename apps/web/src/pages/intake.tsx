import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createRecommendation, getCareers, getFeatures, getProgram, getPrograms, getSkills, suggestSkills, type StudentInput } from "../lib/api.js";
import { clearDraft, readDraft, saveDraft, type IntakeDraft } from "../lib/draft.js";
import { Button, ErrorNotice, LoadingBlock, SectionMarker } from "../components/ui.js";
import { RoadmapTimeline, type RoadmapStatus } from "../components/roadmap.js";

const steps = ["Degree", "Progress", "Skills", "Interests"];
const evidenceOptions = ["project", "internship", "certification", "coursework", "none"] as const;

export function IntakePage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<IntakeDraft>(() => readDraft());
  const [skillSearch, setSkillSearch] = useState("");
  const [skillDescription, setSkillDescription] = useState("");
  const [skillToAdd, setSkillToAdd] = useState("");
  const [interestKind, setInterestKind] = useState<"skill" | "family">("skill");
  const [interestValue, setInterestValue] = useState("");
  const [interestWeight, setInterestWeight] = useState<1 | 2 | 3>(2);
  const [submitError, setSubmitError] = useState("");
  const programList = useQuery({ queryKey: ["programs"], queryFn: getPrograms });
  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });
  const programQuery = useQuery({ queryKey: ["program", draft.programSlug], queryFn: () => getProgram(draft.programSlug), enabled: draft.step >= 1 && Boolean(draft.programSlug) });
  const skillQuery = useQuery({ queryKey: ["skills"], queryFn: getSkills, enabled: draft.step >= 2 });
  const careerQuery = useQuery({ queryKey: ["careers"], queryFn: getCareers, enabled: draft.step === 3 });
  const recommendation = useMutation({
    mutationFn: (input: StudentInput) => createRecommendation(input),
    onSuccess: (result) => { clearDraft(); navigate(`/results/${result.id}`); },
    onError: (error) => setSubmitError(error instanceof Error ? error.message : "We couldn't load your results. Your answers are saved, so try again in a moment."),
  });
  const skillSuggestions = useMutation({ mutationFn: suggestSkills });

  useEffect(() => { saveDraft(draft); }, [draft]);
  const update = (patch: Partial<IntakeDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const filteredSkills = useMemo(() => (skillQuery.data ?? []).filter((skill) => `${skill.name} ${skill.id}`.toLowerCase().includes(skillSearch.toLowerCase())), [skillQuery.data, skillSearch]);
  const families = useMemo(() => [...new Set((careerQuery.data ?? []).map((career) => career.family))].sort(), [careerQuery.data]);
  const selectedSkillIds = new Set(draft.selfSkills.map((item) => item.skillId));

  const changeCourseStatus = (id: string, status: RoadmapStatus) => update({ courseStatus: { ...draft.courseStatus, [id]: status } });
  const addSkill = () => {
    if (!skillToAdd || selectedSkillIds.has(skillToAdd)) return;
    update({ selfSkills: [...draft.selfSkills, { skillId: skillToAdd, level: "working", evidence: ["coursework"] }] });
    setSkillToAdd("");
  };
  const confirmSuggestedSkill = (skillId: string) => {
    if (selectedSkillIds.has(skillId)) return;
    update({ selfSkills: [...draft.selfSkills, { skillId, level: "working", evidence: ["project"] }] });
    skillSuggestions.reset();
  };
  const setSkillLevel = (skillId: string, level: "aware" | "working" | "strong") => update({ selfSkills: draft.selfSkills.map((item) => item.skillId === skillId ? { ...item, level } : item) });
  const setSkillEvidence = (skillId: string, evidence: typeof evidenceOptions[number]) => update({ selfSkills: draft.selfSkills.map((item) => item.skillId === skillId ? { ...item, evidence: [evidence] } : item) });
  const addInterest = () => {
    if (!interestValue) return;
    const value = interestKind === "skill" ? { skillId: interestValue, weight: interestWeight } : { careerFamily: interestValue, weight: interestWeight };
    update({ interests: [...draft.interests, value] });
    setInterestValue("");
  };

  const next = () => update({ step: Math.min(3, draft.step + 1) });
  const back = () => update({ step: Math.max(0, draft.step - 1) });
  const finish = () => {
    setSubmitError("");
    recommendation.mutate({
      programSlug: draft.programSlug,
      currentSemester: draft.currentSemester,
      courseStatus: draft.courseStatus,
      selectedElectives: draft.selectedElectives,
      selfSkills: draft.selfSkills,
      interests: draft.interests,
    });
  };

  if (draft.step === 0 && programList.isLoading) return <div className="container page-intro"><LoadingBlock /></div>;
  if (draft.step === 0 && programList.isError) return <div className="container page-intro"><ErrorNotice message="We couldn't load UOL programs. Your draft is safe; try again when the catalogue is available." onRetry={() => void programList.refetch()} /></div>;
  if (draft.step >= 1 && programQuery.isLoading) return <div className="container page-intro"><LoadingBlock /></div>;
  if (draft.step >= 1 && programQuery.isError) return <div className="container page-intro"><ErrorNotice message="We couldn't load this roadmap. Your answers are saved on this device." onRetry={() => void programQuery.refetch()} /></div>;

  const program = programQuery.data;
  const completedCount = Object.values(draft.courseStatus).filter((status) => status === "completed").length;
  const activeStepContent = draft.step === 0 ? <div className="intake-layout"><div>
    <SectionMarker number="01" label="Choose your degree" />
    <div className="field"><label htmlFor="degree">UOL degree program</label><select className="select" id="degree" value={draft.programSlug} onChange={(event) => update({ programSlug: event.target.value, currentSemester: 1, courseStatus: {}, selectedElectives: [] })}>{programList.data?.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></div>
    {programList.data?.find((item) => item.slug === draft.programSlug) && <p className="notice small">{programList.data.find((item) => item.slug === draft.programSlug)?.dataConfidence.replace("_", " ")} source data. Unknown roadmap details remain flagged in the results.</p>}
    <p className="small muted">You can change your choice later. Your course and skill entries stay in this browser while you work.</p>
  </div><aside className="intake-aside"><span className="mono-label">FIRST, THE MAP</span><h2>Start with the plan your department gave you.</h2><p>Tracepath compares what you’ve studied with a curated catalogue of career skills.</p></aside></div> : null;

  const progressContent = draft.step === 1 && program ? <div className="step-content">
    <SectionMarker number="02" label="Mark your progress" />
    <div className="field semester-select"><label htmlFor="current-semester">Current semester</label><select className="select" id="current-semester" value={draft.currentSemester} onChange={(event) => update({ currentSemester: Number(event.target.value) })}>{Array.from({ length: program.durationSemesters }, (_, i) => <option key={i + 1} value={i + 1}>Semester {i + 1}</option>)}</select></div>
    <p className="small muted">Choose each course to cycle Planned → In progress → Completed → Skipped. {completedCount} marked complete so far.</p>
    <RoadmapTimeline program={program} statuses={draft.courseStatus as Record<string, RoadmapStatus>} onStatusChange={changeCourseStatus} />
    {program.electivePools.map((pool) => <fieldset className="elective-picker" key={pool.name}><legend>{pool.name} <span className="mono-label">{pool.pickCount === null ? "PICK COUNT UNDER REVIEW" : `${pool.pickCount} PICKS`}</span></legend>{pool.courses.map((title) => { const id = title.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); return <label className="check-row" key={id}><input type="checkbox" checked={draft.selectedElectives.includes(id)} onChange={(event) => update({ selectedElectives: event.target.checked ? [...draft.selectedElectives, id] : draft.selectedElectives.filter((item) => item !== id) })} />{title}</label>; })}</fieldset>)}
  </div> : null;

  const skillsContent = draft.step === 2 ? <div className="step-content"><SectionMarker number="03" label="Add skills you can show" />
    <p>Choose a skill and add the strongest level you can support with an example. This is optional; the course record still counts on its own.</p>
    {skillQuery.isLoading ? <LoadingBlock /> : skillQuery.isError ? <ErrorNotice message="We couldn't load the skill list. Try again when the catalogue is available." onRetry={() => void skillQuery.refetch()} /> : <>
      <div className="skill-add-row"><div className="field"><label htmlFor="skill-search">Find a skill</label><input className="input" id="skill-search" value={skillSearch} onChange={(event) => setSkillSearch(event.target.value)} placeholder="Search by skill or ID" /></div><div className="field"><label htmlFor="skill-choice">Skill</label><select className="select" id="skill-choice" value={skillToAdd} onChange={(event) => setSkillToAdd(event.target.value)}><option value="">Choose a skill</option>{filteredSkills.filter((skill) => !selectedSkillIds.has(skill.id)).map((skill) => <option key={skill.id} value={skill.id}>{skill.name} · {skill.id}</option>)}</select></div><Button type="button" className="secondary add-skill" onClick={addSkill} disabled={!skillToAdd}>Add skill</Button></div>
      {features.data?.semanticSkills && <section className="semantic-match"><div className="field"><label htmlFor="skill-description">Describe a project or skill in your own words</label><textarea className="textarea" id="skill-description" maxLength={240} value={skillDescription} onChange={(event) => setSkillDescription(event.target.value)} placeholder="For example: I built a sensor node with an ESP32." /></div><p className="small muted">Use skill details only; do not include your name, contact details, or other personal information. Suggestions never affect your map until you add one.</p><Button className="secondary" type="button" onClick={() => skillSuggestions.mutate(skillDescription)} disabled={skillDescription.trim().length < 3 || skillSuggestions.isPending}>Suggest catalogue skills</Button>{skillSuggestions.isError && <ErrorNotice message="Skill suggestions are unavailable. You can still choose from the catalogue." />}{skillSuggestions.data && <ul className="suggestion-list" aria-label="Suggested skills">{skillSuggestions.data.suggestions.map((item) => { const name = skillQuery.data?.find((skill) => skill.id === item.skillId)?.name ?? item.skillId; return <li key={item.skillId}><span><strong>{name}</strong><br /><span className="small muted">{item.reason}</span></span><Button type="button" className="secondary" onClick={() => confirmSuggestedSkill(item.skillId)} disabled={selectedSkillIds.has(item.skillId)}>Add this skill</Button></li>; })}</ul>}</section>}
      <div className="selected-skills" aria-live="polite">{draft.selfSkills.map((entry) => { const skill = skillQuery.data?.find((item) => item.id === entry.skillId); return <div className="skill-choice" key={entry.skillId}><div className="skill-choice-title"><strong>{skill?.name ?? entry.skillId}</strong><span>{entry.skillId}</span><label className="field-label" htmlFor={`evidence-${entry.skillId}`}>Best evidence</label><select className="select evidence-select" id={`evidence-${entry.skillId}`} value={entry.evidence[0] ?? "none"} onChange={(event) => setSkillEvidence(entry.skillId, event.target.value as typeof evidenceOptions[number])}>{evidenceOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></div><div><span className="field-label">Level</span><div className="segmented" role="group" aria-label={`${skill?.name ?? entry.skillId} level`}>{(["aware", "working", "strong"] as const).map((level) => <button key={level} type="button" aria-pressed={entry.level === level} onClick={() => setSkillLevel(entry.skillId, level)}>{level}</button>)}</div><button className="button text small" type="button" onClick={() => update({ selfSkills: draft.selfSkills.filter((item) => item.skillId !== entry.skillId) })}>Remove</button></div></div>; })}</div>
    </>}
  </div> : null;

  const interestContent = draft.step === 3 ? <div className="step-content"><SectionMarker number="04" label="Choose what interests you" />
    <p>Interests shape the final ranking slightly. Leave this blank to rank on skill fit alone.</p>
    {careerQuery.isLoading ? <LoadingBlock /> : careerQuery.isError ? <ErrorNotice message="We couldn't load interest choices. You can continue without them." onRetry={() => void careerQuery.refetch()} /> : <>
      <div className="interest-row"><div className="field"><label htmlFor="interest-kind">Interest type</label><select className="select" id="interest-kind" value={interestKind} onChange={(event) => { setInterestKind(event.target.value as "skill" | "family"); setInterestValue(""); }}><option value="skill">Skill</option><option value="family">Career family</option></select></div><div className="field"><label htmlFor="interest-value">Interest</label><select className="select" id="interest-value" value={interestValue} onChange={(event) => setInterestValue(event.target.value)}><option value="">Choose one</option>{interestKind === "skill" ? (skillQuery.data ?? []).map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>) : families.map((family) => <option key={family} value={family}>{family}</option>)}</select></div><div className="field interest-weight"><label htmlFor="interest-weight">Weight</label><select className="select" id="interest-weight" value={interestWeight} onChange={(event) => setInterestWeight(Number(event.target.value) as 1 | 2 | 3)}><option value={1}>1 · low</option><option value={2}>2 · medium</option><option value={3}>3 · high</option></select></div></div>
      <Button type="button" className="secondary" onClick={addInterest} disabled={!interestValue}>Add interest</Button>
      <ul className="selected-skills" aria-live="polite">{draft.interests.map((interest, index) => <li className="selected-skill" key={`${interest.skillId ?? interest.careerFamily}-${index}`}><span>{interest.skillId ?? interest.careerFamily} · weight {interest.weight}</span><button className="button text small" type="button" onClick={() => update({ interests: draft.interests.filter((_, i) => i !== index) })}>Remove</button></li>)}</ul>
    </>}
    {submitError && <ErrorNotice message="We couldn't load your results. Your answers are saved, so try again in a moment." />}
  </div> : null;

  return <div className="container intake-page">
    <header className="page-intro"><p className="mono-label eyebrow">YOUR CAREER MAP</p><h1>Build a picture from what you know.</h1><p>Four short steps. Your progress saves on this device as you go.</p></header>
    <nav className="stepper" aria-label="Intake steps">{steps.map((label, index) => <div key={label} className="stepper-fragment"><div className={`stepper-item ${index < draft.step ? "done" : ""}`} aria-current={draft.step === index ? "step" : undefined}><strong>0{index + 1}</strong><span>{label}</span></div>{index < steps.length - 1 && <span className="stepper-line" aria-hidden="true" />}</div>)}</nav>
    <div className="intake-panel">{activeStepContent ?? progressContent ?? skillsContent ?? interestContent}</div>
    {submitError && draft.step !== 3 && <ErrorNotice message="We couldn't load your results. Your answers are saved, so try again in a moment." />}
    <div className="intake-actions"><Button type="button" className="secondary" onClick={back} disabled={draft.step === 0}>Back</Button>{draft.step < 3 ? <Button type="button" onClick={next}>Continue to {steps[draft.step + 1]} <span aria-hidden="true">→</span></Button> : <Button type="button" onClick={finish} disabled={recommendation.isPending}>{recommendation.isPending ? "Building your map…" : "See my career map"}</Button>}</div>
    <div className="sticky-actions"><Button type="button" className="secondary" onClick={back} disabled={draft.step === 0}>Back</Button>{draft.step < 3 ? <Button type="button" onClick={next}>Continue <span aria-hidden="true">→</span></Button> : <Button type="button" onClick={finish} disabled={recommendation.isPending}>{recommendation.isPending ? "Building…" : "See my map"}</Button>}</div>
    <p className="small muted" role="status" aria-live="polite">Draft saved on this device.</p>
  </div>;
}
