# Questions to ask your software vendors

For small IT teams buying software from vendors much bigger than they are. A tribe, a rural hospital, a casino: three people in IT, a contract on the table, and a sales team on the other side that has done this a thousand times.

Every question here comes from a public source: CISA, NIST, AICPA or the Cloud Security Alliance. The vendor can still refuse to answer. It has to do it in writing, to a question the federal government told you to ask.

Each one says why you're asking, what a good answer looks like, and what should worry you. The questions are easy. Reading the answers is the job.

Good answers don't make a vendor safe. They mean the vendor has a process. A bad bug can still ship.

Checked on 2026-12-09. The reading behind it, with page numbers, is in [`research/vendor-questions.md`](research/vendor-questions.md). A plain list to paste into an RFP is [at the end](#copy-paste-version).

## How to use it

- Ask in writing. Answers on a call don't exist later.
- Ask before you sign, and again at renewal. That's when you have leverage. CISA's [Secure by Demand Guide](https://www.cisa.gov/resources-tools/resources/secure-demand-guide) splits it the same way: before you buy, in the contract, and after.
- Put the answers in the contract. An answer in a sales email isn't a promise. An answer attached to the contract is.
- Check what's public first. It tells you which questions to push on.
- Compare notes with other buyers. CISA tells IT leaders to "coordinate their requests" to vendors ([Shifting the Balance](https://www.cisa.gov/resources-tools/resources/secure-by-design), p. 34). A vendor that tells every small buyer something different gets caught when the buyers talk. An ISAC is a good place for that.
- A refusal is an answer. Write it down with the date.

The pattern for reading any answer: specifics are good, adjectives are bad. A tool name, a number, a date, a document you can read. "Robust", "industry-leading" and "best practices" mean nobody wrote it down.

## Check these yourself first

All public, no vendor contact needed ([Secure by Demand](https://www.cisa.gov/sites/default/files/2024-08/SecureByDemandGuide_080624_508c.pdf), p. 2). An afternoon of this tells you a lot before the first call.

| What | Where | What it tells you |
|---|---|---|
| Did they sign CISA's Secure by Design pledge? | [Signers list](https://www.cisa.gov/securebydesign/pledge/secure-design-pledge-signers). 403 companies on 2026-12-09. | They publicly promised work on MFA, default passwords, patching, disclosure and logging. Voluntary, and CISA doesn't check. |
| Did they publish progress since? | [Progress reports](https://www.cisa.gov/securebydesign/pledge/progress-reports) | Signers are supposed to report within a year. Most haven't. A signature with no report is a press release. |
| Is there a completed security questionnaire? | [CSA STAR Registry](https://cloudsecurityalliance.org/star/registry) | Their answers to a standard questionnaire, before you ask. Check it says Current. Level 1 is the vendor's own word. Level 2 has an auditor behind it. |
| Do they take vulnerability reports? | A vulnerability disclosure policy on their site | Whether people who find bugs can tell them safely. It should allow good-faith testing and promise no legal action. No policy means researchers go public instead, or don't bother. |
| Do their CVEs say what went wrong? | Their CVE records | Each record should have a CWE, the kind of mistake. A vendor that fixes the same CWE over and over isn't learning. No CVEs at all usually means they don't file them, not that they have no bugs. |
| Are SSO, MFA and logging in the base product? | Their pricing page and admin docs | Whether security is an upsell. If it is, you'll be buying it after the incident. |

## Big vendors: ask for documents

They won't walk you through how they build software. They'll send paperwork. Ask for the right paperwork, and read it.

### The SOC 2 Type 2 report for the product you're buying

Why: it's the only document here an outside auditor stands behind. It says whether their security controls, like access, change control and monitoring, worked over months.

Good: Type 2. The period ended within the last year. The system description names the product you're buying. You've read the exceptions, the places the auditor found a control that didn't work, and the vendor's response to each.

Worry if: you only get a Type 1, which tests that controls existed on one day. Or a SOC 3, the public summary. Or a logo on their website. Or a report that covers their corporate IT and not your product.

Know the limit: SOC 2 tests change control, meaning changes get approved and tested. It doesn't say what checks run on the code, and no criterion requires a coding standard. CISA puts it this way: due diligence usually checks a vendor's enterprise security, and "relatively few focus on product security" (Secure by Demand, p. 1). That's what the rest of these questions are for.

Source: AICPA SOC 2, Trust Services Criteria CC8.1. Software Acquisition Guide DEP.10.01.

### Their CAIQ, or a link to their STAR listing

Why: it's a standard questionnaire from the Cloud Security Alliance, so you don't have to write your own. Many vendors have already filled one out, and it's free.

Good: a Current listing, ideally Level 2. Specific descriptions under the development questions, not bare Yeses: AIS-04 (secure development lifecycle), AIS-05 (security testing), AIS-07 (fixing vulnerabilities), CCC-02 and CCC-08 (change control and exceptions), TVM-06 (updating third-party libraries).

Worry if: the listing is Deprecated. Or it's Level 1 and they call it an audit. Or every answer is Yes with no description. Or a software company answers N/A to a development question.

Every Yes is a claim. Pick the two or three that matter most to you and ask to see the evidence.

Source: CSA CAIQ v4.1, STAR Registry.

### A software bill of materials (SBOM)

Why: it lists every component in the product, open source included. When the next Log4j hits, an SBOM is how you find out in an hour whether you're affected, instead of waiting for the vendor's statement.

Good: a machine-readable file in a standard format (SPDX or CycloneDX are the common ones), for every release, including the components' own dependencies.

Worry if: you get a PDF of the top-level libraries. Or "available on request" and it never comes.

Source: Secure by Demand, Software supply chain. CISA Bad Practices #6. NIST SSDF PS.3.2.

### How fast they patch a known exploited vulnerability

Why: a known exploited vulnerability is one attackers are using right now. CISA keeps a catalog of them. The gap between a fix existing and your system being patched is your window of exposure.

Good: a written policy of 30 days or less from when a fix for the component is available, and one recent example with dates: when the upstream fix shipped, and when theirs did. The patch is free.

Worry if: "case by case". Or there's no example. Or the patch needs a paid upgrade.

Source: CISA Bad Practices #5, which sets the 30 days.

### How you'll hear about vulnerabilities

Why: you can't patch what you don't know about. If they only announce when a patch ships, you're exposed until then without even a workaround.

Good: they tell customers before a patch exists, with workarounds and the root cause. Their past advisories exist, are specific, and come in a machine-readable format like CSAF.

Worry if: you can't find any past advisories. Or notices only come through your sales rep.

Source: Software Acquisition Guide VULN.03. NIST SSDF RV.1.3.

### How long the product gets security updates

Why: unsupported software stops getting patches. You usually find out when you're forced into a paid upgrade on their schedule.

Good: an end date, stated at sale and written into the contract.

Worry if: "for the foreseeable future".

Source: CISA Bad Practices #13.

### Logs, for SaaS

Why: after an incident, logs are how you find out what happened and what got taken. If logging is an upsell, you buy it after the breach, and the logs from before don't exist.

Good: logs of configuration changes, sign-ins and data access in the base product, kept at least six months at no extra charge.

Worry if: it's a premium tier, or kept for days.

Source: Secure by Demand, Evidence of intrusions. CISA Bad Practices #10.

### A patch SLA, for SaaS

Why: with SaaS, they patch, not you. The SLA is the only thing that tells you how long you're exposed.

Good: a number of days, by severity.

Worry if: "timely" or "commercially reasonable".

Source: Software Acquisition Guide DEP.04.04.

### A memory safety roadmap, if the product is written in C or C++

Why: CISA lists building new products in memory-unsafe languages as a bad practice when alternatives exist, and asked vendors to publish a roadmap for existing products by the end of 2025.

Good: a published roadmap with dates.

Worry if: there's no roadmap, or the answer is "our developers are careful".

Source: CISA Bad Practices #1. Secure by Demand, Eliminating classes of vulnerability.

### Whether the license lets you scan what they deliver

Why: some licenses forbid security testing or reverse engineering. Then you can't check anything they told you, and running your own scanner might break the contract.

Good: the license allows you, or a third party you trust, to scan it.

Worry if: there's restrictive language, or "that's proprietary". The guide tells vendors to quote any such language, so ask for the exact clause.

Source: Software Acquisition Guide GOV.19.

## Smaller vendors: ask them to walk you through it

This is where you have leverage. A small vendor wants the deal, and has a harder time hiding behind a trust portal. It's also where the risk is: a small vendor is less likely to have anyone checking its work.

If they say the questions are too much work: the Software Acquisition Guide estimates a small supplier can answer its governance section in about 10 staff hours (Appendix F), and its fact sheet says anyone can use it, not only federal agencies.

### Walk me from a developer's change to a release we install

Why: this is the whole question. The rest are details. A vendor with a process describes it in specifics. One without describes people.

Good: named tools, the step where each one runs, and which failures stop a release. Then they show you one recent run.

Worry if: "QA tests it", "a senior developer reviews everything", "we're careful". Or developers can push straight to production.

Source: NIST SSDF PW.7, PW.8. Software Acquisition Guide DEV.26, DEV.28.

### What's your secure coding standard?

Why: a standard is what reviewers check against. Without one, review is opinion. NIST says code review is done "based on the organization's secure coding standards" (SSDF PW.7.2). No source tells them which one, so ask them to name theirs.

Good: a named document, theirs or a public one like SEI CERT or OWASP ASVS, and how it's enforced. A tool on every change beats a person when they remember.

Worry if: "best practices". Or "the OWASP Top 10", which is an awareness list, not a standard.

Source: NIST SSDF PW.5.1, PW.7.2. Software Acquisition Guide DEV.23.

### Who can override a failed check, and where is that recorded?

Why: every gate has an override. What matters is who can use it, how often it happens, and whether anyone can see that it did. A check anyone can skip on a deadline isn't a gate.

Good: named roles, a log, and a recent example.

Worry if: "developers can merge if they need to", with no record.

Source: Software Acquisition Guide DEV.16.01. CSA CAIQ CCC-08.

### How do you pick and update the libraries you use?

Why: most of the code in most products is someone else's. A vulnerable library in their product is a vulnerability in your network.

Good: a review before a library is first used, automated scanning in the build, a regular update schedule, and a way to find libraries nobody maintains anymore.

Worry if: "we update when there's a problem".

Source: Secure by Demand, Software supply chain. Software Acquisition Guide SC.04. CSA CAIQ TVM-06.

### How do you keep passwords and keys out of the code?

Why: a password or key written into the source ends up in every copy of the product, including yours, and in every backup of their code.

Good: a secrets manager, a scanner in the pipeline that blocks a commit with a secret in it, and a way to rotate one that leaks.

Worry if: they don't know.

Source: CISA Bad Practices #8.

### When a bug gets reported, what happens besides the fix?

Why: it shows whether they learn. The same bug fixed twice is a process failure.

Good: a test that fails if the bug comes back, and a look for the same mistake elsewhere in the code. With an example.

Worry if: the fix is the whole answer.

Source: Software Acquisition Guide DEV.28.05. NIST SSDF RV.3.3.

### If AI tools write or review your code, what's the policy?

Why: AI-written code is common now, and it needs the same gates as anyone else's. An AI reviewer can answer differently each time it's asked, so it can't be the gate.

Good: a written policy, an approved tool list, a way to know where AI-written code is, and the same automated checks on it as on everything else. Checks that give the same answer every run decide what ships.

Worry if: "our AI reviews every pull request" is the answer to how code gets checked.

Source: Software Acquisition Guide GOV.10, SC.01.04, SC.06. The "same answer every run" part is mine. No source asks it.

### How are releases signed, and how do I check one?

Why: so you know the update you install is the one they built, and nobody changed it on the way.

Good: hashes or signatures you can check yourself, with instructions.

Worry if: "you download it from our site".

Source: Software Acquisition Guide DEV.14.01, DEP.09. NIST SSDF PS.2.1.

### How do I report a vulnerability to you, and how will you tell me about one?

Why: other people find bugs in their product. A vendor that makes reporting hard finds out last, and so do you.

Good: a published contact or disclosure policy, and a notification process with a time frame.

Worry if: there's no contact besides sales.

Source: NIST SSDF RV.1.1, RV.1.3. Software Acquisition Guide VULN.03.

## Don't lean on these

- A signed CISA Secure Software Development Attestation form. It still exists, but OMB rescinded the memos that required it on 2026-01-23 ([M-26-05](https://www.whitehouse.gov/wp-content/uploads/2026/01/M-26-05-Adopting-a-Risk-based-Approach-to-Software-and-Hardware-Security.pdf)). Fine to read, not proof.
- The pledge alone. CISA says it "does not enforce nor verify adherence".
- A STAR Level 1 listing alone. It's the vendor grading itself.

## Hospitals

HHS's voluntary [cybersecurity performance goals](https://hhscyber.hhs.gov/cybersecurity-performance-goals.html) include identifying and mitigating risk from third-party products. They don't say how. This list is one way. CISA's Bad Practices are written for products used in critical infrastructure, and hospitals are critical infrastructure.

## Copy-paste version

For an RFP or a renewal. The reasons and what to look for are above.

From any vendor:

1. Provide your most recent SOC 2 Type 2 report covering the product we're buying.
2. Provide your completed CSA CAIQ, or a link to your current STAR Registry listing.
3. Provide a machine-readable SBOM for the current release, including transitive dependencies.
4. What's your policy for patching a known exploited vulnerability in a component? Give one recent example with dates.
5. How and when do you notify customers about vulnerabilities? Link to your past advisories.
6. Until what date will this product receive security updates?
7. For SaaS: what logs are in the base product, and how long are they kept?
8. For SaaS: what's your patch SLA, by severity?
9. If the product is written in C or C++: link to your memory safety roadmap.
10. Does the license permit us, or a third party we choose, to scan the delivered software? Quote any clause that restricts it.

From vendors who'll talk:

11. Walk us from a developer's change to a release we install. What runs automatically, and what blocks a release? Show us a recent run.
12. Name your secure coding standard, and say how it's enforced.
13. Who can override a failed check, and where is that recorded?
14. How do you choose, scan and update third-party libraries?
15. How do you keep secrets out of source code?
16. When a bug is reported, what do you do besides fix it?
17. What's your policy on AI-written or AI-reviewed code, and what automated checks apply to it?
18. How are releases signed, and how do we verify one?
19. How do we report a vulnerability to you?

## Sources

| Short name | Document | Version |
|---|---|---|
| Secure by Demand | CISA and FBI, [Secure by Demand Guide](https://www.cisa.gov/resources-tools/resources/secure-demand-guide) | August 2024 |
| Software Acquisition Guide | ICT SCRM Task Force (co-chaired by CISA), [Software Acquisition Guide for Government Enterprise Consumers](https://www.cisa.gov/resources-tools/resources/software-acquisition-guide-government-enterprise-consumers-software-assurance-cyber-supply-chain), with its spreadsheet and fact sheet | August 2024 |
| CISA Bad Practices | CISA and FBI, [Product Security Bad Practices](https://www.cisa.gov/resources-tools/resources/product-security-bad-practices) | v2.0, January 2025 |
| Shifting the Balance | CISA and partners, [Secure by Design](https://www.cisa.gov/resources-tools/resources/secure-by-design) | October 2023 |
| Pledge | CISA, [Secure by Design Pledge](https://www.cisa.gov/securebydesign/pledge) | read 2026-12-09 |
| AICPA SOC 2 | AICPA, 2017 Trust Services Criteria, CC8.1 | 2022 points of focus are current. A 2027 revision is in draft. |
| CSA CAIQ | Cloud Security Alliance, [CAIQ v4.1](https://cloudsecurityalliance.org/artifacts/star-level-1-security-questionnaire-caiq-v4-1) and the [STAR Registry](https://cloudsecurityalliance.org/star/registry) | v4.1.0, January 2026 |
| NIST SSDF | NIST, [SP 800-218, Secure Software Development Framework](https://csrc.nist.gov/pubs/sp/800/218/final) | v1.1, February 2022. v1.2 is a draft. |
| M-26-05 | OMB, [Adopting a Risk-based Approach to Software and Hardware Security](https://www.whitehouse.gov/wp-content/uploads/2026/01/M-26-05-Adopting-a-Risk-based-Approach-to-Software-and-Hardware-Security.pdf) | 2026-01-23 |

CSA's questionnaire text isn't copied here. Its license allows quoting with attribution, not redistribution, so this page cites control IDs and paraphrases.
