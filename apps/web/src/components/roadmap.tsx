import { useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import type { Program } from "../lib/api.js";
import { Chip } from "./ui.js";

export type RoadmapStatus = "completed" | "in_progress" | "planned" | "skipped";
export const courseId = (title: string) => title.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const cycle: RoadmapStatus[] = ["planned", "in_progress", "completed", "skipped"];
const statusLabel: Record<RoadmapStatus, string> = { completed: "Completed", in_progress: "In progress", planned: "Planned", skipped: "Skipped" };

export function RoadmapTimeline({ program, statuses, onStatusChange, interactive = true }: {
  program: Program;
  statuses: Record<string, RoadmapStatus>;
  onStatusChange?: (id: string, status: RoadmapStatus) => void;
  interactive?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const semesters = useMemo(() => Array.from({ length: program.durationSemesters }, (_, index) => ({ semester: index + 1, courses: program.courses.filter((course) => course.semester === index + 1) })), [program]);
  const unplaced = program.courses.filter((course) => course.semester === null);
  const all = [...program.courses];
  const move = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    if (!interactive || !["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const next = (index + delta + all.length) % all.length;
    refs.current[next]?.focus();
  };
  const renderCourse = (course: Program["courses"][number], index: number) => {
    const id = courseId(course.title);
    const status = statuses[id] ?? "planned";
    const onClick = () => {
      if (!interactive || !onStatusChange) return;
      const next = cycle[(cycle.indexOf(status) + 1) % cycle.length] ?? "planned";
      onStatusChange(id, next);
    };
    return <button
      key={`${id}-${index}`}
      ref={(node) => { refs.current[index] = node; }}
      className={`course-chip ${status}`}
      type="button"
      aria-label={`${course.title}. ${statusLabel[status]}.${course.creditHours === null ? " Credit hours not verified." : ` ${course.creditHours} credit hours.`} ${interactive ? "Press Space to cycle status." : ""}`}
      aria-pressed={status === "completed"}
      onClick={onClick}
      onKeyDown={(event) => move(index, event)}
      disabled={!interactive}
    >
      <span className="course-name">{course.title}</span>
      <span className="course-meta">{course.creditHours === null ? "CR · REVIEW" : `${course.creditHours} CR`} · {statusLabel[status]}</span>
    </button>;
  };
  return <>
    <div className="timeline-key" aria-label="Course status key">
      <span><i className="key-mark completed" aria-hidden="true" />Completed</span>
      <span><i className="key-mark in_progress" aria-hidden="true" />In progress</span>
      <span><i className="key-mark" aria-hidden="true" />Planned</span>
      <span><i className="key-mark skipped" aria-hidden="true" />Skipped</span>
    </div>
    {interactive && <p className="small muted">Select a course to cycle its status. Arrow keys move between courses; Space selects.</p>}
    <div className="roadmap-scroller" role="region" aria-label="Semester course roadmap" tabIndex={0}>
      <div className="roadmap">
        {semesters.map(({ semester, courses }) => <section className="semester" key={semester} aria-label={`Semester ${semester}`}>
          <div className="semester-title"><span>SEM {String(semester).padStart(2, "0")}</span><span>{courses.length} courses</span></div>
          {courses.length ? courses.map((course) => renderCourse(course, program.courses.indexOf(course))) : <p className="small muted">No listed courses.</p>}
        </section>)}
      </div>
    </div>
    {unplaced.length > 0 && <section className="unplaced-section"><h3>Placement not verified</h3><p className="small muted">These courses appear in the programme description, but the semester placement was not available in the source extract.</p><div className="course-unplaced">{unplaced.map((course) => renderCourse(course, program.courses.indexOf(course)))}</div></section>}
    <p className="small muted"><Chip tone="partial">{program.dataConfidence.replace("_", " ")}</Chip> Roadmap details are shown with their source confidence; unknown credits remain marked for review.</p>
  </>;
}
