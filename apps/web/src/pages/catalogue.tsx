import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ApiError,
  deleteAccount,
  getCareer,
  getCourseIdeas,
  getCurrentUser,
  getProgram,
  getPrograms,
  login,
  logout,
  register,
} from '../lib/api.js';
import { Button, ErrorNotice, LoadingBlock, SectionMarker } from '../components/ui.js';
import { TraceMap } from '../components/trace-map.js';
import { RoadmapTimeline } from '../components/roadmap.js';

export function LandingPage() {
  const careersQuery = useQuery({
    queryKey: ['careers'],
    queryFn: async () => (await import('../lib/api.js')).getCareers(),
  });
  const programsQuery = useQuery({ queryKey: ['programs'], queryFn: getPrograms });
  const programs = programsQuery.data ?? [];
  const departmentCount = new Set(
    programs.map((program) => program.department?.slug).filter(Boolean),
  ).size;
  const courseCount = programs.reduce((total, program) => total + program.courses.length, 0);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    <>
      <section className="hero container">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow mono-label">CAREER MAPS · UNIVERSITY OF LAHORE</p>
            <h1>See what your degree adds up to.</h1>
            <p>
              Pick your UOL degree, mark what you’ve finished, and Tracepath shows which careers
              fit, how well, and what to study next.
            </p>
            <div className="button-row">
              <Link className="button" to="/start">
                Map my degree <span aria-hidden="true">→</span>
              </Link>
              <Link className="button secondary" to="/degree-fit">
                Explore degree fit
              </Link>
              <Link className="button secondary" to="/programs">
                Explore programs
              </Link>
            </div>
            {programs.length > 0 && (
              <div className="hero-meta mono-label">
                <span>
                  <strong>{pad(programs.length)}</strong> UOL degrees
                </span>
                <span>
                  <strong>{pad(departmentCount)}</strong> departments
                </span>
                <span>
                  <strong>{courseCount}</strong> roadmap courses
                </span>
              </div>
            )}
          </div>
          <div className="hero-visual">
            <TraceMap
              careers={(careersQuery.data ?? [])
                .slice(0, 3)
                .map(({ slug, title }) => ({ slug, title }))}
            />
            <div className="hero-visual-caption small">
              <span>Every degree. Many routes.</span>
              <span className="mono-label">
                01 / {String(Math.min(3, careersQuery.data?.length ?? 0)).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="container section">
        <SectionMarker number="01" label="How the map works" />
        <div className="editorial-grid">
          <div className="col-5">
            <h2>Start with the courses on your transcript.</h2>
            <p className="muted">
              Tracepath turns roadmap courses into a skill profile, then compares that evidence with
              a curated set of career requirements.
            </p>
          </div>
          <div className="col-7">
            <ol className="feature-list">
              <li>
                <span className="num">01</span>
                <span>
                  <strong>Mark your progress.</strong>
                  <br />
                  <span className="muted">
                    Completed and in-progress courses count differently. Unknown roadmap details
                    stay visible.
                  </span>
                </span>
              </li>
              <li>
                <span className="num">02</span>
                <span>
                  <strong>Add skills you can show.</strong>
                  <br />
                  <span className="muted">
                    Projects, internships, coursework, and certifications add context to your course
                    record.
                  </span>
                </span>
              </li>
              <li>
                <span className="num">03</span>
                <span>
                  <strong>See the next useful step.</strong>
                  <br />
                  <span className="muted">
                    Each match shows strengths, gaps, and actions that could move the estimate.
                  </span>
                </span>
              </li>
            </ol>
          </div>
        </div>
      </section>
      <section className="container section">
        <div className="editorial-grid">
          <div className="col-7">
            <SectionMarker number="02" label="A careful estimate" />
            <h2>A fit estimate, not a promise.</h2>
            <p className="muted">
              Percentages describe how your current evidence overlaps with a career’s listed skills.
              They are not predictions of success or a hiring outcome.
            </p>
            <Link className="button text" to="/method">
              Read the scoring method →
            </Link>
          </div>
          <div className="col-5 bordered">
            <p className="mono-label">ROADMAP SOURCE</p>
            <p>
              {programs.length > 0
                ? `All ${programs.length} degree roadmaps`
                : 'Every degree roadmap'}{' '}
              come from UOL’s official program pages. Credits and placements that could not be
              confirmed are marked for review.
            </p>
            {programs.length > 0 && (
              <ul className="small">
                {programs.map((program) => (
                  <li key={program.slug}>
                    <Link to={`/programs/${program.slug}`}>{program.name}</Link>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/programs">Browse all degree roadmaps →</Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function ProgramsPage() {
  const query = useQuery({ queryKey: ['programs'], queryFn: getPrograms });
  return (
    <div className="container">
      <header className="page-intro">
        <p className="mono-label eyebrow">PROGRAM EXPLORER</p>
        <h1>Degrees, laid out as roadmaps.</h1>
        <p>
          Browse the programs in the current seed. Roadmap confidence is shown alongside each
          degree.
        </p>
      </header>
      {query.isLoading ? (
        <LoadingBlock />
      ) : query.isError ? (
        <ErrorNotice
          message="We couldn't load the program list. Try again in a moment."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <div className="program-list">
          {query.data?.map((program) => (
            <Link className="program-row" key={program.slug} to={`/programs/${program.slug}`}>
              <div>
                <h2>{program.name}</h2>
                <p>
                  {program.department.name} · {program.level} · {program.durationSemesters}{' '}
                  semesters
                </p>
              </div>
              <span className="mono-label">{program.totalCreditHours ?? '—'} CR →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProgramDetailPage() {
  const { slug = '' } = useParams();
  const query = useQuery({
    queryKey: ['program', slug],
    queryFn: () => getProgram(slug),
    enabled: Boolean(slug),
  });
  const ideasQuery = useQuery({
    queryKey: ['program-course-ideas', slug],
    queryFn: () => getCourseIdeas(slug),
    enabled: Boolean(slug),
  });
  if (query.isLoading)
    return (
      <div className="container">
        <header className="page-intro">
          <LoadingBlock />
        </header>
      </div>
    );
  if (query.isError || !query.data)
    return (
      <div className="container page-intro">
        <ErrorNotice
          message="We couldn't load this roadmap. Try again in a moment."
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  const program = query.data;
  return (
    <div className="container">
      <header className="page-intro">
        <p className="mono-label eyebrow">
          {program.shortName} · {program.department.name}
        </p>
        <h1>{program.name}</h1>
        <p>
          {program.durationSemesters} semesters ·{' '}
          {program.totalCreditHours ?? 'Credit hours under review'} credit hours ·{' '}
          <span className="mono">{program.dataConfidence.replace('_', ' ')}</span>
        </p>
        {program.description && <p>{program.description}</p>}
      </header>
      {program.admissionNote && <div className="notice small">{program.admissionNote}</div>}
      <section className="section">
        <SectionMarker number="01" label="Roadmap" />
        <RoadmapTimeline program={program} statuses={{}} interactive={false} />
      </section>
      <section className="section" aria-labelledby="course-ideas-heading">
        <h2 id="course-ideas-heading">Possible course ideas to discuss with UOL (not official)</h2>
        {ideasQuery.isLoading ? (
          <LoadingBlock />
        ) : ideasQuery.isError || !ideasQuery.data ? (
          <ErrorNotice
            message="We couldn't load the suggested topics. Try again in a moment."
            onRetry={() => void ideasQuery.refetch()}
          />
        ) : (
          <>
            <p className="notice small">{ideasQuery.data.notice}</p>
            <ol className="feature-list">
              {ideasQuery.data.ideas.map((idea) => (
                <li key={idea.title}>
                  <span className="num course-idea-label" aria-hidden="true">
                    IDEA
                  </span>
                  <span>
                    <strong>{idea.title}</strong>
                    <br />
                    <span className="muted">{idea.rationale}</span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
      <p className="small muted">
        Source:{' '}
        <a href={program.sourceUrl} target="_blank" rel="noreferrer">
          official program page
        </a>
        . Verified {program.verifiedAt}. Course entries retain their individual review flags.
      </p>
    </div>
  );
}

export function CareerPage() {
  const { slug = '' } = useParams();
  const query = useQuery({
    queryKey: ['career', slug],
    queryFn: () => getCareer(slug),
    enabled: Boolean(slug),
  });
  if (query.isLoading)
    return (
      <div className="container page-intro">
        <LoadingBlock />
      </div>
    );
  if (query.isError || !query.data)
    return (
      <div className="container page-intro">
        <ErrorNotice
          message="We couldn't load this career profile. Try again in a moment."
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  const career = query.data;
  return (
    <div className="container">
      <header className="page-intro">
        <p className="mono-label eyebrow">CAREER PROFILE · {career.family}</p>
        <h1>{career.title}</h1>
        <p>{career.summary}</p>
      </header>
      <div className="editorial-grid section">
        <section className="col-7">
          <SectionMarker number="01" label="Path in" />
          <ol>
            {career.pathSteps.map((step) => (
              <li key={step} className="path-step">
                {step}
              </li>
            ))}
          </ol>
          <SectionMarker number="02" label="Starter projects" />
          <ul>
            {career.projectIdeas.map((idea) => (
              <li key={idea.title}>
                <strong>{idea.title}</strong>
                <span className="muted">
                  {' '}
                  · {idea.skills.map((skill) => skill.skillId.replaceAll('_', ' ')).join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <aside className="col-5 bordered">
          <SectionMarker number="03" label="Skill requirements" />
          <ul>
            {career.requirements.map((item) => (
              <li key={item.skillId}>
                <span className="mono">{item.skillId}</span> · {item.tier} · requires{' '}
                {item.requiredLevel.toFixed(1)}
              </li>
            ))}
          </ul>
          <SectionMarker number="04" label="Evidence" />
          <p>
            {career.evidenceNotesTodo
              ? 'Current job-posting evidence has not yet been collected for this profile.'
              : `${career.evidenceNotes.length} evidence notes recorded.`}
          </p>
          <p className="small muted">
            This career profile is a curated starting point and is pending expert review.
          </p>
        </aside>
      </div>
    </div>
  );
}

export function ComparePage() {
  const [params, setParams] = useSearchParams();
  const query = useQuery({
    queryKey: ['careers'],
    queryFn: async () => (await import('../lib/api.js')).getCareers(),
  });
  const selected = (params.get('careers') ?? '').split(',').filter(Boolean).slice(0, 3);
  const toggle = (slug: string) => {
    const next = selected.includes(slug)
      ? selected.filter((item) => item !== slug)
      : selected.length < 3
        ? [...selected, slug]
        : selected;
    setParams(next.length ? { careers: next.join(',') } : {});
  };
  return (
    <div className="container">
      <header className="page-intro">
        <p className="mono-label eyebrow">COMPARE</p>
        <h1>Put career requirements side by side.</h1>
        <p>Select up to three paths. The table aligns skills, tiers, and required levels.</p>
      </header>
      {query.isLoading ? (
        <LoadingBlock />
      ) : query.isError ? (
        <ErrorNotice
          message="We couldn't load careers to compare."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <fieldset className="career-picker">
            <legend className="mono-label">Choose up to three careers</legend>
            {query.data?.map((career) => (
              <label key={career.slug} className="check-row">
                <input
                  type="checkbox"
                  checked={selected.includes(career.slug)}
                  disabled={!selected.includes(career.slug) && selected.length >= 3}
                  onChange={() => toggle(career.slug)}
                />
                {career.title}
              </label>
            ))}
          </fieldset>
          {selected.length > 0 && (
            <div className="compare-table">
              <table className="ledger">
                <caption className="sr-only">Career skill requirement comparison</caption>
                <thead>
                  <tr>
                    <th scope="col">Skill</th>
                    {selected.map((slug) => (
                      <th scope="col" key={slug}>
                        {query.data?.find((career) => career.slug === slug)?.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...new Set(
                      selected.flatMap(
                        (slug) =>
                          query.data
                            ?.find((career) => career.slug === slug)
                            ?.requirements.map((item) => item.skillId) ?? [],
                      ),
                    ),
                  ].map((skillId) => (
                    <tr key={skillId}>
                      <th scope="row">
                        <span className="mono">{skillId}</span>
                      </th>
                      {selected.map((slug) => {
                        const req = query.data
                          ?.find((career) => career.slug === slug)
                          ?.requirements.find((item) => item.skillId === skillId);
                        return (
                          <td key={slug}>
                            {req ? (
                              <>
                                <span>
                                  {req.tier} · {req.requiredLevel.toFixed(1)}
                                </span>
                                <div
                                  className="scale"
                                  aria-label={`Required level ${req.requiredLevel}`}
                                >
                                  <i
                                    className="scale-required"
                                    style={{ left: `${req.requiredLevel * 100}%` }}
                                  />
                                </div>
                              </>
                            ) : (
                              <span className="muted">Not listed</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function MyProfilePage() {
  const [draft] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tracepath.intake.v1') ?? 'null') as {
        programSlug?: string;
        currentSemester?: number;
        courseStatus?: Record<string, string>;
      } | null;
    } catch {
      return null;
    }
  });
  const query = useQuery({
    queryKey: ['program', draft?.programSlug ?? 'bs-embedded-systems'],
    queryFn: () => getProgram(draft?.programSlug ?? 'bs-embedded-systems'),
  });
  const queryClient = useQueryClient();
  const accountQuery = useQuery({ queryKey: ['account'], queryFn: getCurrentUser, retry: false });
  const [accountUser, setAccountUser] = useState<{
    id: string;
    email: string;
    name: string;
    role: 'student' | 'admin';
  } | null>(null);
  const [accountMode, setAccountMode] = useState<'login' | 'register'>('login');
  const [accountName, setAccountName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [accountDeleted, setAccountDeleted] = useState(false);
  useEffect(() => {
    if (accountQuery.data) setAccountUser(accountQuery.data.user);
  }, [accountQuery.data]);
  const accountMutation = useMutation({
    mutationFn: () =>
      accountMode === 'register'
        ? register(accountName, accountEmail, accountPassword)
        : login(accountEmail, accountPassword),
    onSuccess: ({ user }) => {
      setAccountUser(user);
      setAccountDeleted(false);
      void queryClient.setQueryData(['account'], { user });
    },
  });
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      setAccountUser(null);
      void queryClient.removeQueries({ queryKey: ['account'] });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: () => deleteAccount(deletePassword),
    onSuccess: () => {
      setAccountUser(null);
      setDeletePassword('');
      setAccountDeleted(true);
      void queryClient.removeQueries({ queryKey: ['account'] });
    },
  });
  const accountQueryError =
    accountQuery.error instanceof ApiError && accountQuery.error.status !== 401
      ? accountQuery.error.message
      : accountQuery.error && !(accountQuery.error instanceof ApiError)
        ? 'We could not check your account. Try again.'
        : null;
  const submitAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    accountMutation.mutate();
  };
  const submitDeletion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    deleteMutation.mutate();
  };
  const completed = Object.values(draft?.courseStatus ?? {}).filter(
    (status) => status === 'completed',
  ).length;
  return (
    <div className="container">
      <header className="page-intro">
        <p className="mono-label eyebrow">YOUR DEVICE</p>
        <h1>Your saved progress.</h1>
        <p>
          Your intake draft is stored in this browser. Create an account later if you want a profile
          that follows you across devices.
        </p>
      </header>
      {draft ? (
        <section className="section">
          <SectionMarker number="01" label="Intake draft" />
          <p>
            <strong>{query.data?.name ?? draft.programSlug}</strong>
          </p>
          <p>
            Semester {draft.currentSemester ?? 1} · {completed} courses marked complete.
          </p>
          <Link className="button" to="/start">
            Continue the intake
          </Link>
          <button
            className="button text"
            type="button"
            onClick={() => {
              localStorage.removeItem('tracepath.intake.v1');
              window.location.reload();
            }}
          >
            Clear this device’s draft
          </button>
        </section>
      ) : (
        <section className="section">
          <div className="empty-state">
            <h2>No saved intake yet.</h2>
            <p>Start with a degree and keep your progress on this device.</p>
            <Link className="button" to="/start">
              Start intake
            </Link>
          </div>
        </section>
      )}
      <p className="small muted">
        Tracepath currently stores this draft in local browser storage. Anonymous recommendation
        snapshots expire after 30 days.
      </p>
      <section className="section account-section" aria-labelledby="account-heading">
        <SectionMarker number="02" label="Account and privacy" />
        <h2 id="account-heading">Manage account data.</h2>
        <p>
          Recommendations created while signed in are private to your account. You can permanently
          delete your account and its saved profile, recommendations, and linked feedback.
        </p>
        {accountQuery.isLoading && !accountUser ? (
          <LoadingBlock label="Checking account status" />
        ) : accountUser ? (
          <>
            <p>
              Signed in as <strong>{accountUser.email}</strong>.
            </p>
            {logoutMutation.isError && (
              <ErrorNotice
                message={
                  logoutMutation.error instanceof Error
                    ? logoutMutation.error.message
                    : 'We could not end this session.'
                }
              />
            )}
            {deleteMutation.isError && (
              <ErrorNotice
                message={
                  deleteMutation.error instanceof Error
                    ? deleteMutation.error.message
                    : 'We could not delete this account.'
                }
              />
            )}
            <div className="button-row">
              <Button
                className="secondary"
                type="button"
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
              >
                Sign out
              </Button>
            </div>
            <form className="account-form" onSubmit={submitDeletion}>
              <h3>Delete account</h3>
              <p>
                This cannot be undone. Enter your password to remove your account data. Anonymous
                results created before signing in remain available by their link until they expire.
              </p>
              <div className="field">
                <label htmlFor="delete-account-password">Current password</label>
                <input
                  autoComplete="current-password"
                  className="input"
                  id="delete-account-password"
                  onChange={(event) => setDeletePassword(event.target.value)}
                  required
                  type="password"
                  value={deletePassword}
                />
              </div>
              <Button className="danger" disabled={deleteMutation.isPending} type="submit">
                {deleteMutation.isPending ? 'Deleting account…' : 'Permanently delete account'}
              </Button>
            </form>
          </>
        ) : (
          <>
            {accountQueryError && <ErrorNotice message={accountQueryError} />}
            {accountMutation.isError && (
              <ErrorNotice
                message={
                  accountMutation.error instanceof Error
                    ? accountMutation.error.message
                    : 'We could not complete account access.'
                }
              />
            )}
            {accountDeleted && (
              <p className="notice" role="status">
                Your account and linked data have been deleted.
              </p>
            )}
            <form className="account-form" onSubmit={submitAccount}>
              <h3>{accountMode === 'register' ? 'Create an account' : 'Sign in'}</h3>
              {accountMode === 'register' && (
                <div className="field">
                  <label htmlFor="account-name">Name</label>
                  <input
                    autoComplete="name"
                    className="input"
                    id="account-name"
                    maxLength={80}
                    onChange={(event) => setAccountName(event.target.value)}
                    required
                    value={accountName}
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="account-email">Email</label>
                <input
                  autoComplete="email"
                  className="input"
                  id="account-email"
                  onChange={(event) => setAccountEmail(event.target.value)}
                  required
                  type="email"
                  value={accountEmail}
                />
              </div>
              <div className="field">
                <label htmlFor="account-password">Password</label>
                <input
                  autoComplete={accountMode === 'register' ? 'new-password' : 'current-password'}
                  className="input"
                  id="account-password"
                  minLength={accountMode === 'register' ? 10 : 1}
                  onChange={(event) => setAccountPassword(event.target.value)}
                  required
                  type="password"
                  value={accountPassword}
                />
              </div>
              <div className="button-row">
                <Button disabled={accountMutation.isPending} type="submit">
                  {accountMutation.isPending
                    ? 'Please wait…'
                    : accountMode === 'register'
                      ? 'Create account'
                      : 'Sign in'}
                </Button>
                <Button
                  className="secondary"
                  onClick={() => {
                    setAccountMode(accountMode === 'register' ? 'login' : 'register');
                    accountMutation.reset();
                  }}
                  type="button"
                >
                  {accountMode === 'register' ? 'I already have an account' : 'Create an account'}
                </Button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
