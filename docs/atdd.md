In the previous response, we walked through an API-level ATDD example (Python + FastAPI). Because ATDD looks quite different depending on what layer of software you are building, here are three concrete examples across Frontend UI, CLI / Data Pipelines, and Gherkin / BDD.
In every example, the core rule stays the same: define external behavior from the user's perspective, verify it fails against the real system, and only then build the internals.

Example 1: Frontend UI (React + Playwright)

When building user interfaces with AI, unit-testing component state often leads to brittle tests. Instead, ATDD uses browser automation (like Playwright) to test what the user actually sees and clicks.

1. Acceptance Criteria (Human)

Feature: Password Strength Meter on Signup
Scenario: User types a weak password, then upgrades it to a strong password.
• Visiting /signup shows a disabled "Create Account" button.
• Typing "abc" into the Password field displays "Weak password" and keeps the button disabled.
• Changing the input to "CorrectHorse99!" displays "Strong password" and enables the button.

2. The Acceptance Test (Generated first, verified failing)

typescript
import { test, expect } from '@playwright/test';

test('signup button remains disabled until password is strong', async ({ page }) => {
  await page.goto('/signup');

  const passwordInput = page.getByLabel('Password');
  const submitButton = page.getByRole('button', { name: 'Create Account' });

  // Initial state
  await expect(submitButton).toBeDisabled();

  // Weak password input
  await passwordInput.fill('abc');
  await expect(page.getByText('Weak password')).toBeVisible();
  await expect(submitButton).toBeDisabled();

  // Strong password input
  await passwordInput.fill('CorrectHorse99!');
  await expect(page.getByText('Strong password')).toBeVisible();
  await expect(submitButton).toBeEnabled();
});
Use code with caution.

3. Why this works with AI

You don't care whether the AI implements the validation with regex, zxcvbn, or custom hooks. As long as Playwright passes against the rendered DOM, the feature works. You can ask the AI to redesign the CSS or swap state libraries later without touching this test.

Example 2: CLI Tool / Batch Processor (Go or Bash/Bats)

For command-line tools or data scripts, the "user interface" is standard input/output (stdout/stderr), exit codes, and generated files.

1. Acceptance Criteria (Human)

Feature: CSV Expense Summarizer (expenses sum)
• Given a file march.csv containing Food,12.50 and Travel,30.00, running expenses sum march.csv exits with code 0 and prints Total: $42.50.
• Given a missing file, it exits with code 1 and prints Error: file not found to stderr.

2. The Acceptance Test (Using Bats - Bash Automated Testing System)

bash
@test "sums valid expense CSV and prints formatted total" {
  # Arrange: Create a real temporary CSV file
  echo -e "Category,Amount\nFood,12.50\nTravel,30.00" > "$BATS_TEST_TMPDIR/march.csv"

  # Act: Execute the compiled CLI binary
  run ./bin/expenses sum "$BATS_TEST_TMPDIR/march.csv"

  # Assert: Check exit code and stdout
  [ "$status" -eq 0 ]
  [ "$output" = "Total: $42.50" ]
}
Use code with caution.

3. Why this works with AI

AI agents excel at writing small CLI utilities, but often get tripped up by stream buffering or exit codes. Running the compiled binary in a black-box test catches real OS-level issues immediately.

Example 3: Business-Readable Specs (Gherkin / Cucumber)

When product managers, QA, and developers collaborate—or when domain rules are complex—teams write acceptance criteria in Given-When-Then (Gherkin) format. The AI translates each line into step definitions.

1. Acceptance Criteria (withdraw.feature)

gherkin
Feature: ATM Cash Withdrawal

  Scenario: Account holder withdraws cash within daily limit
    Given the account balance is $500
    And the daily withdrawal limit is $300
    When the user requests $200
    Then the ATM dispenses $200
    And the remaining account balance is $300
Use code with caution.

2. Step Definitions (AI-generated glue code in TypeScript/Cucumber)

typescript
Given('the account balance is ${int}', async function (balance: number) {
  this.account = await createTestAccount({ balance });
});

Given('the daily withdrawal limit is ${int}', async function (limit: number) {
  await this.account.setDailyLimit(limit);
});

When('the user requests ${int}', async function (amount: number) {
  this.result = await atmService.withdraw(this.account.id, amount);
});

Then('the ATM dispenses ${int}', function (dispensed: number) {
  assert.strictEqual(this.result.dispensedCash, dispensed);
});

Then('the remaining account balance is ${int}', async function (expected: number) {
  const updated = await getAccount(this.account.id);
  assert.strictEqual(updated.balance, expected);
});
Use code with caution.

3. Why this works with AI

Once the AI builds the step definitions for the first scenario, you can write five new edge-case scenarios in plain English (e.g., exceeding daily limit, insufficient funds, ATM out of $20 bills) and the AI can reuse the existing steps to test them automatically.

Summary: Choosing the Right ATDD Boundary


Application Type	Acceptance Test Boundary	Recommended Tools
Web Frontend	Real browser DOM & user events	Playwright, Cypress
Backend API	HTTP requests & real test database	Pytest + TestClient, Supertest
CLI / Scripts	Binary execution, stdout, exit codes	Bats, Go exec.Command, Pytest subprocess
Complex Domain	Plain-English Gherkin specifications	Cucumber, Behave, SpecFlow
