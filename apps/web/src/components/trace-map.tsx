import { useState } from 'react';

export interface TraceCareer {
  slug: string;
  title: string;
}

export function TraceMap({
  careers = [],
  completedCourses = 0,
}: {
  careers?: TraceCareer[];
  completedCourses?: number;
}) {
  const [listMode, setListMode] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const nodes = careers.slice(0, 3);
  return (
    <div
      className="trace-panel"
      aria-label={`Courses to skills to careers. ${completedCourses} completed courses in this profile.`}
    >
      <div className="trace-toolbar">
        <span className="mono-label">Courses → skills → careers</span>
        <button
          className="button text small"
          type="button"
          aria-pressed={listMode}
          onClick={() => setListMode((value) => !value)}
        >
          {listMode ? 'View trace' : 'View as list'}
        </button>
      </div>
      {!listMode && (
        <svg
          className="trace"
          viewBox="0 0 800 250"
          role="group"
          aria-labelledby="trace-title trace-description"
        >
          <title id="trace-title">Degree-to-career map</title>
          <desc id="trace-description">
            An illustrative circuit trace links course evidence through skills to the listed career
            paths. A text list follows.
          </desc>
          <text className="trace-label" x="22" y="28">
            COURSES
          </text>
          <text className="trace-label" x="290" y="28">
            SKILLS
          </text>
          <text className="trace-label" x="545" y="28">
            CAREERS
          </text>
          <path
            className={`trace-line trace-draw ${!focus || focus === nodes[0]?.slug ? 'active' : 'dimmed'}`}
            d="M42 52 H125 L165 92 H258 L296 130 H388 L427 90 H510 L552 48 H655"
          />
          <path
            className={`trace-line trace-draw trace-delay-1 ${!focus || focus === nodes[1]?.slug ? 'active' : 'dimmed'}`}
            d="M42 122 H105 L145 162 H245 L285 122 H386 L426 162 H520 L560 122 H655"
          />
          <path
            className={`trace-line trace-draw trace-delay-2 ${!focus || focus === nodes[2]?.slug ? 'active' : 'dimmed'}`}
            d="M42 192 H120 L160 152 H250 L290 192 H390 L430 192 H520 L560 192 H655"
          />
          {[52, 122, 192].map((y, index) => (
            <rect
              key={y}
              className={`trace-node ${index < completedCourses ? 'filled' : ''}`}
              x="36"
              y={y - 6}
              width="12"
              height="12"
            />
          ))}
          {[92, 130, 192].map((y, index) => (
            <rect
              key={y}
              className={`trace-node ${index < completedCourses ? 'filled' : ''}`}
              x="290"
              y={y - 6}
              width="12"
              height="12"
            />
          ))}
          {nodes.slice(0, 3).map((career, index) => {
            const y = [48, 122, 192][index] ?? 48;
            return (
              <g
                key={career.slug}
                role="button"
                tabIndex={0}
                aria-label={`Highlight ${career.title} route`}
                opacity={focus && focus !== career.slug ? 0.3 : 1}
                onFocus={() => setFocus(career.slug)}
                onBlur={() => setFocus(null)}
                onMouseEnter={() => setFocus(career.slug)}
                onMouseLeave={() => setFocus(null)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setFocus(career.slug);
                  }
                }}
              >
                <rect
                  className={`trace-node ${focus === career.slug ? 'filled' : ''}`}
                  x="649"
                  y={y - 6}
                  width="12"
                  height="12"
                />
                <text className="trace-label" x="670" y={y + 4}>
                  {career.title.length > 20 ? `${career.title.slice(0, 18)}…` : career.title}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {listMode ? (
        <div className="trace-list" aria-label="Career paths in this map">
          <p>Course evidence maps to skills, then to career requirements.</p>
          {nodes.map((career) => (
            <button
              className="button text"
              type="button"
              key={career.slug}
              onMouseEnter={() => setFocus(career.slug)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(career.slug)}
              onBlur={() => setFocus(null)}
            >
              {career.title}
            </button>
          ))}
        </div>
      ) : (
        <ul className="sr-only" aria-label="Career paths in this map">
          <li>Course evidence maps to skills, then to career requirements.</li>
          {nodes.map((career) => (
            <li key={career.slug}>{career.title}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
