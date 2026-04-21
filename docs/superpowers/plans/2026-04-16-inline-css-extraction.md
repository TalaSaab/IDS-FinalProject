# Inline CSS Extraction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the remaining React inline `style={{...}}` usage from `frontend/src` by extracting it into a colocated CSS file, while proving no frontend regressions through deterministic static, build, and visual verification.

**Architecture:** Keep the production change local to `MemberDetailsSections.tsx` by replacing the SVG circle inline style with a class imported from a colocated stylesheet. Add a deterministic verification harness around the shared workload panel so the same extracted style is validated in both `TeamLeader` and `Member` runtime contexts before and after the refactor.

**Tech Stack:** React 19, TypeScript, Vite, MUI, Node built-in test runner, Playwright

---

### Task 1: Add deterministic regression coverage before the refactor

**Files:**
- Create: `frontend/tests/no-inline-style.member-details.test.mjs`
- Create: `frontend/tests/fixtures/memberWorkloadDetails.ts`
- Create: `frontend/tests/member-details-inline-style.visual.spec.ts`
- Create: `frontend/playwright.config.ts`
- Modify: `frontend/package.json`
- Modify: `frontend/package-lock.json`

- [ ] **Step 1: Write the failing static test**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('MemberDetailsSections does not contain React inline style props', () => {
  const filePath = resolve(process.cwd(), 'src/pages/MemberDetails/MemberDetailsSections.tsx');
  const source = readFileSync(filePath, 'utf8');

  assert.equal(
    source.includes('style={{'),
    false,
    'Expected MemberDetailsSections.tsx to be free of React inline style props.',
  );
});
```

- [ ] **Step 2: Run the static test to verify RED**

Run: `node --test tests/no-inline-style.member-details.test.mjs`

Expected: FAIL with `Expected MemberDetailsSections.tsx to be free of React inline style props.`

- [ ] **Step 3: Add deterministic fixture data for both workload contexts**

```ts
import type { AuthSession, AuthUser } from '../../src/types/auth';
import type { MemberWorkloadDetailsModel } from '../../src/types/domain';

export const persistentStorageKey = 'ids.auth.persistent';

export function buildSession(role: AuthUser['role']): AuthSession {
  return {
    token: 'playwright-token',
    expiresAt: '2099-01-01T00:00:00.000Z',
    role,
    email: role === 'TeamLeader' ? 'lead@ids.local' : 'member@ids.local',
    rememberMe: true,
  };
}

export function buildUser(role: AuthUser['role']): AuthUser {
  return {
    userId: role === 'TeamLeader' ? 'team-lead-1' : 'member-1',
    fullName: role === 'TeamLeader' ? 'Layla TeamLead' : 'Maya Saab',
    email: role === 'TeamLeader' ? 'lead@ids.local' : 'maya@ids.local',
    role,
  };
}

export const memberWorkloadDetailsFixture: MemberWorkloadDetailsModel = {
  memberId: 'member-1',
  fullName: 'Maya Saab',
  jobTitle: 'Frontend Application Engineer',
  email: 'maya@ids.local',
  teamName: 'Platform Delivery Team',
  startDate: '2026-04-13',
  endDate: '2026-04-19',
  totalTasks: 4,
  taskDeltaFromPreviousPeriod: 1,
  totalEffortHours: 22,
  totalWeight: 14.5,
  capacityPercentage: 58,
  impactScore: 4,
  blockedTasks: 1,
  criticalTasks: 1,
  insight: 'Capacity remains healthy with one blocked dependency to watch.',
  status: 'Available',
  prioritySplit: [
    { priority: 'Critical', taskCount: 1, weight: 4.5 },
    { priority: 'High', taskCount: 1, weight: 4.0 },
    { priority: 'Medium', taskCount: 1, weight: 3.5 },
    { priority: 'Low', taskCount: 1, weight: 2.5 },
  ],
  dailyEffortHours: [2, 4, 3, 5, 4, 2, 2],
  history: [
    {
      id: 'history-1',
      taskId: 'task-1',
      taskTitle: 'Finalize dashboard sorting',
      eventType: 'StatusChanged',
      summary: 'Task moved to In Progress',
      details: 'Work started after API schema alignment.',
      occurredAt: '2026-04-15T08:00:00.000Z',
    },
  ],
  tasks: [
    {
      id: 'task-1',
      title: 'Finalize dashboard sorting',
      dueDate: '2026-04-18',
      assignedMemberName: 'Maya Saab',
      priority: 'High',
      complexity: 'Complex',
      status: 'InProgress',
      estimatedEffortHours: 10,
      calculatedWeight: 30,
      isAcknowledged: true,
      acknowledgedAt: '2026-04-14T09:00:00.000Z',
    },
    {
      id: 'task-2',
      title: 'Refine member activity filters',
      dueDate: '2026-04-19',
      assignedMemberName: 'Maya Saab',
      priority: 'Critical',
      complexity: 'Medium',
      status: 'Blocked',
      estimatedEffortHours: 6,
      calculatedWeight: 18,
      isAcknowledged: true,
      acknowledgedAt: '2026-04-14T10:30:00.000Z',
    },
    {
      id: 'task-3',
      title: 'Polish task chips',
      dueDate: '2026-04-20',
      assignedMemberName: 'Maya Saab',
      priority: 'Medium',
      complexity: 'Simple',
      status: 'New',
      estimatedEffortHours: 4,
      calculatedWeight: 8,
      isAcknowledged: false,
      acknowledgedAt: null,
    },
    {
      id: 'task-4',
      title: 'Document workload states',
      dueDate: '2026-04-22',
      assignedMemberName: 'Maya Saab',
      priority: 'Low',
      complexity: 'Simple',
      status: 'Done',
      estimatedEffortHours: 2,
      calculatedWeight: 5,
      isAcknowledged: true,
      acknowledgedAt: '2026-04-12T08:00:00.000Z',
    },
  ],
};
```

- [ ] **Step 4: Add the Playwright visual regression harness**

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  snapshotPathTemplate: '{testDir}/__snapshots__/{testFilePath}/{arg}{ext}',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1440, height: 1400 },
    colorScheme: 'light',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});
```

```ts
import { expect, test, type Page } from '@playwright/test';
import { buildSession, buildUser, memberWorkloadDetailsFixture, persistentStorageKey } from './fixtures/memberWorkloadDetails';

async function bootstrapAuthenticatedPage(page: Page, role: 'TeamLeader' | 'Member') {
  await page.addInitScript(({ key, session }) => {
    window.localStorage.setItem(key, JSON.stringify(session));
  }, { key: persistentStorageKey, session: buildSession(role) });

  await page.route('https://localhost:5202/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(buildUser(role)),
    });
  });

  await page.route('https://localhost:5202/api/members/*/workload*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(memberWorkloadDetailsFixture),
    });
  });

  await page.route('https://localhost:5202/api/members/me/workload*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(memberWorkloadDetailsFixture),
    });
  });
}

test('team leader workload panel matches baseline and keeps the ring transition', async ({ page }) => {
  await bootstrapAuthenticatedPage(page, 'TeamLeader');
  await page.goto('/members/member-1?period=thisWeek');
  await page.getByRole('tab', { name: 'Workload' }).click();
  await page.waitForTimeout(2200);

  const ring = page.locator('circle.member-details-animated-ring').first();
  await expect
    .poll(async () => ring.evaluate((element) => getComputedStyle(element).transition))
    .toContain('stroke-dashoffset 1.85s cubic-bezier(0.22, 1, 0.36, 1)');

  await expect(page).toHaveScreenshot('member-details-workload-team-leader.png', {
    fullPage: true,
  });
});

test('member workspace workload panel matches baseline and keeps the ring transition', async ({ page }) => {
  await bootstrapAuthenticatedPage(page, 'Member');
  await page.goto('/member');
  await page.getByRole('tab', { name: 'Workload' }).click();
  await page.waitForTimeout(2200);

  const ring = page.locator('circle.member-details-animated-ring').first();
  await expect
    .poll(async () => ring.evaluate((element) => getComputedStyle(element).transition))
    .toContain('stroke-dashoffset 1.85s cubic-bezier(0.22, 1, 0.36, 1)');

  await expect(page).toHaveScreenshot('member-dashboard-workload-member.png', {
    fullPage: true,
  });
});
```

Update `frontend/package.json` dev dependencies to include Playwright:

```json
{
  "devDependencies": {
    "@playwright/test": "^1.52.0",
    "@types/react": "^19.1.1",
    "@types/react-dom": "^19.1.2",
    "@vitejs/plugin-react": "^4.4.1",
    "typescript": "^5.8.2",
    "vite": "^6.2.5"
  }
}
```

- [ ] **Step 5: Install the test dependency and generate the pre-change visual baselines**

Run: `npm install --save-dev @playwright/test`

Expected: package files update successfully.

Run: `npx playwright install chromium`

Expected: Chromium installs successfully.

Run: `npx playwright test tests/member-details-inline-style.visual.spec.ts --update-snapshots`

Expected: PASS and snapshot files are written under `frontend/tests/__snapshots__/`.

- [ ] **Step 6: Commit the regression harness and baselines**

```bash
git add frontend/package.json frontend/package-lock.json frontend/playwright.config.ts frontend/tests
git commit -m "test: add inline style regression harness"
```

### Task 2: Extract the inline style into a colocated CSS file

**Files:**
- Create: `frontend/src/pages/MemberDetails/MemberDetailsSections.css`
- Modify: `frontend/src/pages/MemberDetails/MemberDetailsSections.tsx`

- [ ] **Step 1: Write the minimal stylesheet**

```css
.member-details-animated-ring {
  transition: stroke-dashoffset 1850ms cubic-bezier(0.22, 1, 0.36, 1);
}
```

- [ ] **Step 2: Replace the inline style prop with the CSS class**

Update the top of `frontend/src/pages/MemberDetails/MemberDetailsSections.tsx` to import the stylesheet:

```ts
import './MemberDetailsSections.css';
```

Replace both SVG circle usages:

```tsx
<circle
  cx="69"
  cy="69"
  r="42"
  fill="none"
  stroke={statusAccent[data.status]}
  strokeWidth="9"
  strokeLinecap="round"
  strokeDasharray={circumference}
  strokeDashoffset={animatedDashOffset}
  transform="rotate(-90 69 69)"
  className="member-details-animated-ring"
/>
```

- [ ] **Step 3: Run the static test to verify GREEN**

Run: `node --test tests/no-inline-style.member-details.test.mjs`

Expected: PASS

- [ ] **Step 4: Run a direct repo search to prove no frontend inline style prop remains**

Run: `rg --line-number "style\\s*=\\s*\\{" src`

Expected: no output

- [ ] **Step 5: Commit the production change**

```bash
git add frontend/src/pages/MemberDetails/MemberDetailsSections.tsx frontend/src/pages/MemberDetails/MemberDetailsSections.css
git commit -m "refactor: extract member details inline styles"
```

### Task 3: Run the stronger verification gates and document deferred backend scope

**Files:**
- Modify: `docs/superpowers/specs/2026-04-16-inline-css-extraction-design.md` only if the deferred backend note needs a final implementation status line
- No new production files expected

- [ ] **Step 1: Run the frontend build gate**

Run: `npm run build`

Expected: PASS with Vite build output and no TypeScript errors

- [ ] **Step 2: Run the visual regression gate against the saved baselines**

Run: `npx playwright test tests/member-details-inline-style.visual.spec.ts`

Expected: PASS with 2 passing tests and no snapshot diffs

- [ ] **Step 3: Confirm the backend email scope stayed untouched**

Run: `git diff --name-only -- src/Infrastructure`

Expected: no output

- [ ] **Step 4: Confirm the worktree is otherwise clean before the final handoff**

Run: `git status --short`

Expected: no output

- [ ] **Step 5: If the spec needs a completion note for the deferred backend phase, append only this line under the backend deferral section**

```md
- Phase 2 remains deferred after Phase 1 implementation; backend email inline styles were intentionally left unchanged.
```

- [ ] **Step 6: Report the verification evidence in the completion summary**

```text
Static gate: node --test tests/no-inline-style.member-details.test.mjs
Search gate: rg --line-number "style\\s*=\\s*\\{" src
Build gate: npm run build
Visual gate: npx playwright test tests/member-details-inline-style.visual.spec.ts
Deferred backend gate: git diff --name-only -- src/Infrastructure
```
