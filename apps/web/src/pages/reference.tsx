import { useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Link } from 'react-router-dom';
import {
  Button,
  Chip,
  Dialog,
  Rule,
  SectionMarker,
  Sheet,
  Skeleton,
  Table,
  Tooltip,
} from '../components/ui.js';

function Formula({ math }: { math: string }) {
  return (
    <div
      className="formula"
      role="math"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(math, { displayMode: true, throwOnError: false }),
      }}
    />
  );
}

export function MethodPage() {
  return (
    <div className="container method-page">
      <header className="page-intro">
        <p className="mono-label eyebrow">METHOD · ENGINE 1.0.0</p>
        <h1>How Tracepath reads the roadmap.</h1>
        <p>
          A deterministic comparison between course evidence, self-reported skills, and a curated
          career catalogue.
        </p>
      </header>
      <article className="method-copy">
        <SectionMarker number="01" label="Course evidence" />
        <p>
          Each course contributes an estimated amount to one or more skills. Completed courses count
          fully; in-progress courses count halfway. Planned or skipped courses add no current
          evidence.
        </p>
        <Formula
          math={String.raw`courseLevel(skill) = min(0.8, sum_i contribution_i \times statusFactor_i \times gradeFactor_i)`}
        />
        <p>
          The 0.8 cap leaves room for practical evidence beyond classroom learning. Self-reported
          experience combines with course evidence using a probabilistic union and caps at 0.95.
        </p>
        <SectionMarker number="02" label="Career coverage" />
        <p>
          A skill’s coverage is the share of the career’s required level already supported by the
          student’s evidence. Career requirements carry different weights: core, important, and
          bonus.
        </p>
        <Formula
          math={String.raw`raw = \frac{\sum_i weight_i \times min(1, skillLevel_i / requiredLevel_i)}{\sum_i weight_i}`}
        />
        <p>
          If any core skill has less than 0.25 coverage, the engine caps the result at 70%. When
          interests are provided, the final score blends 85% skill coverage with 15% interest
          alignment.
        </p>
        <Formula math={String.raw`match = 0.85 \times raw + 0.15 \times interestAlignment`} />
        <SectionMarker number="03" label="Projected at graduation" />
        <p>
          The engine marks remaining, non-skipped roadmap courses complete and re-runs the same
          scoring rules. Selected electives are included. If no elective choices were supplied and
          the seed does not specify a pick count, projection assumes one best-gain course per pool.
        </p>
        <SectionMarker number="04" label="Confidence and limits" />
        <p>
          Confidence reflects how much of the match is supported by completed courses or
          self-reported skills with evidence. The roadmap itself is still partial, so some
          placements and credits remain under review.
        </p>
        <ul>
          <li>
            Course-to-skill contributions are expert estimates, not measured learning outcomes.
          </li>
          <li>The career catalogue is a curated sample, not the full job market.</li>
          <li>Roadmaps can differ by intake year.</li>
          <li>
            A match percentage is a similarity estimate, not a prediction of success or hiring.
          </li>
        </ul>
        <SectionMarker number="05" label="Exploratory degree fit" />
        <p>
          The degree explorer compares selected skills and interest areas with the skills attached
          to each program’s mapped courses. When both interests and current skills are supplied, the
          prototype weights interests at 70% and current skills at 30%; with only one input type,
          that alignment supplies the estimate. These weights are a prototype choice, not a
          validated admissions or academic-fit measure.
        </p>
        <p>
          Optional AI skill suggestions map free text to the existing skill catalogue. They do not
          rank programs or change scores unless the student confirms a suggested skill. Course-skill
          mappings are sparse and unreviewed, so every result is labeled exploratory and includes
          its mapping coverage.
        </p>
        <p>
          <Link to="/degree-fit">Explore degree fit →</Link>
        </p>
        <SectionMarker number="06" label="Data source" />
        <p>
          The BS Embedded Systems seed cites UOL’s official program page and was last checked on 17
          December 2026. The source extract was incomplete; unknown values remain marked for review.
          Career profiles still need current job-posting evidence and faculty review.
        </p>
        <p>
          <Link to="/programs/bs-embedded-systems">Review the seeded roadmap →</Link>
        </p>
      </article>
    </div>
  );
}

export function DesignPage() {
  const [tab, setTab] = useState<'controls' | 'status' | 'loading'>('controls');
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <div className="container">
      <header className="page-intro">
        <p className="mono-label eyebrow">INTERNAL · DESIGN SYSTEM</p>
        <h1>Tracepath interface parts.</h1>
        <p>Restyled controls, data marks, and surfaces used in the student flow.</p>
      </header>
      <section className="section">
        <SectionMarker number="01" label="Colour" />
        <div className="editorial-grid">
          {[
            ['Paper', '--paper'],
            ['Raised paper', '--paper-2'],
            ['Ink', '--ink'],
            ['Board', '--board'],
            ['Copper', '--copper'],
            ['Rule', '--rule'],
          ].map(([label, token]) => (
            <div className="col-4" key={token}>
              <div className="design-swatch" style={{ background: `var(${token})` }} />
              <p className="small mono-label">
                {label} · {token}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="section">
        <SectionMarker number="02" label="Controls" />
        <div className="tabs" role="tablist">
          {(
            [
              ['controls', 'Controls'],
              ['status', 'Status'],
              ['loading', 'Loading'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        {tab === 'controls' && (
          <div className="primitive-row">
            <Button>Primary action</Button>
            <Button className="secondary">Secondary</Button>
            <Chip>Seed status</Chip>
            <Chip tone="ok">Reviewed</Chip>
            <Chip tone="partial">Partial</Chip>
            <Chip tone="gap">Gap</Chip>
            <div className="field">
              <label htmlFor="demo-field">Text field</label>
              <input className="input" id="demo-field" defaultValue="Embedded systems" />
            </div>
            <div className="field">
              <label htmlFor="demo-select">Select</label>
              <select className="select" id="demo-select">
                <option>Semester one</option>
                <option>Semester two</option>
              </select>
            </div>
            <label className="check-row">
              <input type="checkbox" defaultChecked />
              Example checkbox
            </label>
            <Dialog
              label="Tracepath dialog example"
              trigger={<Button className="secondary">Open dialog</Button>}
            >
              <h2>Dialog surface</h2>
              <p>Overlays use a quiet border and a restrained radius.</p>
            </Dialog>
            <Button className="secondary" onClick={() => setSheetOpen(true)}>
              Open side sheet
            </Button>
            <Tooltip />
            <Rule />
            {sheetOpen && (
              <Sheet title="Design reference sheet" onClose={() => setSheetOpen(false)}>
                <h2>Sheet surface</h2>
                <p>A detail panel with an explicit close action.</p>
              </Sheet>
            )}
          </div>
        )}
        {tab === 'status' && (
          <div className="primitive-row">
            <span className="mono-label">01 / Profile</span>
            <span className="mono-label">02 / Progress</span>
            <span className="mono-label">03 / Skills</span>
            <span className="mono-label">04 / Interests</span>
            <div className="trace-bar">
              <span style={{ width: '61%' }} />
            </div>
          </div>
        )}
        {tab === 'loading' && (
          <div className="primitive-row loading-demo">
            <Skeleton width="35%" />
            <Skeleton width="72%" />
            <Skeleton block />
          </div>
        )}
      </section>
      <section className="section">
        <SectionMarker number="03" label="Data table" />
        <Table label="Example course data">
          <thead>
            <tr>
              <th scope="col">Course</th>
              <th scope="col">Semester</th>
              <th scope="col">Credit hours</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Digital Logic Design</td>
              <td>02</td>
              <td>4</td>
              <td>Completed</td>
            </tr>
            <tr>
              <td>Embedded Software System Lab</td>
              <td>04</td>
              <td>Under review</td>
              <td>Planned</td>
            </tr>
          </tbody>
        </Table>
      </section>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="container page-intro">
      <p className="mono-label eyebrow">404 · NO ROUTE FOUND</p>
      <h1>This path isn’t on the map.</h1>
      <p>Try the program explorer or return to the start.</p>
      <div className="button-row">
        <Link className="button" to="/">
          Return home
        </Link>
        <Link className="button secondary" to="/programs">
          Browse programs
        </Link>
      </div>
    </div>
  );
}
