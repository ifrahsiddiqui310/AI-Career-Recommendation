import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const seedRoot = resolve(process.cwd(), '../../data/seed');
const program = JSON.parse(
  readFileSync(resolve(seedRoot, 'programs/bs-embedded-systems.json'), 'utf8'),
);
const skills = JSON.parse(readFileSync(resolve(seedRoot, 'skills.json'), 'utf8'));
const careers = JSON.parse(readFileSync(resolve(seedRoot, 'careers.json'), 'utf8'));
const recommendationId = '0123456789abcdef01234567';
const recommendation = {
  id: recommendationId,
  programSlug: program.slug,
  profileSnapshot: {
    programSlug: program.slug,
    currentSemester: 1,
    courseStatus: {},
    selectedElectives: [],
    selfSkills: [],
    interests: [],
  },
  engineVersion: '1.0.0',
  dataVersion: 'phase4-test',
  results: careers.slice(0, 3).map(
    (career: {
      slug: string;
      title: string;
      requirements: {
        skillId: string;
        requiredLevel: number;
        tier: 'core' | 'important' | 'bonus';
      }[];
    }) => ({
      careerSlug: career.slug,
      title: career.title,
      matchPercent: 32,
      projectedPercent: 58,
      deltaPercent: 26,
      confidence: 'low',
      strengths: [],
      partial: [],
      gaps: career.requirements.map((item) => ({
        skillId: item.skillId,
        level: 0,
        required: item.requiredLevel,
        tier: item.tier,
      })),
      gateApplied: true,
      nextBestActions: [],
    }),
  ),
};

async function mockCatalogue(page: Page, semanticSkills = false) {
  await page.route('**/api/v1/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.endsWith('/features'))
      return route.fulfill({
        json: {
          whatIf: true,
          electiveAdvisor: true,
          llmExplanations: false,
          semanticSkills,
          pdfExport: true,
          feedback: true,
          adminConsole: true,
        },
      });
    if (pathname.endsWith('/auth/register') || pathname.endsWith('/auth/login'))
      return route.fulfill({
        status: pathname.endsWith('/auth/register') ? 201 : 200,
        json: {
          user: {
            id: 'student-1',
            email: 'student@example.com',
            name: 'Student',
            role: 'student',
          },
        },
      });
    if (pathname.endsWith('/auth/me') && route.request().method() === 'DELETE')
      return route.fulfill({ status: 204 });
    if (pathname.endsWith('/auth/me'))
      return route.fulfill({
        status: 401,
        json: { error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } },
      });
    if (pathname.endsWith('/recommendations/simulate'))
      return route.fulfill({
        json: {
          deltas: careers.slice(0, 3).map((career: { slug: string }) => ({
            careerSlug: career.slug,
            beforePercent: 32,
            afterPercent: 40,
            deltaPercent: 8,
          })),
        },
      });
    if (pathname.endsWith(`/recommendations/${recommendationId}/explain`))
      return route.fulfill({
        json: {
          summary: Array.from({ length: 120 }, () => 'Evidence').join(' '),
          fourWeekPlan: [
            'Review the listed requirement descriptions and note what you already know.',
            'Choose one course or project idea that gives you useful practice.',
            'Build a small example and ask someone to review your approach.',
            'Update your evidence and revisit the comparison when your work changes.',
          ],
          mode: 'template',
          cached: false,
        },
      });
    if (pathname.endsWith('/feedback'))
      return route.fulfill({ status: 201, json: { saved: true } });
    if (pathname.endsWith('/skills/suggest'))
      return route.fulfill({
        json: {
          suggestions: [
            {
              skillId: skills[0].id,
              reason: 'This catalogue skill matches the example description.',
            },
          ],
        },
      });
    if (pathname.endsWith('/degree-recommendations'))
      return route.fulfill({
        json: {
          engineVersion: '1.0.0',
          dataVersion: 'degree-fit-test',
          notice: 'Exploratory fit only. Course-to-skill mappings still need review.',
          results: [
            {
              programSlug: program.slug,
              name: program.name,
              shortName: program.shortName,
              level: program.level,
              durationSemesters: program.durationSemesters,
              totalCreditHours: program.totalCreditHours,
              dataConfidence: program.dataConfidence,
              confidence: 'low',
              matchPercent: 48,
              interestAlignmentPercent: 50,
              skillAlignmentPercent: 44,
              mappingCoveragePercent: 20,
              reviewedMappingCoveragePercent: 0,
              alignedSkills: [
                { skillId: skills[0].id, name: skills[0].name, curriculumCoveragePercent: 50 },
              ],
            },
          ],
        },
      });
    if (pathname.endsWith('/programs')) return route.fulfill({ json: [program] });
    if (pathname.endsWith(`/programs/${program.slug}/course-ideas`))
      return route.fulfill({
        json: {
          programSlug: program.slug,
          status: 'suggested_not_official',
          notice:
            'These are brainstorming ideas, not confirmed UOL course offerings. They have no semester or credit-hour values, are not part of the official roadmap, and never affect recommendation scores.',
          ideas: [
            { title: 'Suggested subject idea', rationale: 'A possible topic to discuss with UOL.' },
          ],
        },
      });
    if (pathname.endsWith(`/programs/${program.slug}`)) return route.fulfill({ json: program });
    if (pathname.endsWith('/skills')) return route.fulfill({ json: skills });
    if (pathname.endsWith('/careers')) return route.fulfill({ json: careers });
    const career = careers.find((item: { slug: string }) =>
      pathname.endsWith(`/careers/${item.slug}`),
    );
    if (career) return route.fulfill({ json: career });
    if (pathname.endsWith(`/recommendations/${recommendationId}`))
      return route.fulfill({ json: recommendation });
    if (pathname.endsWith('/recommendations/ffffffffffffffffffffffff'))
      return route.fulfill({
        status: 404,
        json: { error: { code: 'NOT_FOUND', message: 'Recommendation not found.' } },
      });
    return route.fulfill({
      status: 404,
      json: { error: { code: 'NOT_FOUND', message: 'Not found.' } },
    });
  });
}

const pages = [
  ['home', '/', 'See what your degree adds up to.'],
  ['intake', '/start', 'Build a picture from what you know.'],
  ['degree-fit', '/degree-fit', 'Find a degree that fits your interests.'],
  ['programs', '/programs', 'Degrees, laid out as roadmaps.'],
  ['program', `/programs/${program.slug}`, program.name],
  ['career', `/careers/${careers[0].slug}`, careers[0].title],
  ['compare', '/compare', 'Put career requirements side by side.'],
  ['method', '/method', 'How Tracepath reads the roadmap.'],
  ['profile', '/me', 'Your saved progress.'],
  ['admin', '/admin', 'Sign in to review the knowledge base.'],
  ['design', '/design', 'Tracepath interface parts.'],
  ['results', `/results/${recommendationId}`, 'Here’s where your evidence points.'],
  ['not-found', '/missing-route', 'This path isn’t on the map.'],
] as const;

test.describe('student page accessibility', () => {
  for (const [name, path, heading] of pages) {
    test(`${name} has its page heading and no serious or critical axe findings`, async ({
      page,
    }) => {
      await mockCatalogue(page);
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
      ).toEqual([]);
    });
  }

  test('profile can register an account and delete it with password confirmation', async ({
    page,
  }) => {
    await mockCatalogue(page);
    await page.goto('/me');
    await page.getByRole('button', { name: 'Create an account', exact: true }).click();
    await page.getByLabel('Name').fill('Student');
    await page.getByLabel('Email').fill('student@example.com');
    await page.getByLabel('Password').fill('a-long-test-password');
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByText('Signed in as student@example.com.')).toBeVisible();
    await page.getByLabel('Current password').fill('a-long-test-password');
    await page.getByRole('button', { name: 'Permanently delete account' }).click();
    await expect(page.getByRole('status')).toContainText(
      'Your account and linked data have been deleted.',
    );
  });

  test('program course ideas are labeled non-official and kept separate from its roadmap', async ({
    page,
  }) => {
    await mockCatalogue(page);
    await page.goto(`/programs/${program.slug}`);
    await expect(
      page.getByRole('heading', {
        name: 'Possible course ideas to discuss with UOL (not official)',
      }),
    ).toBeVisible();
    await expect(page.getByText('Suggested subject idea')).toBeVisible();
    await expect(page.getByText(/not confirmed UOL course offerings/)).toBeVisible();
    await expect(
      page
        .getByRole('region', { name: 'Semester course roadmap' })
        .getByText('Suggested subject idea'),
    ).toHaveCount(0);
    const results = await new AxeBuilder({ page })
      .include('section[aria-labelledby="course-ideas-heading"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
    ).toEqual([]);
  });

  test('student can rank program roadmaps from skills and interests', async ({ page }) => {
    await mockCatalogue(page);
    await page.goto('/degree-fit');
    const skill = skills[0];
    await page.getByLabel('Skill', { exact: true }).selectOption(skill.id);
    await page.getByRole('button', { name: 'Add skill', exact: true }).click();
    await page.getByLabel('Interest', { exact: true }).selectOption(skill.id);
    await page.getByRole('button', { name: 'Add interest' }).click();
    await page.getByRole('button', { name: 'Find degree matches' }).click();
    await expect(
      page.getByRole('heading', { name: 'Programs with the closest curriculum overlap' }),
    ).toBeVisible();
    await expect(page.getByText('48%', { exact: true })).toBeVisible();
    await expect(page.getByText(/0% of courses have reviewed mappings/)).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Inspect this program roadmap →' }),
    ).toHaveAttribute('href', `/programs/${program.slug}`);
  });

  test('AI skill suggestions require the student to confirm a catalogue skill', async ({
    page,
  }) => {
    await mockCatalogue(page, true);
    await page.goto('/degree-fit');
    await page
      .getByLabel('Describe a project or skill in your own words')
      .fill('I built a small sensor project.');
    await page.getByRole('button', { name: 'Suggest catalogue skills' }).click();
    await page.getByRole('button', { name: 'Add this skill' }).click();
    await expect(page.locator('.degree-selected-skills')).toContainText(skills[0].name);
    await expect(page.getByRole('button', { name: 'Find degree matches' })).toBeEnabled();
  });

  test('degree fit stays accessible without horizontal overflow on a narrow screen', async ({
    browser,
  }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      const context = await browser.newContext({
        viewport: { width: 320, height: 900 },
        colorScheme,
      });
      const page = await context.newPage();
      await mockCatalogue(page);
      await page.goto('/degree-fit');
      await expect(
        page.getByRole('heading', { name: 'Find a degree that fits your interests.' }),
      ).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
      }));
      expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
      ).toEqual([]);
      await context.close();
    }
  });

  test('results error is announced accessibly', async ({ page }) => {
    await mockCatalogue(page);
    await page.goto('/results/ffffffffffffffffffffffff');
    await expect(page.getByRole('alert')).toContainText("We couldn't load your results.");
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
    ).toEqual([]);
  });

  test('student can preview a course what-if without changing the saved result', async ({
    page,
  }) => {
    await mockCatalogue(page);
    await page.goto(`/results/${recommendationId}`);
    const course = program.courses.find(
      (item: { semester: number | null }) => item.semester !== null,
    );
    await page.getByLabel('Course or elective').selectOption({ label: course.title });
    await page.getByRole('button', { name: 'Add course' }).click();
    await page.getByRole('button', { name: 'Calculate scenario' }).click();
    await expect(page.getByRole('heading', { name: 'Estimated change by career' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('40%');
  });

  test('student can request a template explanation and submit ranking feedback', async ({
    page,
  }) => {
    await mockCatalogue(page);
    await page.goto(`/results/${recommendationId}`);
    await page.getByRole('button', { name: 'Explain this comparison' }).first().click();
    await expect(page.getByText('TEMPLATE SUMMARY OF THE SCORES ABOVE').first()).toBeVisible();
    await page.getByRole('button', { name: 'Send feedback' }).first().click();
    await expect(page.getByRole('button', { name: 'Feedback received' }).first()).toBeVisible();
  });
});

test('intake steps stay aligned without overlapping at narrow and desktop widths', async ({
  page,
}) => {
  await mockCatalogue(page);
  await page.goto('/start');
  await expect(
    page.getByRole('heading', { name: 'Build a picture from what you know.' }),
  ).toBeVisible();

  for (const width of [320, 768, 813, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const steps = await page
      .getByRole('navigation', { name: 'Intake steps' })
      .locator('.stepper-item')
      .evaluateAll((items) =>
        items.map((item) => {
          const rect = item.getBoundingClientRect();
          return { left: rect.left, top: rect.top, right: rect.right };
        }),
      );

    expect(steps).toHaveLength(4);
    expect(
      Math.max(...steps.map((step) => step.top)) - Math.min(...steps.map((step) => step.top)),
    ).toBeLessThan(1);
    for (let index = 1; index < steps.length; index += 1) {
      expect(steps[index].left).toBeGreaterThanOrEqual(steps[index - 1].right);
    }
  }
});

test.describe('responsive screenshots', () => {
  for (const width of [320, 768, 1440]) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`${width}px ${colorScheme}`, async ({ browser }) => {
        const context = await browser.newContext({
          viewport: { width, height: 1000 },
          colorScheme,
        });
        const page = await context.newPage();
        await mockCatalogue(page);
        await page.goto('/');
        await expect(
          page.getByRole('heading', { name: 'See what your degree adds up to.' }),
        ).toBeVisible();
        const output = resolve(process.cwd(), '../../docs/phase-4-screenshots');
        mkdirSync(output, { recursive: true });
        await page.screenshot({
          path: resolve(output, `home-${width}-${colorScheme}.png`),
          fullPage: true,
        });
        await context.close();
      });
    }
  }
});
