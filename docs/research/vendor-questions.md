# Questions a small buyer can put to a software vendor

Question: what can a small IT team demand from a software vendor, including a very large one, about how the vendor's code gets built, checked and patched, and how does the team check the answer? Which questions have a public, authoritative source behind them?

Checked on 2026-12-09.

There's more to stand on than I expected. CISA's Secure by Demand Guide is a short list of questions written for customers, and its companion, the ICT SCRM Task Force's Software Acquisition Guide, has 77 control questions with a skip logic built for procurement. CISA's Bad Practices list adds the only hard numbers: patch a known exploited vulnerability within 30 days, logs for at least six months, CVEs with a CWE for anything CVSS 7.0 and up. The weak spot is everything a vendor hands over as proof. A SOC 2 report tests change control, not coding. A CAIQ is a self-assessment unless it's Level 2. The pledge is voluntary and CISA says outright it doesn't verify it. And the federal attestation regime that much of this leaned on was rescinded on 2026-01-23. None of these sources names a secure coding standard. They all say "follow one" and leave the vendor to name it.

Every claim below links to its source and section. Anything I couldn't read at the publisher says "Unverified" and why.

## Sources

Page numbers are the printed page unless I say PDF page. In the Software Acquisition Guide, printed page = PDF page minus 4.

| ID | Source | Version, date | URL | Notes |
|---|---|---|---|---|
| SBD | CISA and FBI, Secure by Demand Guide: How Software Customers Can Drive a Secure Technology Ecosystem | "As of August 2024", PDF created 2024-08-06 | [page](https://www.cisa.gov/resources-tools/resources/secure-demand-guide), [PDF](https://www.cisa.gov/sites/default/files/2024-08/SecureByDemandGuide_080624_508c.pdf) | 4 pages. Live, no archive banner. Questions on pp. 2-3. |
| SAG | ICT SCRM Task Force, Software Acquisition Guide for Government Enterprise Consumers: Software Assurance in the C-SCRM Lifecycle | "Publication: August 2024", CISA page publish date 2024-08-01 | [page](https://www.cisa.gov/resources-tools/resources/software-acquisition-guide-government-enterprise-consumers-software-assurance-cyber-supply-chain), [PDF](https://www.cisa.gov/sites/default/files/2024-07/PDM24050%20Software%20Acquisition%20Guide%20for%20Government%20Enterprise%20ConsumersV2_508c.pdf) | 61 PDF pages. Live. Not an ESF document: the foreword says the Task Force is a public-private body co-chaired by CISA. |
| SAG-XLS | SAG companion spreadsheet | file name says "Final- 20240710_v19" | [XLSX](https://www.cisa.gov/sites/default/files/2024-08/PDM24064%20Software%20Acquisition%20Guide%20for%20Government%20Enterprise%20Consumers%20Final-%2020240710_v19.xlsx) | Tabs: Instructions and Summary, Governance, Supply Chain, Secure Development, Secure Deployment, Vulnerability. |
| SAG-FS | SAG Fact Sheet | "As of September 2024" | [PDF](https://www.cisa.gov/sites/default/files/2024-10/ICT%20SCRM%20Task%20Force%20Software%20Acquisition%20Guide%20Fact%20Sheet%20(508).pdf) | FAQ format. |
| SAG-WT | SAG Supplier Response Web Tool | undated | [tool](https://www.cisa.gov/software-acquisition-guide/tool) | Linked from the SAG page. I didn't compare its questions to the PDF. |
| PLEDGE | CISA Secure by Design Pledge | page read 2026-12-09 | [pledge](https://www.cisa.gov/securebydesign/pledge), [signers](https://www.cisa.gov/securebydesign/pledge/secure-design-pledge-signers), [progress reports](https://www.cisa.gov/securebydesign/pledge/progress-reports) | Live. Signers page says "403 Companies". |
| BAD | CISA and FBI, Product Security Bad Practices | v2.0, January 2025, revision date 2025-01-17 | [page](https://www.cisa.gov/resources-tools/resources/product-security-bad-practices), [PDF](https://www.cisa.gov/sites/default/files/2025-01/joint-guidance-product-security-bad-practices-508c_0.pdf) | Read from the HTML page. 13 numbered bad practices. v1.0 was October 2024. |
| STB | CISA and partners, Shifting the Balance of Cybersecurity Risk: Principles and Approaches for Secure by Design Software | revision date 2023-10-25 | [page](https://www.cisa.gov/resources-tools/resources/secure-by-design), [PDF](https://www.cisa.gov/sites/default/files/2023-10/SecureByDesign_1025_508c.pdf) | Cited for small organizations and buyers working together. |
| TSC | AICPA, 2017 Trust Services Criteria (TSP Section 100) | "Includes March 2020 updates" | [archived PDF, 2023-09-05 snapshot](https://web.archive.org/web/20230905175109/https://us.aicpa.org/content/dam/aicpa/interestareas/frc/assuranceadvisoryservices/downloadabledocuments/trust-services-criteria-2020.pdf) | The current edition, "With Revised Points of Focus, 2022", is on [aicpa-cima.com](https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022) (posted 2023-09-30) behind a free login. I didn't make an account. |
| TSC-ED | AICPA, Proposed 2027 SOC 2 Trust Services Criteria and Description Criteria (exposure drafts) | download page dated 2026-11-16; press release 2026-10-28 | [downloads](https://www.aicpa-cima.com/resources/download/aicpa-exposure-drafts-proposed-2027-soc-2-trust-services-criteria-and-description-criteria), [press release](https://www.aicpa-cima.com/news/article/aicpa-proposes-update-of-soc-2-r-trust-services-criteria-to-enhance-the-relevance-usability-and-value-of-cpas-reports) | Drafts behind a free login. Not read. |
| SOC | AICPA SOC 2 and SOC 1 pages | archived 2022-01-17 and 2022-12-17 | [SOC 2](https://web.archive.org/web/20220117092350/https://us.aicpa.org/interestareas/frc/assuranceadvisoryservices/aicpasoc2report), [SOC 1](https://web.archive.org/web/20221217220922/https://us.aicpa.org/interestareas/frc/assuranceadvisoryservices/aicpasoc1report) | The old aicpa.org pages now redirect to a [landing page](https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services) that doesn't define the types. Archived copies used. |
| CAIQ | CSA, STAR Level 1 Security Questionnaire (CAIQ v4.1.0), CCM spec 4.1.1 | released 2026-01-27; file generated 2026-10-02 | [artifact page](https://cloudsecurityalliance.org/artifacts/star-level-1-security-questionnaire-caiq-v4-1), [CCM and CAIQ v4.1](https://cloudsecurityalliance.org/artifacts/cloud-controls-matrix-v4-1) | XLSX downloaded without an account. 283 questions, 17 domains. |
| CSA-TL | CSA, CCM v4.1 Transition Timeline | 2026-02-19 | [blog](https://cloudsecurityalliance.org/blog/2026/02/19/ccm-v4-1-transition-timeline) | CSA's own page, cited only for CSA's own dates. |
| STAR | CSA STAR Registry and About STAR | read 2026-12-09 | [registry](https://cloudsecurityalliance.org/star/registry), [about](https://cloudsecurityalliance.org/star/about-star) | Public and searchable, no login. |
| SSDF | NIST SP 800-218, SSDF Version 1.1 | final, February 2022 (02/03/22) | [CSRC](https://csrc.nist.gov/pubs/sp/800/218/final), [PDF](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf) | Still the current final. Practice IDs from Table 1. |
| SSDF12 | NIST SP 800-218 Rev. 1 ipd, SSDF Version 1.2 | initial public draft, 2025-12-17; comments closed 2026-01-30 | [CSRC](https://csrc.nist.gov/pubs/sp/800/218/r1/ipd), [PDF](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218r1.ipd.pdf) | Draft. No final on CSRC: `/pubs/sp/800/218/r1/final` returned 404 today. |
| M2605 | OMB M-26-05, Adopting a Risk-based Approach to Software and Hardware Security | 2026-01-23 | [PDF](https://www.whitehouse.gov/wp-content/uploads/2026/01/M-26-05-Adopting-a-Risk-based-Approach-to-Software-and-Hardware-Security.pdf), [OMB memoranda list](https://www.whitehouse.gov/omb/information-resources/guidance/memoranda/) | 2 pages. Rescinds M-22-18 and M-23-16. |
| EO14306 | Executive Order 14306 | signed 2025-06-06, 90 FR 24723, 2025-06-11 | [Federal Register](https://www.federalregister.gov/documents/2025/06/11/2025-10804/sustaining-select-efforts-to-strengthen-the-nations-cybersecurity-and-amending-executive-order-13694) | Amends EO 14144 (signed 2025-01-16, [90 FR 6755](https://www.federalregister.gov/documents/2025/01/17/2025-01470/strengthening-and-promoting-innovation-in-the-nations-cybersecurity)). |
| ATTEST | CISA Secure Software Development Attestation Form pages | form page revision date 2024-05-14, read 2026-12-09 | [landing](https://www.cisa.gov/secure-software-attestation-form), [form](https://www.cisa.gov/resources-tools/resources/secure-software-development-attestation-form) | Landing page carries CISA's "Archived Content" banner. |
| HPH-CPG | HHS, Healthcare and Public Health Sector-Specific Cybersecurity Performance Goals | PDF created 2024-01-17 (metadata) | [page](https://hhscyber.hhs.gov/cybersecurity-performance-goals.html), [PDF](https://hhscyber.hhs.gov/Documents/cybersecurity-performance-goals.pdf) | Voluntary. |
| HICP | HHS 405(d), HICP Technical Volume 1: Cybersecurity Practices for Small Healthcare Organizations | 2023 Edition | [PDF](https://hhscyber.hhs.gov/Documents/HICP/tech-vol1-508.pdf) | 405d.hhs.gov now redirects to hhscyber.hhs.gov. |

## 1. Secure by Demand Guide

This is the backbone. Four pages, written for buyers, and it says the questions "can use as a starting point" (SBD p. 1). It splits the buying cycle into before, during (contract language) and after procurement (SBD p. 1).

Its framing is the most useful sentence for a small buyer: due diligence usually checks the vendor's enterprise security through compliance standards, and "relatively few focus on product security" (SBD p. 1). That's the gap a SOC 2 report leaves.

The questions, grouped as SBD groups them (pp. 2-3), paraphrased:

General
- Has the manufacturer taken CISA's Secure by Design Pledge, and what progress reports has it published?
- How does it make security patches easy to install? Does it support patches widely and offer automatic updates?

Authentication
- Standards-based SSO at no extra cost?
- If it handles authentication, is MFA or passkeys on by default and free?
- Has it eliminated default passwords, and if not, is it working on it?

Eliminating classes of vulnerability
- Which classes of vulnerability has it systematically addressed?
- For the rest, is there a roadmap? It names four tactics as signs of a healthy process: parameterized queries, web templates with built-in XSS protection, moving to memory-safe languages, and secure-by-default building blocks for developers.

Evidence of intrusions
- Security logs in the baseline product. For cloud and SaaS, kept "for at least six months at no additional charge", covering config changes, identity and network flows, and data access (p. 3).

Software supply chain security
- An SBOM in a standard machine-readable format, covering all third-party and open source components?
- How does it vet open source it pulls in and contribute back? Is there a process, such as an open source program office?

Vulnerability disclosure and reporting
- Accurate CWE and CPE fields in every CVE record for its products?
- A published vulnerability disclosure policy that authorizes public testing?

SBD also splits evidence into two lists (p. 2). Artifacts to collect from the vendor: an SBOM and roadmaps for eliminating vulnerability classes, such as a memory safety roadmap. Artifacts to collect yourself: whether SSO and logging are in the base product, whether there's a public VDP page, whether the vendor files timely and correct CVE records, and whether it signed the pledge and published progress. The second list costs a small team nothing but time.

It also says the questions work with resellers and service providers, not only manufacturers (p. 1), and points buyers to their regional Cybersecurity Advisor (p. 4).

## 2. Software Acquisition Guide

Bigger and federal-flavored, but the fact sheet says anyone can use it: "The Software Acquisition Guide and the companion spreadsheet can be used by anyone interested in reducing risks in their software supply chains" (SAG-FS, FAQ 6).

Structure (SAG p. 7): 19 governance controls, 8 supply chain, 30 secure development, 12 secure deployment, 8 vulnerability management. Each CONTROL question takes Yes, No, N/A or Partial. A Yes means no TASK answers are needed, and the vendor "understand[s] there may be a requirement to produce supporting documentation" (p. 8). A Partial means answering each TASK (p. 8). Suppliers "should be prepared to attach supporting documents" (p. 7). That last part matters: every Yes is a claim the buyer can ask to see.

The governance section (pp. 10-13) is a skip list. A Yes to a GOV control lets the vendor skip named controls later. GOV.01 is the big one: a signed CISA attestation form with no POA&M skips 25 controls (p. 7, p. 10). See section 7 for why that's weaker now.

Controls a small buyer can use as written:

- GOV.19: do the license terms let you, or a trusted third party, scan the delivered software for provenance and security? If not, "provide any restrictive language that prohibit such scanning" (p. 13).
- GOV.10 and SC.06: policies on open source, AI-generated code and AI-powered toolchains. SC.06's tasks ask about reviewing AI-generated code, a risk assessment, license checks, an approved tool list, automated tooling to find where AI code is used, and data leakage reviews (pp. 12, 16).
- SC.01.04: does the product include AI-generated source code or libraries (p. 14)?
- SC.02: a validated SBOM in an NTIA or CISA format for every release, published somewhere accessible, with an attestation that it's complete (p. 14).
- SC.04: open source governance, including a review before first use and a process to find abandoned libraries (p. 15).
- DEV.13.02 and 13.03: commit signing, and code owners approving changes by others (p. 24).
- DEV.14.01: hashes for release files posted on a secured site (p. 24).
- DEV.16.01: record the response to each risk, "the rationale for any approved exceptions" included (p. 25).
- DEV.23: secure coding practices for the languages used, with tasks for input validation, output encoding, unsafe functions, error handling, logging, linters and formatters, and checks for language-specific weaknesses (p. 27).
- DEV.25.03: the "clean build", compiler warnings treated as errors unless shown to be false positives (p. 28).
- DEV.26: written policy on when code gets human review, tool analysis or testing. Tasks include review against "the organization's secure coding standards", static analysis with a human reviewing the findings, expert review for backdoors, automated checks on every check-in, and recording every issue in a tracker (pp. 28-29).
- DEV.28: functional and dynamic testing, including tests for previously reported vulnerabilities so they don't come back, fuzzing, continuous automated analysis for all supported releases, and pen testing for high-risk scenarios (p. 29).
- DEP.04.04: for SaaS, a documented SLA for patch application (p. 32).
- DEP.09: signed binary packages (p. 34).
- DEP.10.01: for SaaS, an independent examination "such as against the ... SOC 2 Trust Services Criteria" (p. 34).
- VULN.03: is the customer told before a patch exists or only when it ships, with mitigation options, a CWE root cause, and a machine-readable advisory such as CSAF (p. 37)?

On burden: "a small supplier with a small number of parties contributing to the SDLC process and a small software product could answer the entire set of Governance questions within 10 staff hours" (Appendix F, p. F1). That's useful when a small vendor says the questionnaire is too much.

There's also the web tool (SAG-WT), which asks only the questions that apply based on earlier answers and exports a summary. I didn't test it.

## 3. Secure by Design pledge and Bad Practices

### The pledge

The page says it plainly: "This pledge is voluntary and not legally binding." And at the bottom: "CISA does not enforce nor verify adherence to the pledge." The progress reports page repeats that and adds that a listing isn't CISA attesting to any product's security.

Signers make a good-faith effort toward seven goals over the following year, and should publicly document measurable progress "within one year of signing" (PLEDGE, Overview). The seven goals, paraphrased:

1. MFA: measurably increase MFA use across products.
2. Default passwords: measurably reduce them.
3. Reducing entire classes of vulnerability: measurable reduction in one or more classes. Examples include a published memory safety roadmap.
4. Security patches: measurably increase customer patch installation.
5. Vulnerability disclosure policy: publish one that authorizes public testing, promises no legal action for good-faith research, and allows public disclosure.
6. CVEs: accurate CWE and CPE fields in every CVE record, and timely CVEs for at least all critical or high impact vulnerabilities that need customer action or are actively exploited.
7. Evidence of intrusions: measurably improve customers' ability to gather evidence, with logs in the baseline product.

Counts on 2026-12-09: the signers page says 403 companies. The progress reports page lists 91 linked reports from about 60 companies. That's my count from the page HTML, and some links are signing announcements rather than progress reports. So most signers have nothing on CISA's progress page. A buyer can check both pages in a minute.

### Product Security Bad Practices

Voluntary, aimed at manufacturers, and "imposes no requirement" (BAD, Overview). It's still the best source of specific asks, because it's the only one here with numbers. Each item is framed for products "used in service of critical infrastructure or NCFs". Hospitals are in that scope as critical infrastructure. Whether a given casino or tribal government system counts is a judgment call the document doesn't make.

The ones a buyer can turn into questions:

- #1 Memory safety: no new product lines in memory-unsafe languages where alternatives exist, and for existing products "publish a memory safety roadmap by the end of 2025". That date has passed. Ask for the roadmap.
- #4 Default passwords: none in the product.
- #5 Known exploited vulnerabilities: don't ship with a KEV in a component. When a new KEV hits the product, patch at no cost "no longer than 30 days from the date of which a patch for the component containing the KEV is made available". If it's not exploitable, say so publicly, ideally as VEX.
- #6 Open source: don't ship with critical (CVSS 9.0+) vulnerabilities in open source components, keep a machine-readable SBOM and give it to customers.
- #8 No hardcoded secrets, and scanning for them in development.
- #9 MFA in the baseline product, on by default for admins, phishing-resistant supported.
- #10 Logs in the baseline product, kept at least 6 months for cloud and SaaS at no extra charge.
- #11 CVEs: timely for all critical or high (CVSS 7.0+) vulnerabilities, with a CWE in every record.
- #12 A public VDP that covers the product.
- #13 For on-prem products, state the support period at the time of sale and ship security updates through all of it.

## 4. SOC 2

Type 1 and Type 2, from AICPA's own pages (archived copies, see Sources). The SOC 2 page says there are two types, "Similar to a SOC 1 report": Type 2 covers the description and "the suitability of the design and operating effectiveness of controls", Type 1 only "the suitability of the design of controls". The SOC 1 page adds the time element: Type 2 is "throughout a specified period", Type 1 "as of a specified date". The SOC 2 page also says use of the reports is restricted. SOC 3 is AICPA's general-use report (SOC landing page).

CC8.1, from the March 2020 text (TSC, PDF p. 37): "The entity authorizes, designs, develops or acquires, configures, documents, tests, approves, and implements changes to infrastructure, data, software, and procedures to meet its objectives." The points of focus under it are process statements: authorize, design, document, track, test, approve, deploy, plus a process for emergency changes (PDF pp. 38-39).

Points of focus aren't requirements. "Use of the trust services criteria does not require an assessment of whether each point of focus is addressed" (TSC para .04, PDF p. 4).

Does any criterion require a named secure coding standard? Not in the 2020 text. The word "coding" doesn't appear anywhere in it, and neither does OWASP, SSDF or 800-218. The 2022 revised points of focus might mention secure development. I couldn't read them, see Unverified. Even if they do, points of focus aren't required.

So a clean SOC 2 Type 2 says change control worked over the period. It doesn't say what checks ran on the code. SBD p. 1 makes the same point in general terms.

Revision status: the 2017 TSC with 2022 points of focus is still current. AICPA's press release of 2026-10-28 says comments on the proposed 2027 TSC are open "through Jan. 15, 2027", and "If approved next year", it "would be effective for engagements beginning on or after Dec. 31, 2027, with early adoption permitted" (TSC-ED). It's a draft. The release says the changes include consolidating, removing and adding criteria, plus new AI points of focus. I couldn't read the draft PDFs.

Bridge letters: I found no AICPA definition. Unverified.

## 5. CSA CAIQ and the STAR Registry

Current version is CAIQ v4.1.0 on CCM spec 4.1.1, released 2026-01-27 (CAIQ). It has 283 questions across 17 domains (CAIQ Introduction tab). The CCM v4.1 page says 207 controls. The CCM home page still says 197. CSA disagrees with itself there.

The Application & Interface Security questions, paraphrased (CAIQ, rows AIS-01.1 to AIS-08.2):

| ID | CCM control title | Question, paraphrased |
|---|---|---|
| AIS-01.1, 01.2 | Application and Interface Security Policy and Procedures | App security policies exist and are reviewed at least yearly or on significant change. |
| AIS-02.1 | Application Security Baseline Requirements | Baseline requirements for securing applications are set and kept. |
| AIS-03.1 | Application Security Metrics | Technical and operational metrics are defined and used. |
| AIS-04.1 | Secure Application Development Lifecycle | A secure SDLC is defined and implemented from requirements through operation. |
| AIS-05.1, 05.2 | Application Security Testing | A testing strategy sets acceptance criteria for new systems, upgrades and versions; testing is automated where possible. |
| AIS-06.1, 06.2 | Secure Application Deployment | Deployment is secure and standardized; deployment is automated where possible. |
| AIS-07.1, 07.2 | Application Vulnerability Remediation | Vulnerabilities are fixed through a defined process; remediation is automated where possible. |
| AIS-08.1, 08.2 | API Security | APIs are secured; reviewed at least yearly. |

AIS doesn't cover change control or patch timing. Those live elsewhere: CCC-02.1 (change control with testing and release standards), CCC-08.1 (exceptions, emergencies included), CCC-09.1 (rollback), TVM-06.1 (updates for third-party and open source libraries), TVM-07.1 (independent pen testing), TVM-09.1 (risk-based remediation), TVM-11.1 (tracking and reporting remediation, with stakeholder notification).

None of these sets a timeline or names a coding standard. Each asks whether a process exists.

The answers are Yes, No or N/A, with an optional implementation description (CAIQ Introduction). Level 1 is a self-assessment: "A published CAIQ documents your security controls ... without a third-party audit" (STAR, About). Level 2 is either an attestation built on SOC 2 or a certification built on ISO/IEC 27001, plus the CCM (STAR, About).

The registry is public and searchable at <https://cloudsecurityalliance.org/star/registry>. On 2026-12-09 it showed 3,063 organizations, 2,947 at Level 1 and 421 at Level 2. Each listing shows a status: Current, Expiring Soon or Deprecated. Check the status and the date before trusting a listing.

Transition: CSA accepts both v4.0 and v4.1 submissions until December 2027, and v4.0.x is withdrawn in January 2028 (CSA-TL). An older v4.0 answer set is fine for now.

License for quoting: the CAIQ's notice allows personal, informational, non-commercial use, no modification, no redistribution, and quoting portions "as permitted by the Fair Use provisions of the United States Copyright Act" with attribution to "Cloud Security Alliance Consensus Assessments Initiative Questionnaire Version 4.1.0" (CAIQ, Introduction tab, row 46). The CCM page says no license is needed for internal use, and one is needed to customize it or use it commercially (CCM home, "Licensing the CCM"). So: cite IDs, quote a line with attribution, don't copy the questionnaire into the repo.

## 6. NIST SSDF

SP 800-218 v1.1 (February 2022) is the current final. It names software acquirers as its second audience, "both federal agencies and other organizations" (SSDF, Audience). The practices a buyer's questions map to, from Table 1, paraphrased:

| ID | What it asks of the producer |
|---|---|
| PO.1.3 | Communicate security requirements to third parties supplying components. |
| PO.3 | Use and secure toolchains, including security tools. |
| PO.4.1, 4.2 | Define criteria for security checks and track them; gather and keep the evidence. |
| PS.2.1 | Make integrity verification information available to acquirers. |
| PS.3.1, 3.2 | Archive each release; collect and share provenance data, for example an SBOM. |
| PW.4.4 | Verify third-party and open source components meet requirements over their life cycle. |
| PW.5.1 | Follow secure coding practices appropriate to the languages and environment. |
| PW.6.1, 6.2 | Use compiler and build features that improve executable security, and approved configurations. |
| PW.7.1, 7.2 | Decide on code review, code analysis or both; perform it "based on the organization's secure coding standards" and record every issue in the tracker. |
| PW.8.1, 8.2 | Decide on executable testing; do it, document it, record every issue. |
| PW.9.1, 9.2 | Secure default settings, documented for admins. |
| RV.1.1 | Gather vulnerability reports from acquirers, users and public sources, and investigate credible ones. |
| RV.1.3 | Have a vulnerability disclosure and remediation policy. |
| RV.2.1, 2.2 | Analyze each vulnerability's risk and respond. |
| RV.3.3 | Look for similar vulnerabilities to eradicate a class. |

PW.7.2 is the closest any source gets to requiring a coding standard, and it points at "the organization's" own. NIST also says the SSDF is "not to create a checklist to follow" ([SSDF project page](https://csrc.nist.gov/Projects/ssdf), SSDF Use).

Rev. 1 status: SP 800-218r1 ipd, "SSDF Version 1.2", is an initial public draft dated 2025-12-17. Comments closed 2026-01-30 (SSDF12 CSRC page). It says it responds to EO 14306 (SSDF12, PDF p. 6). Its change log adds two practices, PO.6 (continuous process improvement) and PS.4 (robust and reliable updates, "preferably allowing customers to control any updates"), and keeps the existing IDs (SSDF12, Appendix B). EO 14306 told NIST to publish a final "Within 120 days of publishing the preliminary update" (EO14306, Sec. 2(b)). CSRC shows no final today. Cite v1.1 IDs. They carry over into the draft.

## 7. The attestation form, M-22-18 and M-23-16

Both memos are rescinded. OMB M-26-05, dated 2026-01-23: "OMB Memoranda M-22-18 and M-23-16, a companion policy, are hereby rescinded." It calls M-22-18 "unproven and burdensome software accounting processes that prioritized compliance over genuine security investments" (M2605, p. 1).

What's left for federal agencies (M2605, pp. 1-2): keep a software and hardware inventory, set risk-based assurance policies, and optionally use the M-22-18 resources, the attestation form included. Agencies "may also choose to adopt contractual terms that require a software producer to provide a current software bill of materials (SBOM) upon request". It points to SP 800-218 and CISA's 2025 draft SBOM minimum elements.

Before that, EO 14306 (2025-06-06) struck sections 2(a) and 2(b) of EO 14144 (EO14306, Sec. 1(a)). In EO 14144, 2(b)(i) was the order to recommend FAR contract language requiring vendors to submit machine-readable attestations, supporting artifacts and their federal customer lists to CISA's repository. EO 14306 replaced it with NIST tasks: an SSDF consortium, an SP 800-53 patching update, and a preliminary SSDF update (EO14306, Sec. 2(b)).

CISA's attestation landing page now carries an "Archived Content" banner. The form's own page (revision date 2024-05-14) has a note citing M-26-05 that agencies "may choose" to use the form (ATTEST). The repository host, softwaresecurity.cisa.gov, didn't resolve for me today.

What this means for a small non-federal buyer: the form still exists and a vendor may still have one signed. It's no longer required of anyone by OMB. Don't build a question around it. SAG's GOV.01 skip logic, and its references to M-22-18 in GOV.08 and the Vulnerability Management intro (pp. 11, 36), predate the rescission. The questions still read fine. The skip logic leans on a form nobody has to sign.

## 8. Small buyers, and buyers working together

Only what the sources say:

- STB p. 13: small and medium organizations "are generally unable" to research, fund, staff and run the extra security products that insecure defaults push onto customers. It concludes the industry "needs more secure products, not more security products".
- STB p. 34, Recommendations for Customers: IT leaders "should collaborate with their industry peers" on which products embody secure by design, and "coordinate their requests" to manufacturers. SAG p. 6 repeats this as CISA calling on leaders to "rally around" such products.
- SAG-FS FAQ 6: non-federal buyers can use the guide and spreadsheet for source selection.
- SAG foreword: the ICT SCRM Task Force's remit includes supply chain risk for state, local, tribal and territorial governments. That's about the Task Force, not a special provision for SLTT buyers.
- SAG Appendix F: a small supplier can answer the governance questions in about 10 staff hours.
- SBD p. 1: the questions also work with resellers and service providers.
- HPH-CPG: the "Third Party Incident Reporting" enhanced goal maps to HICP sub-practice 8.M.C, "Information Sharing and ISACs/ISAOs". That's the only place an ISAC shows up in connection with vendors.

None of them says anything about collective procurement or sharing a vendor's answers between buyers. Coordinating requests (STB) is as close as it gets.

## 9. Hospitals: HHS

HHS gives healthcare buyers goals, not a vendor question list.

- HPH-CPG Essential goal "Vendor/Supplier Cybersecurity Requirements": "Identify, assess, and mitigate risks associated with third party products and services", mapped to CSF ID.SC-3 (contracts with suppliers) and HICP 10.M.B. Enhanced goals add "Third Party Vulnerability Disclosure" and "Third Party Incident Reporting". The CPGs are voluntary.
- HICP Technical Volume 1, "How Do I Select a Vendor?" (pp. 4-6): written for small organizations picking a managed IT provider. It says to put questions in the RFI "requesting documentation on the vendor's cybersecurity program", and to monitor vendors by asking for documents including "third-party security evaluations, and risk assessments", scaled to risk.

Nothing in either asks about how the vendor builds or tests code. For that, a hospital uses the same sources as everyone else.

## Unverified

- The 2022 revised points of focus. Behind a free AICPA login I didn't create. I don't know whether they mention secure development under CC8.1 or elsewhere. The CC8.1 criterion wording is checked against the March 2020 edition only, via web.archive.org, because the aicpa.org PDF URL now 404s. A search result quotes AICPA saying the 2022 changes don't alter the criteria. I didn't see that at the source.
- SOC 2 Type 1 and Type 2 definitions come from archived aicpa.org pages (2022 snapshots). The current aicpa-cima.com pages I reached didn't define them.
- Bridge letters. No AICPA definition found. Every page I found was an auditor or vendor blog.
- The proposed 2027 TSC text. Behind the same login. I can't say what happens to CC8.1 or whether any criterion names a coding standard.
- That SOC 2 reports are usually shared only under an NDA. AICPA says use is restricted. The NDA part is my inference.
- Whether CAIQ AIS IDs and wording changed between v4.0.x and v4.1. I read only v4.1, not CSA's change analysis.
- Whether CISA's software attestation repository still exists. The host didn't resolve on 2026-12-09.
- The progress report count (about 60 companies, 91 links). My count from the page HTML.
- Whether NIST published SSDF 1.2 final anywhere other than CSRC. CSRC shows only the draft.
- The SAG web tool's questions against the PDF. Not compared.
- CISA's January 2025 Secure by Demand guide for operational technology. Not read.
- FAR rules on software attestation. Not checked.
- The HPH CPG date is from the PDF's metadata, not printed text.

## Answer

A small buyer can ask a lot, and the sources back nearly all of it. What the sources don't give is bargaining power. Every document here is voluntary for the vendor. The pressure comes from the fact that the questions come from CISA, NIST, AICPA and CSA, so "we don't answer that" is a choice the vendor has to make out loud.

None of these sources requires a named secure coding standard: TSC, CAIQ, SAG DEV.23 and SSDF PW.5.1 all say follow one. So always ask the vendor to name theirs.

### Big vendors: documents

| Ask for | Source | How to check it |
|---|---|---|
| A SOC 2 Type 2 report whose system description covers the product you're buying, and the period it covers | SOC; TSC CC8.1; SAG DEP.10.01 | Type 2, not Type 1. Period end within the last year. Product named in scope. Read the exceptions. It tells you change control worked, not what ran on the code (SBD p. 1). |
| A CAIQ, or its STAR Registry listing | CAIQ AIS-04, AIS-05, AIS-07, CCC-02, CCC-08, TVM-06, TVM-09; STAR | Search the registry first. Check the status says Current. Level 1 is the vendor's own word. Level 2 has an auditor behind it. |
| Pledge status and progress reports | SBD General; PLEDGE | Check the signers page and progress page yourself. CISA doesn't verify either. |
| A machine-readable SBOM covering all components, open source included | SBD Supply Chain; SAG GOV.09, SC.02; BAD #6; SSDF PS.3.2; M2605 | Format named, every release, includes transitive dependencies. |
| How fast a KEV in a component gets patched | BAD #5 (30 days) | Ask for the policy in writing and one recent example with dates. |
| How customers hear about vulnerabilities: before or after a patch, with mitigations, CWE, CSAF | SAG VULN.03; SSDF RV.1.3 | Look at their past advisories. |
| CVE records with CWE (and CPE) for critical and high issues | SBD Vulnerability Disclosure; BAD #11; PLEDGE goal 6 | Pull their public CVE records and look for the CWE field. |
| A public VDP that covers the product | SBD; BAD #12; PLEDGE goal 5 | Find the page. Check it authorizes testing and promises no legal action. |
| The support period, stated at sale | BAD #13 | Get it in the contract or quote. |
| A memory safety roadmap, if the product is in C or C++ | BAD #1; SBD Eliminating Classes | It was due by end of 2025. |
| No default passwords; MFA and SSO in the base product at no extra cost | SBD Authentication; BAD #4, #9 | Check the product's own setup docs. |
| Logs in the base product, kept 6 months for SaaS at no extra cost | SBD Evidence of Intrusions; BAD #10 | Check the pricing page and the admin docs. |
| For SaaS, a documented patch SLA | SAG DEP.04.04 | It should be a number. |
| License terms that let you or a trusted third party scan what they deliver | SAG GOV.19 | Read the license. GOV.19 asks them to quote any restrictive language. |

### Smaller vendors: walk me through it

| Ask | Source | What a real answer includes |
|---|---|---|
| Walk me from a developer's commit to a release we install. What runs automatically, and what blocks a release? | SSDF PO.4, PW.7, PW.8; SAG DEV.26, DEV.28; CAIQ AIS-05 | Named tools, when they run, and which failures stop the build. Then show one recent run. SAG p. 8 says a Yes may need supporting documentation. |
| What's your secure coding standard, by name? | SSDF PW.5.1, PW.7.2; SAG DEV.23, DEV.26.03 | A named document. "We follow best practices" isn't one. |
| Who can override a failed check, and where's that recorded? | SAG DEV.09, DEV.16.01, DEV.26.11; CAIQ CCC-08; TSC CC8.1 emergency-change point of focus | Named roles, a log, and a recent example. |
| Are compiler warnings errors? Is the build environment separate and locked down? | SAG DEV.25.03, DEV.25.04, DEV.11; SSDF PW.6, PO.5 | Yes, with the config. |
| How are releases signed, and how do I verify one? | SAG DEV.14.01, DEP.08, DEP.09; SSDF PS.2.1 | Hashes or signatures you can check yourself. |
| How do you pick and update dependencies, and how do you find out one has a CVE? | SBD Supply Chain; SAG SC.04, DEV.21, DEV.22; BAD #6; CAIQ TVM-06 | A review before first use, automated scanning in the build, an update cadence. |
| How do you keep secrets out of the code? | BAD #8 | A secret manager and a scanner in the pipeline. |
| When a bug is reported, do you add a test so it can't come back, and look for the same mistake elsewhere? | SAG DEV.28.05, DEV.26.10; SSDF RV.3.3 | Yes, with an example. |
| If AI tools write or review code, what's the policy, which tools are approved, and how do you know where AI code is? | SAG GOV.10, SC.01.04, SC.06 | A written policy and an approved tool list (SC.06.06). Asking which checks give the same answer on every run is my addition. No source asks it, but it's the follow-up that separates a gate from a suggestion. |
| How do people report vulnerabilities to you, and how will you tell us? | SSDF RV.1.1, RV.1.3; SAG VULN.03 | A contact or VDP, and a notification process with a time frame. |
| Can we, or someone we trust, scan what you deliver? | SAG GOV.19 | Yes, in the license. |

When a vendor says the questionnaire is too big, SAG Appendix F says a small supplier can answer the governance questions in about 10 staff hours.

### Where the sources disagree or leave it open

- Product security versus compliance. SBD says compliance standards mostly cover enterprise security. SAG DEP.10.01 still lists SOC 2 as an assurance signal. Both are right. A SOC 2 is evidence about change control, not about code.
- Numbers. Only BAD has them: 30 days for a KEV, 6 months of logs, CVSS 7.0 for CVEs, end of 2025 for memory safety roadmaps. The pledge, SAG, CAIQ and SSDF all say "timely" or "risk-based" without a figure. SBD and BAD agree on 6 months of logs.
- Coding standards. Every source asks for one and none names one. SSDF PW.7.2 points at the vendor's own.
- The attestation form. SAG's GOV.01 builds its skip logic on it. M-26-05 made it optional for federal agencies and called the old regime burdensome. A signed form proves less in a buyer's hands than SAG assumes.
- CSA's control count. 197 on the CCM home page, 207 on the v4.1 page.
- SOC 2 is changing. The 2027 TSC is a draft until at least 2027, and wouldn't apply to engagements before 2027-12-31 even if approved.
- SSDF 1.2 is overdue against EO 14306's 120-day deadline, per CSRC today.
- Small buyers working together. STB tells customers to coordinate requests with peers. None of these sources says how, and none mentions sharing vendor answers or joint procurement. The one ISAC mention (HPH-CPG, HICP 8.M.C) is about incident information, not vendor assessments.
- Scope of Bad Practices. It's framed for products used in critical infrastructure or national critical functions. Hospitals fit. Whether a given casino or tribal government system does isn't something the document decides.
