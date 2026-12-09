# Questions to ask your software vendors

For small IT teams buying software from vendors much bigger than they are. A tribe, a rural hospital, a casino: three people in IT, a contract on the table, and a sales team on the other side that has done this a thousand times.

Every question here comes from a public source: CISA, NIST, AICPA or the Cloud Security Alliance. The vendor can still refuse to answer. It has to do it in writing, to a question the federal government told you to ask.

Good answers don't make a vendor safe. They mean the vendor has a process. A bad bug can still ship.

Checked on 2026-12-09. The reading behind it, with page numbers, is in [`research/vendor-questions.md`](research/vendor-questions.md).

## How to use it

- Ask in writing. Answers on a call don't exist later.
- Ask before you sign, and again at renewal. That's when you have leverage. CISA's [Secure by Demand Guide](https://www.cisa.gov/resources-tools/resources/secure-demand-guide) splits it the same way: before you buy, in the contract, and after.
- Put the answers in the contract. An answer in a sales email isn't a promise. An answer attached to the contract is.
- Check what's public first. Some of this you can find yourself in an afternoon, and it tells you which questions to push on.
- Compare notes with other buyers. CISA tells IT leaders to "coordinate their requests" to vendors ([Shifting the Balance](https://www.cisa.gov/resources-tools/resources/secure-by-design), p. 34). A vendor that tells every small buyer something different gets caught when the buyers talk. An ISAC is a good place for that.
- A refusal is an answer. Write it down with the date.

## Check these yourself first

All public, no vendor contact needed ([Secure by Demand](https://www.cisa.gov/sites/default/files/2024-08/SecureByDemandGuide_080624_508c.pdf), p. 2).

| What | Where |
|---|---|
| Did they sign CISA's Secure by Design pledge? | [Signers list](https://www.cisa.gov/securebydesign/pledge/secure-design-pledge-signers). 403 companies on 2026-12-09. |
| Did they publish progress since? | [Progress reports](https://www.cisa.gov/securebydesign/pledge/progress-reports). Signers are supposed to report within a year. Most haven't. CISA doesn't verify either list. |
| Is there a completed security questionnaire? | [CSA STAR Registry](https://cloudsecurityalliance.org/star/registry). Public. Check the listing says Current, not Deprecated. Level 1 is the vendor's own word. Level 2 has an auditor behind it. |
| Do they take vulnerability reports? | Search for a vulnerability disclosure policy on their site. It should allow good-faith testing and promise no legal action. |
| Do their CVEs say what went wrong? | Look up their CVE records. Each should have a CWE, the kind of mistake. |
| Are SSO, MFA and logging in the base product? | Their pricing page and admin docs. If security is an upsell, that's an answer too. |

## Big vendors: ask for documents

They won't walk you through how they build software. They'll send paperwork. Ask for the right paperwork.

| Ask for | Source | What to look for |
|---|---|---|
| The SOC 2 Type 2 report for the product you're buying | AICPA SOC 2, Trust Services Criteria CC8.1 | Type 2, not Type 1. Type 2 tests that controls worked over a period, Type 1 only that they existed on one day. The period should end within the last year. Your product should be named in scope. Read the exceptions. It tells you their change control worked. It says nothing about what checks ran on the code. |
| Their CAIQ, or a link to their STAR listing | CSA CAIQ v4.1: AIS-04, AIS-05, AIS-07, CCC-02, CCC-08, TVM-06 | Yes, No or N/A answers about their development lifecycle, testing, fixing vulnerabilities and change control. Every answer is a claim you can ask to see. |
| A machine-readable SBOM covering every component, open source included | Secure by Demand; CISA Bad Practices #6; NIST SSDF PS.3.2 | A named format, for every release, including the dependencies of their dependencies. |
| How fast they patch a known exploited vulnerability in a component | CISA Bad Practices #5 | CISA says 30 days from when a fix exists. Get their policy in writing and one recent example with dates. |
| How you'll hear about vulnerabilities | Software Acquisition Guide VULN.03; NIST SSDF RV.1.3 | Before or after a patch exists, with workarounds and the root cause. Look at their past advisories. |
| How long the product gets security updates | CISA Bad Practices #13 | A date, stated at sale. Put it in the contract. |
| Logs kept at least six months at no extra charge, for SaaS | Secure by Demand; CISA Bad Practices #10 | Config changes, sign-ins and data access, in the base product. |
| A memory safety roadmap, if the product is written in C or C++ | CISA Bad Practices #1 | CISA asked for one by the end of 2025. That date has passed. |
| A patch SLA, for SaaS | Software Acquisition Guide DEP.04.04 | A number. "Timely" isn't one. |
| License terms that let you or someone you trust scan what they deliver | Software Acquisition Guide GOV.19 | The guide tells them to quote any language that forbids it. |

## Smaller vendors: ask them to walk you through it

This is where you have leverage. A small vendor wants the deal, and has a harder time hiding behind a trust portal.

| Ask | Source | A real answer includes |
|---|---|---|
| Walk me from a developer's change to a release we install. What runs automatically, and what blocks a release? | NIST SSDF PW.7, PW.8; Software Acquisition Guide DEV.26, DEV.28 | Named tools, when they run, and which failures stop the build. Then show me one recent run. |
| What's your secure coding standard? | NIST SSDF PW.5.1, PW.7.2; Software Acquisition Guide DEV.23 | A named document. "Best practices" isn't one, and neither is the OWASP Top 10, which is an awareness list. |
| Who can override a failed check, and where is that recorded? | Software Acquisition Guide DEV.16.01; CSA CAIQ CCC-08 | Named roles, a log, and a recent example. |
| How do you pick and update dependencies, and how do you find out one has a vulnerability? | Secure by Demand; Software Acquisition Guide SC.04; CSA CAIQ TVM-06 | A review before first use, automated scanning in the build, and an update schedule. |
| How do you keep passwords and keys out of the code? | CISA Bad Practices #8 | A secrets manager, and a scanner in the pipeline. |
| When a bug gets reported, do you add a test so it can't come back, and look for the same mistake elsewhere? | Software Acquisition Guide DEV.28.05; NIST SSDF RV.3.3 | Yes, with an example. |
| If AI tools write or review your code, what's the policy, and which checks give the same answer every time? | Software Acquisition Guide GOV.10, SC.01.04, SC.06 | A written policy and an approved tool list. The "same answer every time" part is mine. No source asks it, but it's what separates a gate from a suggestion. |
| How are releases signed, and how do I check one? | Software Acquisition Guide DEV.14.01, DEP.09; NIST SSDF PS.2.1 | Hashes or signatures you can check yourself. |
| How do I report a vulnerability to you, and how will you tell me about one? | NIST SSDF RV.1.1, RV.1.3; Software Acquisition Guide VULN.03 | A contact or disclosure policy, and a notification process with a time frame. |

If they say the questionnaire is too much work: the Software Acquisition Guide estimates a small supplier can answer its governance section in about 10 staff hours (Appendix F). Its fact sheet says anyone can use it, not only federal agencies.

## Weak answers

- "We do code review." Of what, by whom, against which standard, and what happens when it fails?
- "We follow best practices."
- "We're SOC 2 compliant," with no report behind it. Or a Type 1. Or a report that doesn't name your product.
- A STAR listing that's Deprecated, or a Level 1 self-assessment presented as an audit.
- "We signed the pledge," with no progress report.
- "Our AI reviews every pull request."
- "That's proprietary," to the question about scanning what they deliver.

One more: a signed CISA Secure Software Development Attestation form. It still exists, but OMB rescinded the memos that required it on 2026-01-23 ([M-26-05](https://www.whitehouse.gov/wp-content/uploads/2026/01/M-26-05-Adopting-a-Risk-based-Approach-to-Software-and-Hardware-Security.pdf)). Fine to read. Don't lean on it.

## Hospitals

HHS's voluntary [cybersecurity performance goals](https://hhscyber.hhs.gov/cybersecurity-performance-goals.html) include identifying and mitigating risk from third-party products. They don't say how. This list is one way. CISA's Bad Practices are written for products used in critical infrastructure, and hospitals are critical infrastructure.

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
