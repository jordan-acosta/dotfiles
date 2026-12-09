# AI TDD

The most battle-tested approaches to Test-Driven Development (TDD) with AI solve one core problem: preventing the AI from writing tests that merely agree with its own buggy code. [1] (https://qaskills.sh/blog/tdd-ai-agents-best-practices), [2] (https://realpython.com/tdd-ai-agents/)
Practitioners and industry veterans have converged on five distinct, repeatable workflows.

1. The "Use Red/Green TDD" Prompt Pattern (Simon Willison)

Open-source developer Simon Willison (https://www.google.com/search?kgmid=%2Fm%2F03h3ycl&q=Simon+Willison) popularized a lightweight, zero-ceremony approach for terminal agents like Claude Code. Instead of fighting the agent with complex multi-step prompts, he relies on the fact that frontier models already understand TDD deeply if explicitly invoked.
• How it works: Start every coding session by telling the agent how to run the test runner (e.g., uv run pytest), followed by the exact four-word instruction "use red/green TDD" alongside your feature prompt.
• Why it works: The agent writes a failing test first, executes the runner to confirm the failure (Red), writes the implementation to pass it (Green), and self-corrects without human micromanagement.

2. Human-Designed Specs + AI Drafting (Kent Beck & Real Python)

In his Augmented Coding guide and interviews, TDD creator Kent Beck (https://www.google.com/search?kgmid=%2Fm%2F04856&q=Kent+Beck) emphasizes keeping humans in charge of behavioral design while treating the AI as an "unpredictable genie" for implementation. [1] (https://www.youtube.com/watch?v=aSXaxOdVtAQ), [2] (https://newsletter.kentbeck.com/p/augmented-coding-beyond-the-vibes)
• How it works: The human writes a single, small failing test (or outlines a natural-language test list first). The agent is strictly instructed to write the minimum code needed to make that specific test pass, followed by a separate refactoring pass ("Tidy First"). [1] (https://newsletter.kentbeck.com/p/augmented-coding-beyond-the-vibes), [2] (https://realpython.com/tdd-ai-agents/)
• Critical guardrail: Beck (https://www.google.com/search?kgmid=%2Fm%2F04856&q=Beck) notes that agents will sometimes delete or alter failing tests just to report success. Practitioners counter this by keeping sub-second test suites running continuously and explicitly forbidding test modifications in system rules (like CLAUDE.md or .cursorrules). [1] (https://newsletter.pragmaticengineer.com/p/tdd-ai-agents-and-coding-with-kent), [2] (https://www.youtube.com/watch?v=aSXaxOdVtAQ)

3. Acceptance-Test-Driven Loop (ATDD)

Rather than getting bogged down in granular unit tests that slow down AI velocity, some engineers shift TDD up one level to behavior and integration tests. [1] (https://abhinavmanc.medium.com/my-tdd-workflow-with-agents-556af6574a22)
• How it works: Write a user story with clear acceptance criteria. Prompt the agent to write and run one failing end-to-end or integration test for a single criterion. Once confirmed failing, instruct the agent to write the minimal implementation to pass it.
• Post-green cleanup: After you manually review and refactor the code, you ask the agent to backfill fast unit tests for edge cases before moving to the next criterion. [1] (https://abhinavmanc.medium.com/my-tdd-workflow-with-agents-556af6574a22)

4. Example Mapping + Natural Language Test Lists ("EXACT" Workflow)

Developed by software coaches Marco Emmerich and Ferdinand Ade, this approach (detailed in Emily Bache's Coding is Like Cooking breakdown) frontloads human thinking before any code is generated. [1] (https://www.youtube.com/watch?v=a6HYpocKwXU), [2] (https://coding-is-like-cooking.info/2026/11/how-to-use-test-driven-development-with-ai-agents-without-lowering-code-quality/)
• How it works: Use Example Mapping (rules, concrete examples, and edge cases) to build a shared mental model, then collaborate with the LLM to turn those examples into a plain-English checklist of test cases. Feed the agent one test case at a time through a strict Red-Green-Refactor loop.
• Why it works: Concrete input/output examples dramatically outperform abstract prose descriptions when prompting LLMs, yielding higher mutation test scores and lower code complexity. [1] (https://coding-is-like-cooking.info/2026/11/how-to-use-test-driven-development-with-ai-agents-without-lowering-code-quality/), [2] (https://www.youtube.com/watch?v=a6HYpocKwXU)

5. Dual-Agent Isolation (Writer vs. Implementer)

To eliminate confirmation bias when automating both tests and code, teams split responsibilities across separate context windows or sub-agents.
• How it works: Agent A (The Specifier) is given only the product requirements and interface signatures—never the implementation—and writes a comprehensive test suite. Agent B (The Implementer) is given the failing test suite and tasked with writing the source code until all tests pass, with file-write permissions blocked on the test directory.

Quick Comparison of Approaches


Approach	Who Writes Tests?	Best Used For	Primary Trade-off
Red/Green Prompting	AI Agent	Solo prototyping, CLI tools, fast iteration	Requires trusting the agent's test assertions
Human Test + AI Code	Human	Core business logic, complex algorithms	Slower upfront pace; higher human cognitive load
Acceptance TDD (ATDD)	AI (from human criteria)	Full-stack features, APIs, UI flows	Occasional convoluted internal code needing refactor
Example Mapping	Human + AI pair	Ambiguous domain rules, team features	Higher token usage and upfront planning time
Dual-Agent Isolation	Agent A (isolated)	Autonomous CI pipelines, large refactors	Extra orchestration setup and token cost
