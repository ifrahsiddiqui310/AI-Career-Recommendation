import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  getCareers,
  getFeatures,
  getSkills,
  recommendDegrees,
  suggestSkills,
  type DegreeFitInput,
} from '../lib/api.js';
import { Button, ErrorNotice, LoadingBlock, SectionMarker } from '../components/ui.js';

type SkillEntry = DegreeFitInput['selfSkills'][number];
type InterestEntry = NonNullable<DegreeFitInput['interests']>[number];

const evidenceOptions = ['project', 'internship', 'certification', 'coursework', 'none'] as const;
const levels = ['aware', 'working', 'strong'] as const;

export function DegreeFitPage() {
  const [skillSearch, setSkillSearch] = useState('');
  const [skillToAdd, setSkillToAdd] = useState('');
  const [selfSkills, setSelfSkills] = useState<SkillEntry[]>([]);
  const [interestKind, setInterestKind] = useState<'skill' | 'family'>('skill');
  const [interestValue, setInterestValue] = useState('');
  const [interestWeight, setInterestWeight] = useState<1 | 2 | 3>(2);
  const [interests, setInterests] = useState<InterestEntry[]>([]);
  const [description, setDescription] = useState('');

  const skills = useQuery({ queryKey: ['skills'], queryFn: getSkills });
  const careers = useQuery({ queryKey: ['careers'], queryFn: getCareers });
  const features = useQuery({ queryKey: ['features'], queryFn: getFeatures });
  const degreeFit = useMutation({ mutationFn: recommendDegrees });
  const skillSuggestions = useMutation({ mutationFn: suggestSkills });
  const selectedSkillIds = new Set(selfSkills.map((entry) => entry.skillId));
  const families = useMemo(
    () => [...new Set((careers.data ?? []).map((career) => career.family))].sort(),
    [careers.data],
  );
  const filteredSkills = useMemo(
    () =>
      (skills.data ?? []).filter((skill) =>
        `${skill.name} ${skill.id}`.toLowerCase().includes(skillSearch.toLowerCase()),
      ),
    [skills.data, skillSearch],
  );

  const addSkill = (skillId: string, evidence: SkillEntry['evidence'] = ['project']) => {
    if (!skillId || selectedSkillIds.has(skillId)) return;
    setSelfSkills((current) => [...current, { skillId, level: 'working', evidence }]);
    setSkillToAdd('');
    skillSuggestions.reset();
  };
  const updateSkill = (skillId: string, patch: Partial<SkillEntry>) => {
    setSelfSkills((current) =>
      current.map((entry) => (entry.skillId === skillId ? { ...entry, ...patch } : entry)),
    );
  };
  const addInterest = () => {
    if (!interestValue) return;
    const entry: InterestEntry =
      interestKind === 'skill'
        ? { skillId: interestValue, weight: interestWeight }
        : { careerFamily: interestValue, weight: interestWeight };
    if (
      interests.some(
        (interest) =>
          interest.skillId === entry.skillId && interest.careerFamily === entry.careerFamily,
      )
    )
      return;
    setInterests((current) => [...current, entry]);
    setInterestValue('');
  };
  const findMatches = () => {
    degreeFit.mutate({
      selfSkills,
      ...(interests.length ? { interests } : {}),
    });
  };

  return (
    <div className="container degree-fit-page">
      <header className="page-intro">
        <p className="mono-label eyebrow">DEGREE EXPLORER</p>
        <h1>Find a degree that fits your interests.</h1>
        <p>
          Choose skills you have and areas you want to explore. Tracepath compares them with skills
          covered by the seeded program roadmaps.
        </p>
      </header>

      <p className="notice degree-fit-notice">
        These are exploratory matches, not a perfect-degree verdict. Course-to-skill mappings are
        incomplete and still need review by UOL. The recommendation engine ranks the results;
        optional AI skill suggestions only help map your description to catalogue skills.
      </p>

      <section className="section" aria-labelledby="degree-fit-input-heading">
        <SectionMarker number="01" label="Your skills and interests" />
        <h2 id="degree-fit-input-heading" className="sr-only">
          Your skills and interests
        </h2>
        {skills.isLoading || careers.isLoading ? (
          <LoadingBlock />
        ) : skills.isError ? (
          <ErrorNotice
            message="We couldn't load the skill catalogue. Try again in a moment."
            onRetry={() => void skills.refetch()}
          />
        ) : careers.isError ? (
          <ErrorNotice
            message="We couldn't load the interest choices. Try again in a moment."
            onRetry={() => void careers.refetch()}
          />
        ) : (
          <>
            <h3>Skills you can show</h3>
            <p className="small muted">
              Add skills you already have and choose the level and strongest evidence for each.
            </p>
            <div className="skill-add-row">
              <div className="field">
                <label htmlFor="degree-skill-search">Find a skill</label>
                <input
                  className="input"
                  id="degree-skill-search"
                  value={skillSearch}
                  onChange={(event) => setSkillSearch(event.target.value)}
                  placeholder="Search by skill or ID"
                />
              </div>
              <div className="field">
                <label htmlFor="degree-skill-choice">Skill</label>
                <select
                  className="select"
                  id="degree-skill-choice"
                  value={skillToAdd}
                  onChange={(event) => setSkillToAdd(event.target.value)}
                >
                  <option value="">Choose a skill</option>
                  {filteredSkills
                    .filter((skill) => !selectedSkillIds.has(skill.id))
                    .map((skill) => (
                      <option key={skill.id} value={skill.id}>
                        {skill.name}
                      </option>
                    ))}
                </select>
              </div>
              <Button
                type="button"
                className="secondary add-skill"
                onClick={() => addSkill(skillToAdd)}
                disabled={!skillToAdd}
              >
                Add skill
              </Button>
            </div>

            {features.isLoading ? (
              <p className="small muted" role="status">
                Checking whether AI skill suggestions are available…
              </p>
            ) : features.isError ? (
              <ErrorNotice
                message="We couldn't check AI availability. You can still add skills manually."
                onRetry={() => void features.refetch()}
              />
            ) : features.data?.semanticSkills ? (
              <div className="degree-ai-suggest">
                <div className="field">
                  <label htmlFor="degree-skill-description">
                    Describe a project or skill in your own words
                  </label>
                  <textarea
                    className="textarea"
                    id="degree-skill-description"
                    maxLength={240}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="For example: I built a sensor node with an ESP32."
                  />
                </div>
                <p className="small muted">
                  Don’t include your name or contact details. AI suggestions are not added until you
                  confirm them.
                </p>
                <Button
                  type="button"
                  className="secondary"
                  onClick={() => skillSuggestions.mutate(description)}
                  disabled={description.trim().length < 3 || skillSuggestions.isPending}
                >
                  {skillSuggestions.isPending
                    ? 'Finding catalogue skills…'
                    : 'Suggest catalogue skills'}
                </Button>
                {skillSuggestions.isError && (
                  <ErrorNotice
                    message={
                      skillSuggestions.error instanceof Error
                        ? skillSuggestions.error.message
                        : 'AI skill suggestions are unavailable. You can still add skills from the catalogue.'
                    }
                  />
                )}
                {skillSuggestions.data && (
                  <ul className="degree-suggestions" aria-label="Suggested catalogue skills">
                    {skillSuggestions.data.suggestions.map((suggestion) => (
                      <li key={suggestion.skillId}>
                        <span>
                          <strong>
                            {skills.data?.find((skill) => skill.id === suggestion.skillId)?.name ??
                              suggestion.skillId}
                          </strong>
                          <span className="small muted">{suggestion.reason}</span>
                        </span>
                        <Button
                          type="button"
                          className="secondary"
                          onClick={() => addSkill(suggestion.skillId)}
                          disabled={selectedSkillIds.has(suggestion.skillId)}
                        >
                          Add this skill
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="small muted">
                AI skill suggestions are disabled by the server. You can still choose skills
                manually.
              </p>
            )}

            <ul className="degree-selected-skills" aria-live="polite">
              {selfSkills.map((entry) => {
                const name =
                  skills.data?.find((skill) => skill.id === entry.skillId)?.name ?? entry.skillId;
                return (
                  <li key={entry.skillId}>
                    <strong>{name}</strong>
                    <label className="field">
                      <span className="field-label">Level</span>
                      <select
                        className="select"
                        aria-label={`${name} level`}
                        value={entry.level}
                        onChange={(event) =>
                          updateSkill(entry.skillId, {
                            level: event.target.value as SkillEntry['level'],
                          })
                        }
                      >
                        {levels.map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="field-label">Evidence</span>
                      <select
                        className="select"
                        aria-label={`${name} evidence`}
                        value={entry.evidence[0] ?? 'none'}
                        onChange={(event) =>
                          updateSkill(entry.skillId, {
                            evidence: [event.target.value as SkillEntry['evidence'][number]],
                          })
                        }
                      >
                        {evidenceOptions.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="button text small"
                      type="button"
                      onClick={() =>
                        setSelfSkills((current) =>
                          current.filter((skill) => skill.skillId !== entry.skillId),
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>

            <h3 className="degree-interests-heading">Areas you’re interested in</h3>
            <p className="small muted">
              Interests carry more weight than current skills, since a degree is also a chance to
              learn.
            </p>
            <div className="interest-row">
              <div className="field">
                <label htmlFor="degree-interest-kind">Interest type</label>
                <select
                  className="select"
                  id="degree-interest-kind"
                  value={interestKind}
                  onChange={(event) => {
                    setInterestKind(event.target.value as 'skill' | 'family');
                    setInterestValue('');
                  }}
                >
                  <option value="skill">Skill area</option>
                  <option value="family">Career family</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="degree-interest-value">Interest</label>
                <select
                  className="select"
                  id="degree-interest-value"
                  value={interestValue}
                  onChange={(event) => setInterestValue(event.target.value)}
                >
                  <option value="">Choose an interest</option>
                  {interestKind === 'skill'
                    ? (skills.data ?? [])
                        .filter(
                          (skill) => !interests.some((interest) => interest.skillId === skill.id),
                        )
                        .map((skill) => (
                          <option key={skill.id} value={skill.id}>
                            {skill.name}
                          </option>
                        ))
                    : families
                        .filter(
                          (family) =>
                            !interests.some((interest) => interest.careerFamily === family),
                        )
                        .map((family) => (
                          <option key={family} value={family}>
                            {family}
                          </option>
                        ))}
                </select>
              </div>
              <div className="field interest-weight">
                <label htmlFor="degree-interest-weight">Importance</label>
                <select
                  className="select"
                  id="degree-interest-weight"
                  value={interestWeight}
                  onChange={(event) => setInterestWeight(Number(event.target.value) as 1 | 2 | 3)}
                >
                  <option value={1}>1 · low</option>
                  <option value={2}>2 · medium</option>
                  <option value={3}>3 · high</option>
                </select>
              </div>
            </div>
            <Button
              type="button"
              className="secondary"
              onClick={addInterest}
              disabled={!interestValue}
            >
              Add interest
            </Button>
            <ul className="degree-interest-list" aria-live="polite">
              {interests.map((interest, index) => {
                const label = interest.skillId
                  ? (skills.data?.find((skill) => skill.id === interest.skillId)?.name ??
                    interest.skillId)
                  : interest.careerFamily;
                return (
                  <li key={`${interest.skillId ?? interest.careerFamily}-${index}`}>
                    <span>
                      {label} · importance {interest.weight}
                    </span>
                    <button
                      className="button text small"
                      type="button"
                      onClick={() =>
                        setInterests((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {degreeFit.isError && (
          <ErrorNotice
            message={
              degreeFit.error instanceof Error
                ? degreeFit.error.message
                : "We couldn't calculate degree matches. Your selections are still on this page; try again."
            }
          />
        )}
        <div className="button-row degree-fit-action">
          <Button
            type="button"
            onClick={findMatches}
            disabled={
              degreeFit.isPending ||
              (selfSkills.length === 0 && interests.length === 0) ||
              skills.isError ||
              careers.isError
            }
          >
            {degreeFit.isPending ? 'Comparing program roadmaps…' : 'Find degree matches'}
          </Button>
        </div>
      </section>

      {degreeFit.data && (
        <section
          className="section degree-fit-results"
          aria-labelledby="degree-fit-results-heading"
        >
          <SectionMarker number="02" label="Exploratory matches" />
          <h2 id="degree-fit-results-heading">Programs with the closest curriculum overlap</h2>
          <p className="notice small">{degreeFit.data.notice}</p>
          <ol className="degree-match-list">
            {degreeFit.data.results.map((result, index) => (
              <li key={result.programSlug}>
                <div className="degree-match-heading">
                  <span className="mono-label">
                    0{index + 1} · {result.shortName}
                  </span>
                  <strong className="degree-fit-score">{result.matchPercent}%</strong>
                </div>
                <h3>{result.name}</h3>
                <p>
                  {result.level} · {result.durationSemesters} semesters ·{' '}
                  {result.totalCreditHours === null
                    ? 'Credit total under review'
                    : `${result.totalCreditHours} credit hours`}
                </p>
                <p className="small">
                  Exploratory alignment · {result.confidence} confidence ·{' '}
                  {result.mappingCoveragePercent}% of courses mapped ·{' '}
                  {result.reviewedMappingCoveragePercent}% of courses have reviewed mappings
                </p>
                {result.alignedSkills.length > 0 && (
                  <p className="small muted">
                    Relevant mapped skills:{' '}
                    {result.alignedSkills.map((skill) => skill.name).join(', ')}.
                  </p>
                )}
                <Link to={`/programs/${result.programSlug}`}>Inspect this program roadmap →</Link>
              </li>
            ))}
          </ol>
          <p className="small muted">
            Alignment is calculated by the deterministic engine: interests count for 70% and
            existing skills for 30% when both are supplied. Without one input type, the other
            determines the estimate. Current skill mappings are draft data, so use these matches as
            a starting point for discussion, not as a definitive choice.
          </p>
        </section>
      )}
    </div>
  );
}
