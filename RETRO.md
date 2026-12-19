# Tokenfold retrospective

This account draws on commit history, development notes and browser checks through 19 December. Codex helped draft it. The scores are provisional assessments of the work recorded so far.

## 1. The hardest bug to spot

On 18 December a Chrome test timed out waiting for the email field. The preceding change added a shortcut beside the savings total. It seemed plausible that the test was looking for the wrong input or that the report component was hidden at the 375-pixel viewport. The production build had succeeded, which made a missing application seem unlikely.

The more useful clue was how quickly that build finished. It took about 154 milliseconds. Looking back through the command output exposed a Windows encoding error on the arrow character in the shortcut. The rewrite had opened the React entry file for writing and truncated it before encoding the new content failed. An empty entry point was still valid input for the bundler.

The recovery started by checking that the file was empty. We restored the committed version, reapplied the pending edits with explicit UTF-8 encoding and checked the diff. The browser then created a report, recovered the saved workloads and opened the public result. A successful compiler exit alone would have missed the entire failure. A browser check that exercises the main action is worth keeping alongside code checks.

## 2. A decision we reversed

The original intake integration used Gemini 2.5 Flash-Lite. A small extraction model made sense because the job was narrow. We needed to identify workloads, match known model names and return numbers the user had supplied. The calculator already handled all prices and arithmetic. The HTTP tests could simulate a valid response, malformed fields and a timeout, and the interface could handle a missing key.

The first live check on 16 December changed that decision. The configured model returned a 404 for the account. The UI could fall back to manual mode, but leaving the default in place would have meant shipping extraction that failed for this user. We changed the extraction endpoint to Gemini 3.5 Flash-Lite and revised the allowance calculation before trying the same kind of fictional workload again.

The important distinction was between two roles for a model name. Someone can still have an existing bill for a model that a new developer cannot call. We kept the catalog entry for estimating that bill. We changed the service used to read descriptions. Separating those choices let us fix the integration without changing what existing workloads cost.

## 3. How the intake prompt changed

A representative version of the failing example is the sample shown in the editor.

> We have 40,000 monthly chats on Mistral Small 4 and tag 200,000 tickets monthly overnight, 350 input and 20 output tokens per ticket.

The early extraction treated the overnight job as fully eligible for batching. That answer passed the numeric range check. It even sounded reasonable. But a job that starts at midnight might need to finish before a morning queue opens. Its start time tells us nothing about how many requests can wait a full day. A silent assumption of 100% eligibility could halve the estimated cost of that line on a supported model.

We changed the prompt to require an explicit numeric percentage for the particular workload before filling a batch or repeated-prefix share. A missing value comes back as null. The editor marks the default so the user can change it before applying the draft. The follow-up test returned null for both unstated batch shares. This was a useful reminder that schema validation can catch a percentage of 140 but cannot tell whether the user ever said 100.

## 4. How AI contributed and where it was wrong

OpenAI Codex helped scaffold the React editor, implement the cost functions, write test cases, inspect failures and exercise the app in Chrome. It also drafted documentation and the release workflow. Gemini has a much smaller role in the product. It proposes structured inputs that a person can review. The model receives no authority to set prices or calculate savings.

One mistake in the development process was expecting a split that moved 95% of requests away from Astra to beat a full switch. The test exposed the cost of the retained 5%. Even a small share at a high price can outweigh the savings on the remaining traffic. We kept the failing assumption as a regression case with the corrected expectation and added a separate Mistral Small 4 case where routing wins. The two outcomes are both useful because they prevent a rule that always favors one strategy.

The product still needs human judgment about quality thresholds and which requests are safe to route. The same boundary applies to this write-up. Automated tests can demonstrate the calculator's behavior. They cannot supply customer interviews, actual hours or proof that a proposed marketing channel works.

## 5. Provisional self-assessment

- **Discipline — 8/10.** The repository has meaningful commits on five dates and daily notes that preserve failed experiments, although no reliable timesheet exists and the sixth calendar day is still ahead.
- **Code quality — 8/10.** Shared TypeScript calculations, strict validation, 53 automated tests and continuous integration cover the main paths, while the blank-page incident shows why browser smoke tests should also run in CI.
- **Design sense — 7/10.** The comparison cards make the calculation inspectable and the mobile layout fits a narrow screen, but a long page of workload controls still asks a new user to understand several pricing concepts at once.
- **Problem-solving — 8/10.** Testing retained traffic, cache writes and failed provider calls uncovered real mistakes, and the separate public projection lets recipients review savings without receiving the recovery key or contact data.
- **Product thinking — 6/10.** The calculator acknowledges when switching costs more and offers a lower-commitment option for modest savings, but interview evidence and measured customer behavior are still missing, so the commercial case remains a hypothesis.
