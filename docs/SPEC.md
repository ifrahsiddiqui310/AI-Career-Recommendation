# Tracepath: AI Career Recommendation for UOL Students

> **Build specification for Codex (MERN stack).**
> Working product name: **Tracepath**. Tagline: _"Your degree, read as a career map."_
> Spec date: 17 December 2026. Target university: The University of Lahore (UOL).
> Primary seed degree: **BS Embedded Systems**, Department of Intelligent Systems.

---

## Table of contents

0. [How to use this file](#0-how-to-use-this-file)
1. [Product brief](#1-product-brief)
2. [Data foundation: UOL programs and roadmaps](#2-data-foundation-uol-programs-and-roadmaps)
3. [Knowledge base: skills, course mappings, careers](#3-knowledge-base-skills-course-mappings-careers)
4. [Recommendation engine specification](#4-recommendation-engine-specification)
5. [Architecture, data models, API](#5-architecture-data-models-api)
6. [Design system](#6-design-system)
7. [The six build phases](#7-the-six-build-phases)
8. [Quality bar](#8-quality-bar)
9. [Evaluation and report material](#9-evaluation-and-report-material)
10. [Appendices](#10-appendices)

---

## 0. How to use this file

1. Put this file in the repo root as `docs/SPEC.md`. Copy the block in [Appendix A](#appendix-a-agentsmd) into `AGENTS.md` at the repo root so Codex reads the standing rules on every task.
2. Work **one phase at a time** (Section 7). Each phase has a goal, tasks, deliverables, acceptance criteria, and a ready-to-paste prompt.
3. Do not start Phase N+1 until every acceptance criterion of Phase N passes. Commit at the end of each phase and tag it (`phase-1`, `phase-2`, and so on).
4. **Data honesty rule (most important rule in this file):** Section 2 records what was actually verified on UOL's official pages and what was not. Codex must never invent courses, credit hours, or semesters. Anything unknown is stored as `null` with `needsReview: true`, and the owner fills it from the official roadmap or the student portal before the final demo.
5. The recommendation scores must come from the deterministic engine in Section 4. Any LLM is used only to _explain_ results in words, never to produce or alter numbers.

---

## 1. Product brief

### 1.1 Problem

A UOL student sees a list of subjects but not what those subjects add up to in the job market. They cannot easily answer: _"Given my degree and where I am in it, which careers fit me, how well, and what should I do next?"_

### 1.2 Solution

A student picks their UOL degree and tells Tracepath how far along they are. Tracepath loads that degree's official roadmap, converts completed and in-progress courses into a **skill profile**, compares it with a curated catalogue of **career profiles**, and returns ranked careers with a **match percentage**, a plain-language explanation, skill gaps, and a concrete plan (which remaining courses, electives, and projects raise the match most).

### 1.3 Signature features (what makes it top-notch)

| Feature                                       | Why it matters                                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Roadmap-aware scoring                         | Uses the student's real degree, semester, and course status, not just a skills quiz                                          |
| **Current vs. projected-at-graduation match** | Shows how the match grows if they finish the remaining roadmap                                                               |
| Explainable percentages                       | Every number decomposes into matched, partial, and missing skills                                                            |
| Elective advisor                              | Ranks remaining electives by marginal gain for a chosen career                                                               |
| What-if simulator                             | Add a course, a project, or a skill and watch the ranking change                                                             |
| Exploratory degree fit                        | Compares interests and skills with program roadmaps; deterministic rankings stay separate from optional AI skill suggestions |
| Transparent "Method" page                     | Shows formulas and data sources, which examiners reward                                                                      |
| Admin console                                 | Faculty can correct roadmaps, course-to-skill mappings, and careers without code                                             |
| Beautiful, non-generic UI                     | Editorial typography and a circuit-trace visual language (Section 6)                                                         |

### 1.4 Users

- **Student** (primary): anonymous use works; an optional account saves progress.
- **Admin / faculty reviewer**: edits data, reviews mappings, sees feedback and evaluation stats.

### 1.5 Scope

- **In scope, v1:** UOL degrees in Information Technology, Engineering, and Technology faculties (Section 2.2). BS Embedded Systems is fully modelled first. The system is degree-agnostic, so adding a degree means adding data, not code.
- **Out of scope, v1:** job listings, CV parsing, payments, mobile apps, live scraping as a runtime dependency.

### 1.6 Non-negotiables

- A percentage is a **fit estimate**, never a prediction of success. The UI says so in plain words.
- No personal data beyond what the feature needs. Anonymous mode stores nothing server-side except an opaque recommendation snapshot the user can delete.
- Every dataset record carries `sourceUrl`, `verifiedAt`, and `dataConfidence`.

---

## 2. Data foundation: UOL programs and roadmaps

### 2.1 Provenance and confidence

Collected on 17 Dec 2026 from UOL's own department pages (`is.uol.edu.pk`, `ee.uol.edu.pk`, `dce.uol.edu.pk`, `se.uol.edu.pk`, `tech.uol.edu.pk`, `cs.uol.edu.pk`) and UOL admission guides on `uol.edu.pk`. Department pages follow the pattern `https://<dept>.uol.edu.pk/course/<program-slug>/` and show "Total Credit Hours", "Total Semesters", and per-semester lists of _course name, then credit hours_.

**Important limitation:** UOL's site blocks automated page fetching (bot detection), so the full per-semester tables could only be read as search-result excerpts. That is why some semesters below are incomplete. Treat the tables as a **seed**, flagged accordingly:

| `dataConfidence` | Meaning                                                                           |
| ---------------- | --------------------------------------------------------------------------------- |
| `verified`       | Read directly from an official UOL page, complete for that field                  |
| `partial`        | Official page excerpt; some courses, credit hours, or semester placements unknown |
| `needs_review`   | Referenced on UOL pages but details not read; must be completed by the owner      |

**Owner action before the final demo (add to Phase 6 checklist):** open the official BS Embedded Systems roadmap page in a normal browser (or the student portal / printed prospectus), then fill every `null` and `needsReview` item in `data/seed/programs/bs-embedded-systems.json`.

### 2.2 UOL program catalogue (seed)

| Department (site)                                                        | Program                                                                                                 | Level | Duration       | Credit hrs                       | Confidence   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ----- | -------------- | -------------------------------- | ------------ |
| Intelligent Systems (`is.uol.edu.pk`), Faculty of Information Technology | **BS Embedded Systems (BSES)**                                                                          | BS    | 4 yrs, 8 sem   | 142                              | partial      |
| Intelligent Systems                                                      | BS Robotics and Artificial Intelligence (BSRAI)                                                         | BS    | 4 yrs, 8 sem   | 140                              | partial      |
| Intelligent Systems                                                      | Associate Degree in Embedded Systems (pathway to BS)                                                    | ADP   | 2.5 yrs, 5 sem | not read                         | needs_review |
| Electrical Engineering (`ee.uol.edu.pk`)                                 | BS Electrical Engineering                                                                               | BS    | 4 yrs, 8 sem   | 140                              | partial      |
| Computer Engineering (`dce.uol.edu.pk`)                                  | BS Computer Engineering                                                                                 | BS    | 4 yrs, 8 sem   | 138                              | partial      |
| Software Engineering (`se.uol.edu.pk`)                                   | BS Software Engineering                                                                                 | BS    | 4 yrs, 8 sem   | 137                              | partial      |
| Computer Science & IT (`cs.uol.edu.pk`), Faculty of IT                   | BS Computer Science                                                                                     | BS    | 4 yrs          | not read                         | needs_review |
| Computer Science & IT                                                    | BS Data Science                                                                                         | BS    | 4 yrs, 8 sem   | 137                              | partial      |
| Computer Science & IT                                                    | BS Cybersecurity (listed with a September 2026 start)                                                   | BS    | 4 yrs, 8 sem   | 137                              | partial      |
| Computer Science & IT                                                    | BS Artificial Intelligence (referenced as a related degree on UOL pages)                                | BS    | 4 yrs          | not read                         | needs_review |
| Technology (`tech.uol.edu.pk`), Faculty of Engineering & Technology      | BS Information Engineering Technology                                                                   | BS    | 4 yrs, 8 sem   | 138                              | partial      |
| Technology                                                               | Bachelor of Engineering Technology in Information Security (accreditation: National Technology Council) | BET   | 4 yrs, 8 sem   | 138 (one page excerpt shows 139) | partial      |

**Admission context for BSES** (for the program detail page, from UOL admission guides): 12 years of education (FSc Pre-Engineering or Pre-Medical, ICS with Maths, DAE in a relevant field, FA (IT), or equivalent) with minimum 45% marks; Pre-Medical and FA (IT) applicants complete a deficiency course (Pre-Calculus / Mathematics); UOL entry test mandatory; HEC recognised; morning classes Monday to Friday. Store as display text with a `sourceUrl`. Do **not** treat it as eligibility logic.

### 2.3 BS Embedded Systems roadmap (seed data)

Source: `https://is.uol.edu.pk/course/bachelor-of-science-in-embedded-systems/` (programme start shown: September 2025 intake, 142 credit hours, 8 semesters). Programme description on that page: curriculum covers programming fundamentals, digital logic design, signals and systems, embedded system architecture, operating systems, Python for embedded systems, and system-on-chip design; electives include machine learning, deep learning, artificial intelligence, generative AI, and natural language processing. Career outcomes named by UOL: embedded systems developer, IoT specialist, robotics engineer, or higher studies, across consumer electronics, automotive, aerospace, and healthcare.

`cr` = credit hours as shown on the page. `?` = not read. `kind`: `gen` = general education, `math`, `core`, `lab`, `elective`, `project`.

| Sem | Course                                                                    | cr  | kind | Placement              |
| --- | ------------------------------------------------------------------------- | --- | ---- | ---------------------- |
| 1   | Calculus and Analytical Geometry                                          | 3   | math | verified               |
| 1   | Linear Circuit and Network Analysis                                       | 4   | core | verified               |
| 1   | English Composition and Comprehension                                     | 2   | gen  | verified               |
| 1   | ICT and Prompt Engineering                                                | 3   | core | verified               |
| 1   | Ideology and Constitution of Pakistan                                     | 2   | gen  | verified               |
| 1   | Islamic Studies                                                           | 2   | gen  | verified               |
| 1   | Pre-Calculus (deficiency course, zero credit)                             | 0   | math | verified               |
| 1   | Understanding of the Holy Qur'an I / Translation of the Holy Qur'an I     | 1   | gen  | verified               |
| 2   | Programming Fundamentals                                                  | 3   | core | verified               |
| 2   | Digital Logic Design                                                      | 4   | core | verified               |
| 2   | Civics and Community Engagement                                           | 2   | gen  | verified               |
| 2   | Functional English                                                        | 3   | gen  | verified               |
| 2   | Pakistan Studies                                                          | 2   | gen  | verified               |
| 2   | Linear Algebra and Differential Equations                                 | 3   | math | verified               |
| 3   | Digital System Design                                                     | 3   | core | verified               |
| 3   | Electronic Devices and Applications                                       | 3   | core | verified               |
| 3   | Introduction to Embedded Systems                                          | 2   | core | verified               |
| 3   | Object-Oriented Design                                                    | 3   | core | verified               |
| 3   | Numerical Computing Systems                                               | ?   | core | verified (credits `?`) |
| 4   | Data Structures and Algorithms                                            | 3   | core | verified               |
| 4   | Embedded Software System Lab                                              | ?   | lab  | verified (credits `?`) |
| 4   | _(remaining Semester 4 courses not read)_                                 | ?   | ?    | needs_review           |
| 5   | Embedded System Architecture                                              | ?   | core | verified (credits `?`) |
| 5   | Embedded System Development                                               | ?   | core | verified (credits `?`) |
| 5   | Operating Systems                                                         | ?   | core | verified (credits `?`) |
| 5   | System on Chip Design                                                     | ?   | core | verified (credits `?`) |
| 6   | Intelligent Database Systems                                              | ?   | core | verified (credits `?`) |
| 6   | Python for Embedded Systems                                               | ?   | core | verified (credits `?`) |
| 6   | System on Chip Design Verification                                        | ?   | core | verified (credits `?`) |
| 6   | Secure Embedded Systems                                                   | ?   | core | verified (credits `?`) |
| 6   | Machine Learning Operations                                               | ?   | core | verified (credits `?`) |
| 7   | Intelligent Vision Systems                                                | ?   | core | verified (credits `?`) |
| 7   | Cybersecurity for IoT Systems                                             | ?   | core | verified (credits `?`) |
| 7   | Career Development Workshop                                               | ?   | gen  | verified (credits `?`) |
| 7   | Architecture of AI Agents                                                 | ?   | core | verified (credits `?`) |
| 8   | _(not read; expected to hold final-year project and remaining electives)_ | ?   | ?    | needs_review           |

**Courses seen on the BSES page whose semester placement was not read** (store with `semester: null`, `placementVerified: false`): Intelligent Control, Multi-Agent AI Systems, Real-Time AI Systems, Signals and Systems (named in the programme description).
**Electives named by UOL** (store as an elective pool, `semester: null`): Machine Learning, Deep Learning, Artificial Intelligence, Generative AI, Natural Language Processing.

### 2.4 Other degrees: seed fragments (names only, for later completion)

Store each as `partial` with courses listed under the semester they appeared in. Credit hours not read unless shown.

- **BS Robotics and AI (140 cr).** S1: Calculus and Analytical Geometry 3, Linear Circuit and Network Analysis 4, English Language Proficiency 3, ICT and Programming 2, Islamic Studies/Ethics 2, Ideology and Constitution of Pakistan 2, Pre-Calculus 0, Translation/Understanding of Holy Quran 0. S2: Programming Fundamentals 3, Digital Electronics. Later: Modeling of Dynamic Systems (S3), Embedded Software Systems (S5), Embedded Systems Development and Robotic Systems and Simulations (S6). UOL describes core subjects as Programming Fundamentals with C++, Object-Oriented Programming, Embedded System Development, Numerical Computing with Python, Vector and Tensor Analysis, Linux Fundamentals; advanced courses in Control Systems, Mechanics of Robots, Computer Vision, Deep Learning and Reinforcement Learning, Intelligent Robotic Process Automation, Internet of Things and Cyber Security.
- **BS Electrical Engineering (140 cr).** S1: Functional English 3, Calculus and Analytical Geometry 3, Linear Circuit Analysis 4, Applications of ICT 3, Computer-Aided Drawing 1, Applied Physics 3. S2: Electrical Network Analysis 4, Computer Programming 3, Differential Equations 3, Linear Algebra 3, Ideology and Constitution of Pakistan 2, Islamic Studies/Ethics. S3: Electronic Devices and Circuits 3, Data Structures and Algorithms 3, Digital Logic and Design 3, Introduction to Embedded Systems 2, Complex Variables and Transforms 3, Communication and Presentation Skills. Also seen: PCB Design Workshop, Integrated Electronic Circuits, Probability and Data Science for Engineers, Digital System Design, Embedded System Design, Numerical Computing, Electromagnetic Field Theory, Communication Systems (S5), Artificial Intelligence and Agents (S5), Computer Architecture, Electrical Machines and Digital Twins, Tiny ML (elective MDEE-I).
- **BS Computer Engineering (138 cr).** S1: Calculus and Analytical Geometry 3, Islamic Studies 2, Information and Communications Technologies 3, Applied Physics 3, Functional English 3, Occupational Health and Safety 1, Pakistan Studies 2, Chemistry 0. S2: Complex Variables and Transforms 3, Circuit Analysis 4, Computer Programming 4, Digital Logic Design 4. S5: Microprocessors and Interfacing, Computer Communication Networks, Operating Systems, Computer Architecture and Organization. S6: Database Management Systems 4, Digital Signal Processing. Depth electives: Embedded System Design, System and Network Security, FPGA-Based System Design, System Programming. UOL says the programme covers AI, ML, cloud computing, digital system design, chip design, and blockchain.
- **BS Software Engineering (137 cr).** S1: Applications of Information and Communication Technology 3, QR1 (Discrete Structures) 3, Islamic Studies/Ethics 2, Natural Sciences (for example Applied Physics) 3, Functional English 3, Ideology and Constitution of Pakistan 2, Pre-Calculus I 3. S2: Programming Fundamentals 4, Digital Logic Design 3, Expository Writing 3, Arts and Humanities (for example Professional Practices).
- **BS Data Science (137 cr).** S1: Application of Information and Communication Technologies 3, Discrete Structures 3, Functional English 3, Islamic Studies/Ethics 2, Ideology and Constitution of Pakistan 2, Applied Physics 3, Pre-Calculus I 0. S2: Programming Fundamentals 4, Probability and Statistics 3, Digital Logic Design 3, Arts and Humanities (Professional Practices) 2. S5: Introduction to Data Science, Data Warehousing and Business Intelligence, Artificial Intelligence, Operating Systems, Analysis of Algorithms, Domain Elective 1. S6: Multivariable Calculus, Advanced Statistics, Data Mining, Data Visualization, Domain Elective 2. Also: Information Security, Entrepreneurship, Internship 1 credit.
- **BS Cybersecurity (137 cr).** S1 and S2 mirror BS Data Science, plus S5: Operating Systems, Artificial Intelligence, Cybersecurity, Analysis of Algorithms, Information Assurance, Domain Elective 1. S6: Multivariable Calculus, Network Security, Secure Software Design and Development, Digital Forensics, Domain Elective 2.
- **BS Information Engineering Technology (138 cr).** S1: Introduction to ICT 4, English Composition and Comprehension 2, Basic Mathematics (for Pre-Medical) 0, Basic Electrical and Electronics 4, Islamic Studies 2, Pakistan Studies 2, Entrepreneurship 2. S2: Programming Fundamentals 3, Discrete Structures 3, Digital Electronics 4, Communication and Presentation Skills 2. Later: Applied Mathematics I and II, Object Oriented Programming 4, Operating Systems, Data Communication and Computer Networks 4, Embedded Systems 3, Data Structures and Algorithms, Web Programming, Probability and Statistics 3, Numerical Analysis 3, IT Project Management 3, Software Engineering 3.
- **BET Information Security (138 cr).** Includes Introduction to Information Security, Web Technologies, Programming Fundamentals 3, Digital Electronics, Object-Oriented Programming, Applied Mathematics I and II, Data and Computer Networks I, Software Engineering, Fundamentals of Economics and Management, Information Security, Artificial Intelligence.

### 2.5 How the data enters the system (design requirement)

Because live scraping is unreliable, the **source of truth is versioned JSON in the repo**, not a scraper.

```
data/
  seed/
    universities.json
    programs/
      bs-embedded-systems.json        # full roadmap, see schema below
      bs-robotics-and-ai.json
      ...
    skills.json
    course-skills.json                # course title -> skills mapping
    careers.json
  schema/                             # JSON Schemas / Zod exports used by the seeder and CI
```

Example program file (shape Codex must follow):

```json
{
  "slug": "bs-embedded-systems",
  "university": "university-of-lahore",
  "department": {
    "slug": "intelligent-systems",
    "name": "Department of Intelligent Systems",
    "faculty": "Information Technology",
    "siteUrl": "https://is.uol.edu.pk/"
  },
  "name": "Bachelor of Science in Embedded Systems",
  "shortName": "BSES",
  "level": "BS",
  "durationSemesters": 8,
  "totalCreditHours": 142,
  "sourceUrl": "https://is.uol.edu.pk/course/bachelor-of-science-in-embedded-systems/",
  "verifiedAt": "2026-12-17",
  "dataConfidence": "partial",
  "courses": [
    {
      "title": "Digital Logic Design",
      "semester": 2,
      "creditHours": 4,
      "kind": "core",
      "placementVerified": true
    },
    {
      "title": "Numerical Computing Systems",
      "semester": 3,
      "creditHours": null,
      "kind": "core",
      "placementVerified": true,
      "needsReview": true
    },
    {
      "title": "Intelligent Control",
      "semester": null,
      "creditHours": null,
      "kind": "core",
      "placementVerified": false,
      "needsReview": true
    }
  ],
  "electivePools": [
    {
      "name": "AI electives",
      "pickCount": null,
      "courses": [
        "Machine Learning",
        "Deep Learning",
        "Artificial Intelligence",
        "Generative AI",
        "Natural Language Processing"
      ]
    }
  ]
}
```

Tooling Codex must build in Phase 1:

- `npm run data:validate` validates every seed file against the schemas and fails CI on unknown skill IDs, duplicate courses, or a missing `sourceUrl`.
- `npm run data:report` prints a completeness report per program (count of `null` credit hours, unplaced courses, unreviewed mappings). The owner uses it as the to-do list for Section 2.1.
- `npm run data:harvest` is an **optional helper** that, given a pasted copy of a UOL roadmap page's text (`data/raw/<program>.txt`), parses lines of the form `Semester N Cr. Hrs.` followed by alternating _course name / credit hours_ into the JSON shape above. It must be tolerant, log every line it could not parse, and never overwrite reviewed records. No network access required.
- If a live fetcher is added later, it must obey `robots.txt`, rate-limit to one request per few seconds, identify itself in the user agent, cache responses, and never be needed at runtime.

---

## 3. Knowledge base: skills, course mappings, careers

All of this ships as editable seed data and is reviewed by a faculty member or senior student before the demo (Phase 6). Every mapping and career carries `reviewStatus: "draft" | "reviewed"`.

### 3.1 Skill ontology (seed, about 60 skills)

IDs are `snake_case`. Codex generates `skills.json` from this list, adding a one-line description and a three-level rubric (aware 0.3, working 0.6, strong 0.9) per skill.

| Category                | Skill IDs                                                                                                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Programming             | `c_cpp`, `python`, `javascript`, `oop`, `data_structures_algorithms`, `git_version_control`, `linux`                                                                                                           |
| Mathematics             | `math_foundations` (calculus, linear algebra, probability), `numerical_computing`                                                                                                                              |
| Electronics and digital | `circuit_analysis`, `analog_electronics`, `digital_logic`, `digital_system_design`, `hdl_verilog`, `fpga_design`, `soc_design`, `soc_verification`, `pcb_design`, `computer_architecture`, `signal_processing` |
| Embedded                | `microcontrollers`, `embedded_firmware`, `rtos`, `device_drivers`, `comm_protocols` (UART, SPI, I2C, CAN), `low_power_design`, `embedded_linux`, `sensors_actuators`, `iot_connectivity` (MQTT, BLE, Wi-Fi)    |
| AI and data             | `ml_fundamentals`, `deep_learning`, `computer_vision`, `tinyml_edge_ai`, `mlops`, `nlp`, `generative_ai_agents`, `databases`                                                                                   |
| Systems and software    | `operating_systems`, `networking`, `cloud_basics`, `devops_ci_cd`, `software_engineering`, `testing_qa`, `web_backend`, `web_frontend`                                                                         |
| Security                | `embedded_security`, `iot_security`, `cybersecurity_basics`                                                                                                                                                    |
| Control and robotics    | `control_systems`, `modeling_simulation`, `robotics_fundamentals`, `ros`                                                                                                                                       |
| Professional            | `technical_communication`, `project_management`, `entrepreneurship`, `research_methods`                                                                                                                        |

### 3.2 Course-to-skill mapping (BSES, seed priors)

Contribution = how much of a "full" skill level one **completed** course typically delivers (0 to 1). They are editable priors, not truths. Format: `skill:contribution`.

| Course                                    | Skills                                                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Calculus and Analytical Geometry          | `math_foundations:0.3`                                                                                   |
| Linear Algebra and Differential Equations | `math_foundations:0.3`                                                                                   |
| Linear Circuit and Network Analysis       | `circuit_analysis:0.6`                                                                                   |
| ICT and Prompt Engineering                | `generative_ai_agents:0.1`                                                                               |
| Programming Fundamentals                  | `c_cpp:0.35`, `data_structures_algorithms:0.1`                                                           |
| Digital Logic Design                      | `digital_logic:0.6`                                                                                      |
| Digital System Design                     | `digital_system_design:0.5`, `hdl_verilog:0.3`                                                           |
| Electronic Devices and Applications       | `analog_electronics:0.5`, `circuit_analysis:0.1`                                                         |
| Introduction to Embedded Systems          | `microcontrollers:0.3`, `embedded_firmware:0.2`                                                          |
| Object-Oriented Design                    | `oop:0.5`, `c_cpp:0.2`, `software_engineering:0.15`                                                      |
| Numerical Computing Systems               | `numerical_computing:0.5`, `python:0.2`                                                                  |
| Data Structures and Algorithms            | `data_structures_algorithms:0.6`                                                                         |
| Embedded Software System Lab              | `embedded_firmware:0.4`, `microcontrollers:0.3`, `device_drivers:0.2`, `comm_protocols:0.2`              |
| Embedded System Architecture              | `computer_architecture:0.4`, `microcontrollers:0.3`, `low_power_design:0.2`                              |
| Embedded System Development               | `embedded_firmware:0.4`, `rtos:0.3`, `device_drivers:0.3`, `comm_protocols:0.3`, `sensors_actuators:0.2` |
| Operating Systems                         | `operating_systems:0.6`, `linux:0.2`, `rtos:0.1`                                                         |
| System on Chip Design                     | `soc_design:0.6`, `hdl_verilog:0.3`, `fpga_design:0.2`                                                   |
| System on Chip Design Verification        | `soc_verification:0.6`, `hdl_verilog:0.3`                                                                |
| Intelligent Database Systems              | `databases:0.5`, `ml_fundamentals:0.15`                                                                  |
| Python for Embedded Systems               | `python:0.5`, `iot_connectivity:0.2`, `microcontrollers:0.15`                                            |
| Secure Embedded Systems                   | `embedded_security:0.6`                                                                                  |
| Machine Learning Operations               | `mlops:0.6`, `ml_fundamentals:0.3`, `devops_ci_cd:0.2`                                                   |
| Intelligent Vision Systems                | `computer_vision:0.6`, `deep_learning:0.3`                                                               |
| Cybersecurity for IoT Systems             | `iot_security:0.6`, `cybersecurity_basics:0.3`                                                           |
| Architecture of AI Agents                 | `generative_ai_agents:0.6`                                                                               |
| Career Development Workshop               | `technical_communication:0.3`                                                                            |
| Intelligent Control                       | `control_systems:0.6`, `modeling_simulation:0.2`                                                         |
| Real-Time AI Systems                      | `tinyml_edge_ai:0.5`, `rtos:0.2`                                                                         |
| Multi-Agent AI Systems                    | `generative_ai_agents:0.3`, `ml_fundamentals:0.15`                                                       |
| Signals and Systems                       | `signal_processing:0.5`, `math_foundations:0.1`                                                          |
| Machine Learning (elective)               | `ml_fundamentals:0.6`                                                                                    |
| Deep Learning (elective)                  | `deep_learning:0.6`, `ml_fundamentals:0.15`                                                              |
| Artificial Intelligence (elective)        | `ml_fundamentals:0.2`                                                                                    |
| Generative AI (elective)                  | `generative_ai_agents:0.5`, `nlp:0.2`                                                                    |
| Natural Language Processing (elective)    | `nlp:0.6`                                                                                                |
| Final-year project                        | `project_management:0.3`, `technical_communication:0.2` (plus student-declared evidence)                 |

General-education courses (Islamic Studies, Pakistan Studies, English, Civics, Qur'an translation) contribute nothing to career skills except English/communication courses, which contribute `technical_communication:0.1`.

### 3.3 Career catalogue (seed, 20 profiles)

Tiers: **core** = weight 5, required level 0.6; **important** = weight 3, required level 0.5; **bonus** = weight 1, required level 0.4. Codex converts this to `careers.json` and writes a 2-sentence summary, a 4-step "path in", and 3 starter project ideas for each.

| #   | Slug                                                                       | Core                                                                                        | Important                                                                        | Bonus                                                            |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | `embedded-firmware-engineer`                                               | c_cpp, microcontrollers, embedded_firmware, comm_protocols, digital_logic                   | rtos, device_drivers, circuit_analysis                                           | python, low_power_design, git_version_control, embedded_security |
| 2   | `rtos-embedded-software-engineer`                                          | c_cpp, rtos, operating_systems, embedded_firmware, data_structures_algorithms               | device_drivers, computer_architecture, comm_protocols, software_engineering      | embedded_linux, testing_qa, git_version_control                  |
| 3   | `embedded-linux-engineer`                                                  | linux, c_cpp, operating_systems, device_drivers, embedded_linux                             | computer_architecture, comm_protocols, git_version_control, devops_ci_cd         | python, networking, embedded_security                            |
| 4   | `iot-solutions-engineer`                                                   | iot_connectivity, microcontrollers, sensors_actuators, comm_protocols, python               | cloud_basics, networking, web_backend, iot_security                              | databases, web_frontend, tinyml_edge_ai                          |
| 5   | `edge-ai-tinyml-engineer`                                                  | tinyml_edge_ai, ml_fundamentals, deep_learning, c_cpp, python                               | microcontrollers, numerical_computing, computer_vision, mlops, math_foundations  | rtos, low_power_design, embedded_firmware                        |
| 6   | `computer-vision-engineer`                                                 | computer_vision, deep_learning, python, ml_fundamentals, math_foundations                   | c_cpp, numerical_computing, mlops, linux                                         | tinyml_edge_ai, robotics_fundamentals, ros                       |
| 7   | `machine-learning-engineer`                                                | ml_fundamentals, python, deep_learning, math_foundations, data_structures_algorithms        | mlops, databases, numerical_computing, software_engineering                      | nlp, cloud_basics, generative_ai_agents                          |
| 8   | `mlops-engineer`                                                           | mlops, python, devops_ci_cd, linux, cloud_basics                                            | ml_fundamentals, databases, software_engineering, networking                     | deep_learning, git_version_control                               |
| 9   | `ai-agents-developer`                                                      | generative_ai_agents, python, software_engineering, nlp, javascript                         | web_backend, databases, ml_fundamentals, cloud_basics                            | mlops, web_frontend                                              |
| 10  | `robotics-software-engineer`                                               | robotics_fundamentals, ros, c_cpp, control_systems, python                                  | computer_vision, linux, modeling_simulation, sensors_actuators, math_foundations | rtos, ml_fundamentals, embedded_firmware                         |
| 11  | `control-systems-engineer`                                                 | control_systems, modeling_simulation, math_foundations, signal_processing, circuit_analysis | microcontrollers, python, sensors_actuators, numerical_computing                 | robotics_fundamentals, embedded_firmware                         |
| 12  | `fpga-rtl-design-engineer`                                                 | hdl_verilog, fpga_design, digital_system_design, digital_logic, computer_architecture       | soc_design, signal_processing, c_cpp                                             | python, linux, soc_verification                                  |
| 13  | `soc-design-verification-engineer`                                         | soc_verification, hdl_verilog, soc_design, digital_system_design, computer_architecture     | python, c_cpp, testing_qa, linux                                                 | fpga_design                                                      |
| 14  | `pcb-hardware-design-engineer`                                             | pcb_design, analog_electronics, circuit_analysis, digital_logic, sensors_actuators          | microcontrollers, low_power_design, signal_processing                            | embedded_firmware, comm_protocols                                |
| 15  | `embedded-security-engineer`                                               | embedded_security, iot_security, cybersecurity_basics, c_cpp, embedded_firmware             | operating_systems, computer_architecture, networking, comm_protocols             | linux, python, soc_design                                        |
| 16  | `automotive-embedded-engineer`                                             | c_cpp, embedded_firmware, comm_protocols, rtos, microcontrollers                            | control_systems, testing_qa, computer_architecture, software_engineering         | embedded_security, modeling_simulation                           |
| 17  | `embedded-test-automation-engineer`                                        | testing_qa, python, embedded_firmware, microcontrollers, git_version_control                | comm_protocols, c_cpp, devops_ci_cd, software_engineering                        | linux, rtos                                                      |
| 18  | `iot-backend-developer`                                                    | web_backend, javascript, databases, iot_connectivity, networking                            | cloud_basics, software_engineering, web_frontend, iot_security                   | python, devops_ci_cd, git_version_control                        |
| 19  | `technical-solutions-engineer` (customer-facing hardware/software support) | technical_communication, microcontrollers, circuit_analysis, embedded_firmware              | python, project_management, iot_connectivity                                     | sensors_actuators, entrepreneurship                              |
| 20  | `graduate-studies-research` (MS/PhD pathway)                               | research_methods, math_foundations, technical_communication, python                         | numerical_computing, ml_fundamentals, signal_processing                          | any domain skill the student already scores high on              |

**Market-validation task (Phase 2):** the owner collects 20 or more current job postings (for example Rozee.pk and LinkedIn) across these roles and stores a short `evidenceNotes[]` per career (`{ source, date, observedSkills[] }`). Adjust tiers where postings disagree with the seed. Do not claim salary or demand figures unless sourced.

---

## 4. Recommendation engine specification

Implement as a **pure TypeScript package** (`packages/engine`) with no database or network access, 100% unit-tested, versioned (`ENGINE_VERSION = "1.0.0"`), and deterministic.

### 4.1 Inputs

```ts
interface StudentInput {
  programSlug: string;
  currentSemester: number; // 1..N
  courseStatus: Record<CourseId, 'completed' | 'in_progress' | 'planned' | 'skipped'>;
  selectedElectives: CourseId[];
  gradeBand?: Record<CourseId, 'A' | 'B' | 'C' | 'D'>; // optional
  selfSkills: { skillId: SkillId; level: 'aware' | 'working' | 'strong'; evidence: Evidence[] }[];
  interests: { skillId?: SkillId; careerFamily?: string; weight: 1 | 2 | 3 }[]; // optional
}
type Evidence = 'project' | 'internship' | 'certification' | 'coursework' | 'none';
```

### 4.2 Step 1: skill levels from the roadmap

For each skill `s`:

```
courseLevel(s) = min(0.8, Σ over courses c with mapping m(c,s):
                     m(c,s) × statusFactor(c) × gradeFactor(c))
statusFactor: completed = 1.0, in_progress = 0.5, planned = 0, skipped = 0
gradeFactor:  A = 1.05, B = 1.0, C = 0.9, D = 0.8, missing = 1.0
```

Course-derived level is capped at **0.8**: classroom learning alone does not reach "strong".

### 4.3 Step 2: self-reported skills with evidence

```
selfLevel(s) = base(level) × evidenceFactor
base: aware = 0.3, working = 0.6, strong = 0.9
evidenceFactor: none = 0.6, coursework = 0.8, certification = 0.9, project = 1.0, internship = 1.05 (cap total at 0.95)
```

### 4.4 Step 3: combine

```
L(s) = min(0.95, 1 − (1 − courseLevel(s)) × (1 − selfLevel(s)))
```

(Probabilistic union: two independent sources of evidence reinforce each other without exceeding the cap.)

### 4.5 Step 4: career coverage and match

For a career with requirements `(s, tier, w, r)`:

```
coverage(s) = min(1, L(s) / r)
raw = Σ w × coverage(s)  /  Σ w
```

**Core gate:** if any _core_ skill has `coverage < 0.25`, then `raw = min(raw, 0.70)`. Reason: a career cannot be "90% a fit" while missing a defining skill.

**Interest alignment (optional):** `final = 0.85 × raw + 0.15 × interestScore`, where `interestScore` is the weight-normalised share of the career's skills or family the student marked as interesting. With no interests given, `final = raw`.

Display `matchPercent = round(final × 100)`. Never display more than 1 decimal precision and never imply accuracy beyond ±5 points; show the **confidence band** below.

### 4.6 Confidence band

```
evidenceShare = (Σ w × coverage from courseLevel + evidenced selfLevel) / (Σ w × coverage total)
confidence = "high" if evidenceShare ≥ 0.75 and roadmapConfidence ≠ needs_review
           = "medium" if evidenceShare ≥ 0.5
           = "low" otherwise
```

Show it as text ("Based mostly on completed coursework") and tooltip, not as a decorative badge. Lower the confidence one step if the chosen program's `dataConfidence` is `partial` with unplaced courses.

### 4.7 Projected-at-graduation match

Re-run the engine with every roadmap course not marked `skipped` treated as `completed` (electives: only those selected, or the best-gain pool picks if none selected). Return `current` and `projected` for each career, and the **delta**.

### 4.8 Explainability payload (per career)

```ts
interface CareerResult {
  careerSlug: string;
  matchPercent: number; // current
  projectedPercent: number; // at graduation
  confidence: 'high' | 'medium' | 'low';
  strengths: { skillId: SkillId; level: number; because: SourceRef[] }[]; // coverage ≥ 0.9
  partial: { skillId: SkillId; level: number; required: number }[]; // 0.25–0.9
  gaps: { skillId: SkillId; level: number; required: number; tier: Tier }[]; // < 0.25
  gateApplied: boolean;
  nextBestActions: Action[]; // ranked by marginal gain
}
```

`SourceRef` points at the exact courses or self-reported evidence that produced a skill level, so the UI can say _"Embedded C: from Embedded System Development and Embedded Software System Lab."_

### 4.9 Next best actions (marginal gain)

For each candidate action (remaining course, elective, project that teaches skill X, certification), simulate the student with that action applied and compute `Δ matchPercent` for the selected career. Return the top 5, each with the reason in one sentence. Projects and certifications come from the career's `projectIdeas` and `resources`, with an assumed skill uplift defined in seed data.

### 4.10 Engine test requirements

- Golden tests: 10 hand-computed students with expected percentages (store as fixtures, tolerance ±0.5).
- Property tests: more completed courses never lowers any match; adding self-skills never lowers any match; percentages stay within 0 to 100; ranking is stable under skill-ID reordering.
- Gate test: a student with zero coverage on one core skill is capped at 70%.
- Performance: ranking all careers for one student under 20 ms on a laptop.

### 4.11 Optional intelligence layers (after the deterministic core works)

1. **Semantic skill matching:** map free-text self-reported skills (for example "ESP32 projects") to ontology IDs using sentence embeddings (`all-MiniLM-L6-v2` served from a small Python microservice, or an embeddings API) with a similarity threshold and a **human-confirm step** in the UI ("We read this as: microcontrollers, iot_connectivity. Correct?"). The user confirms before it affects scores.
2. **LLM narrative explanations:** a server-side call to NVIDIA NIM using `NVIDIA_API_KEY` and `LLM_MODEL` from the environment that receives the structured `CareerResult` and returns a 120 to 180 word explanation plus a 4-week plan. Rules: the prompt forbids new numbers, results are cached by a hash of the input, the UI labels it "AI-written summary of the scores above", and a **template-based fallback** is used when the key is missing, the call fails, or the response violates the schema.

---

## 5. Architecture, data models, API

### 5.1 Stack

| Layer    | Choice                                                                                                                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo | npm workspaces + Turborepo                                                                                                                                                                                             |
| Frontend | React 19, Vite, TypeScript, React Router, TanStack Query, React Hook Form + Zod, Tailwind CSS v4 (token-driven), Radix UI primitives (fully restyled), Motion (animation), hand-built SVG for the trace map and charts |
| Backend  | Node 22, Express, TypeScript, Mongoose, Zod validation, Pino logging, Helmet, express-rate-limit, cookie-based JWT auth (httpOnly, SameSite=Lax)                                                                       |
| Database | MongoDB (Atlas free tier for deploy, Docker Compose locally)                                                                                                                                                           |
| Shared   | `packages/shared` (Zod schemas and types), `packages/engine` (pure recommender)                                                                                                                                        |
| Testing  | Vitest, Supertest, Playwright, axe-core                                                                                                                                                                                |
| Tooling  | ESLint, Prettier, Husky + lint-staged, Conventional Commits                                                                                                                                                            |
| Deploy   | Web on Vercel or Netlify, API on Render or Railway, MongoDB Atlas, GitHub Actions CI                                                                                                                                   |

### 5.2 Repository layout

```
tracepath/
  AGENTS.md
  docs/SPEC.md                     # this file
  apps/
    web/                           # React app
      src/{app,routes,features,components,styles,lib}/
    api/                           # Express app
      src/{config,db,models,routes,services,middleware,seed}/
  packages/
    shared/                        # zod schemas + types shared by web and api
    engine/                        # deterministic recommender (pure TS)
  data/
    seed/ schema/ raw/
  e2e/                             # Playwright
  docker-compose.yml
  .github/workflows/ci.yml
```

### 5.3 MongoDB collections

```ts
University   { slug, name, siteUrl }
Department   { universityId, slug, name, faculty, siteUrl }
Program      { departmentId, slug, name, shortName, level, durationSemesters, totalCreditHours,
               sourceUrl, verifiedAt, dataConfidence, admissionNote?, description }
Course       { slug, title, kind, defaultCreditHours? }                      // global, reusable across programs
ProgramCourse{ programId, courseId, semester|null, creditHours|null, kind,
               electivePool?, placementVerified, needsReview }
Skill        { id, name, category, description, rubric:{aware,working,strong} }
CourseSkill  { courseId, skillId, contribution, rationale, reviewStatus, reviewedBy?, reviewedAt? }
Career       { slug, title, family, summary, requirements:[{skillId,tier,weight,requiredLevel}],
               pathSteps:[string], projectIdeas:[{title,skills:[{skillId,uplift}]}],
               resources:[{title,url,skills}], evidenceNotes:[{source,date,observedSkills}], reviewStatus }
User         { email, passwordHash, name, role: "student"|"admin", createdAt }
Profile      { userId?, anonymousToken?, programId, currentSemester, courseStatus, selectedElectives,
               selfSkills, interests, updatedAt }
Recommendation{ userId?, profileSnapshot, engineVersion, dataVersion, results:[CareerResult], createdAt, expiresAt }
Feedback     { recommendationId, careerSlug, rating(1..5), agrees(boolean), comment?, createdAt }
```

Indexes: unique on slugs; `Recommendation.expiresAt` TTL (anonymous snapshots expire in 30 days); compound index on `ProgramCourse(programId, semester)`.

### 5.4 REST API (`/api/v1`)

| Method and path                                            | Purpose                                                                             |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /programs`, `GET /programs/:slug`                     | List programs; one program with full roadmap and confidence flags                   |
| `GET /skills`, `GET /careers`, `GET /careers/:slug`        | Knowledge base (cached, ETag)                                                       |
| `POST /recommendations`                                    | Body = `StudentInput`; returns `Recommendation` (stateless compute, snapshot saved) |
| `GET /recommendations/:id`                                 | Re-open a result                                                                    |
| `POST /recommendations/simulate`                           | What-if: `StudentInput` + hypothetical actions; returns deltas only                 |
| `POST /recommendations/:id/explain`                        | Optional LLM narrative for one career (cached, fallback template)                   |
| `GET /recommendations/:id/export`                          | PDF report (server-rendered)                                                        |
| `POST /auth/register`, `/login`, `/logout`, `GET /auth/me` | Optional accounts                                                                   |
| `DELETE /auth/me`                                          | Password-confirmed account deletion and cascade of linked account data              |
| `GET/PUT /me/profile`                                      | Saved profile                                                                       |
| `POST /feedback`                                           | Result feedback (feeds evaluation, Section 9)                                       |
| `POST /admin/programs/import`                              | Validate and upsert a program JSON                                                  |
| `PUT /admin/course-skills`                                 | Edit and review mappings                                                            |
| `PUT /admin/careers/:slug`                                 | Edit careers                                                                        |
| `GET /admin/data-report`                                   | Completeness report                                                                 |
| `GET /health`                                              | Liveness and data version                                                           |

Conventions: Zod validation on every body and query; errors as `{ error: { code, message, details? } }`; request IDs in logs; rate limits stricter on `/auth` and `/explain`; all admin routes behind role check; OpenAPI document generated from the Zod schemas and served at `/api/docs`.

---

## 6. Design system

### 6.1 Concept

**"The degree as a circuit board."** Embedded Systems is the founding degree, so the visual language borrows from PCB design: hairline traces routed at 45 degrees, pad-like nodes, silkscreen-style monospaced labels, a solder-mask green and copper palette on warm paper. The metaphor is expressed in a few signature moments, **not** sprinkled everywhere. The rest of the interface stays calm and editorial.

### 6.2 What must NOT appear (anti-"vibe-coded" checklist)

Codex treats this list as hard constraints and verifies each item in Phase 4 and Phase 6:

- No purple-to-blue or any gradient hero, glow blobs, or glassmorphism.
- No emoji used as icons or bullets. No sparkle icons for "AI".
- No centred hero with three identical icon cards underneath.
- No uniform `rounded-2xl` card + soft shadow on everything. Use hairline borders and flat surfaces; reserve elevation for overlays.
- No default component-library look. If Radix or shadcn primitives are used, every token, radius, focus ring, and state is restyled.
- No placeholder copy ("Lorem ipsum", "Welcome to the future", "Unlock your potential", "Supercharge"). Every string is specific and written (Section 6.9).
- No "AI-powered" badges, robot imagery, or stock illustrations.
- No fake testimonials, fake statistics, or invented user counts.
- No unlabelled charts, no donut charts for match percentages, no rainbow palettes.
- No layout shift, no spinner-only loading states (use skeletons shaped like the final content).

### 6.3 Typography

Self-host with `@fontsource-variable/*` (no third-party font requests).

| Role          | Family                                                                       | Use                                                                      |
| ------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Display       | **Fraunces** (variable; opsz, optical sizing on; `SOFT` and `WONK` axes low) | Headlines, the large match numeral, section numbers                      |
| Text          | **Instrument Sans**                                                          | Body, forms, navigation                                                  |
| Data / labels | **JetBrains Mono**                                                           | Skill IDs, credit hours, semester tags, table figures, small caps labels |

Fluid scale (CSS `clamp`): `--step--1` 0.8125 to 0.875rem, `--step-0` 1 to 1.0625rem, `--step-1` 1.25 to 1.375rem, `--step-2` 1.56 to 1.9rem, `--step-3` 1.95 to 2.7rem, `--step-4` 2.44 to 3.8rem, `--step-5` 3.05 to 5.4rem. Body line-height 1.55, headings 1.05 to 1.15, display tracking −0.01em, mono labels uppercase with +0.06em tracking. `font-variant-numeric: tabular-nums` on all figures. Max reading width 68ch.

### 6.4 Colour tokens

Define as CSS variables, expose to Tailwind via `@theme`. Verify WCAG AA for every text/background pair (AAA for body text where feasible).

```css
:root {
  /* surfaces */
  --paper: #f3efe6; /* page */
  --paper-2: #eae4d6; /* raised / table stripe */
  --paper-3: #ded6c4; /* pressed / selected */
  --rule: #cbc2ac; /* hairlines */
  /* text */
  --ink: #16130f;
  --ink-2: #4a453c; /* secondary text, AA on --paper */
  --ink-3: #6e685b; /* tertiary, large text only */
  /* brand */
  --board: #0e3b2f; /* solder-mask green: primary actions, strong fills */
  --board-2: #165443; /* hover */
  --copper: #b5622f; /* accent: highlights, traces, focus */
  --copper-soft: #e9cdb4;
  /* status (never colour alone: always paired with text or icon) */
  --ok: #1f6b4f;
  --partial: #9a6b12;
  --gap: #a8341c;
  --focus: #b5622f;
}
[data-theme='dark'] {
  --paper: #0c1512;
  --paper-2: #121e1a;
  --paper-3: #1a2a24;
  --rule: #2a3b34;
  --ink: #ece6d6;
  --ink-2: #bdb6a3;
  --ink-3: #8e8878;
  --board: #2e8a6b;
  --board-2: #37a07d;
  --copper: #d98a55;
  --copper-soft: #3a2619;
  --ok: #4dbf93;
  --partial: #e0b040;
  --gap: #f0866c;
}
```

Respect `prefers-color-scheme` by default with a visible manual toggle (stored locally). Radii: 2px on inputs and buttons, 0 on tables and rules, 6px max on overlays. Borders are 1px hairlines in `--rule`.

### 6.5 Layout and grid

- 12-column grid, max width 1200px, 24px gutters (16px on mobile). Prefer **asymmetric, left-anchored** compositions: a 5-column text block against a 7-column visual, a sticky left rail in results.
- Numbered section markers in mono (`01 / Profile`, `02 / Progress`) with a full-width hairline above each section.
- Generous vertical rhythm on an 8px base; sections separated by space and rules, not boxes.
- Mobile: single column, sticky bottom action bar for the primary step action.

### 6.6 Signature components

1. **Trace map (hero visual and results visual).** SVG with traces routed at 0 and 45 degrees connecting _Courses → Skills → Careers_. Nodes are small square pads (copper outline, filled when satisfied). Lines draw in once on load (`stroke-dashoffset`, 700ms ease-out, staggered by column), then stay static. Hover or focus on a career highlights its full path and dims the rest. Provide a text-equivalent list for screen readers and a "view as list" toggle.
2. **Match numeral.** The percentage in Fraunces at `--step-5`, with a thin horizontal **trace bar** beneath (1px rule track, 3px copper fill). Next to it: `Now` and `At graduation` as two mono-labelled figures with the delta. No donut or radial gauge.
3. **Skill ledger.** A table-like list per career: skill name, mono skill ID, required vs. current as two ticks on a hairline scale, status word (`Strong`, `Partial`, `Gap`), and the source courses in small text. Sortable by status.
4. **Roadmap timeline.** Eight semester columns (horizontally scrollable on mobile) with course "chips" (square corners, hairline border). States: completed (solid board green + check), in progress (copper outline), planned (hairline), skipped (struck through). Keyboard operable; arrow keys move between courses, Space cycles state.
5. **Intake stepper.** Four steps (Degree, Progress, Skills, Interests) shown as mono labels with a connecting hairline; one primary decision per screen; draft saved locally; Back never loses data.
6. **Career detail sheet.** Opens as a right-side panel on desktop and a full page on mobile; includes summary, path in, project ideas, resources, and the next-best-actions list with expected gain.
7. **Compare view.** Up to three careers side by side with aligned skill rows (Section 4.8 data).
8. **Method page.** Typeset like a short paper: the formulas from Section 4 rendered with KaTeX, data sources with verification dates, and limitations.

### 6.7 Motion

- Durations 150 to 250ms for UI feedback, up to 700ms for the one-time trace draw. Easing `cubic-bezier(0.2, 0.7, 0.2, 1)`.
- Results list reveals with a 40ms stagger, once.
- All motion disabled or reduced under `prefers-reduced-motion`; nothing essential is conveyed by motion alone.

### 6.8 Accessibility and responsiveness

WCAG 2.2 AA minimum: visible focus ring (2px copper, 2px offset), 44px touch targets, full keyboard paths, ARIA only where native elements fall short, live regions for score updates, semantic tables, `lang` set, form errors announced and associated. Test at 320, 768, 1024, and 1440px. Include a high-contrast check and 200% zoom check.

### 6.9 Voice and sample copy

Plain, specific, a little warm, never hype. Examples Codex should adopt as the pattern:

- Hero headline: **"See what your degree adds up to."**
- Hero sub: "Pick your UOL degree, mark what you've finished, and Tracepath shows which careers fit, how well, and what to study next."
- Match caption: "Fit estimate based on 14 of your completed courses. Not a prediction."
- Gap line: "Missing: RTOS. Your roadmap covers it in Semester 5 (Embedded System Development)."
- Empty state (no courses marked): "Mark the courses you've finished and your results will appear here."
- Low-confidence note: "This degree's roadmap is still being verified, so treat this ranking as a rough guide."
- Error: "We couldn't load your results. Your answers are saved, so try again in a moment."

### 6.10 Pages

`/` landing · `/start` intake · `/degree-fit` exploratory program matches · `/results/:id` ranked careers + trace map · `/careers/:slug` · `/programs` and `/programs/:slug` (roadmap explorer) · `/compare` · `/method` · `/me` · `/admin/*` · `404`.

---

## 7. The six build phases

Each phase ends with: green CI, updated README section, a short `docs/phase-N-notes.md` (decisions and known gaps), and a git tag.

### Phase 1: Foundations and data (the ground truth)

**Goal:** a clean monorepo, a validated dataset, and a seeded database.
**Tasks**

1. Scaffold the monorepo (Section 5.2), TypeScript strict mode, ESLint, Prettier, Husky, Conventional Commits, GitHub Actions (lint, typecheck, test, data:validate).
2. Docker Compose with MongoDB; `.env.example`; config validation with Zod.
3. Build `packages/shared` Zod schemas for every Section 5.3 collection and every seed file.
4. Create seed files: `skills.json` (Section 3.1), `programs/bs-embedded-systems.json` (Section 2.3, exactly as listed, `null` where unknown), program stubs for all other Section 2.2 programs with their `partial` fragments from Section 2.4, `course-skills.json` (Section 3.2), `careers.json` (Section 3.3).
5. Implement `data:validate`, `data:report`, and `data:harvest` (Section 2.5).
6. Seeder (`npm run seed`) that is idempotent and records a `dataVersion` hash.
   **Deliverables:** repo, seed JSON, schemas, seeder, completeness report output committed to `docs/data-report.md`.
   **Acceptance criteria**

- `npm run data:validate` passes; it fails when a skill ID is misspelled (prove with a test).
- `npm run seed` twice produces identical DB state.
- No course, credit hour, or semester exists in the seed that is not in Section 2 (Codex lists any it had to add and why).
- `docs/data-report.md` lists every `null` and `needsReview` item.
  **Codex prompt**

```text
Read docs/SPEC.md sections 0, 2, 3 and 5, then implement Phase 1 only. Create the npm-workspaces monorepo
(apps/web placeholder, apps/api, packages/shared, packages/engine placeholder), strict TypeScript, ESLint,
Prettier, Husky, and a GitHub Actions CI. Build Zod schemas in packages/shared for all collections and seed files.
Create the seed files exactly from the SPEC tables. Do NOT invent any course, credit hour or semester: use null and
needsReview: true where the SPEC says unknown. Implement data:validate, data:report, data:harvest and an idempotent
seeder against MongoDB (Docker Compose). Add tests proving validation fails on an unknown skill ID and that seeding
is idempotent. Finish by writing docs/data-report.md and docs/phase-1-notes.md.
```

### Phase 2: Backend API and knowledge base

**Goal:** a secure, documented API serving programs, skills, and careers, with optional accounts.
**Tasks**

1. Mongoose models and indexes; repository/service layer; caching with ETags for static data.
2. Routes for programs, skills, careers, health (Section 5.4), Zod request validation, centralised error handler, request-ID logging with Pino.
3. Security middleware: Helmet, CORS allow-list, rate limits, body size limits, cookie settings, input sanitisation (`express-mongo-sanitize` or equivalent).
4. Auth: register, login, logout, me; Argon2 or bcrypt hashing; httpOnly cookie sessions; role middleware.
5. Anonymous profile tokens and Recommendation TTL index.
6. OpenAPI docs at `/api/docs`, generated from Zod.
7. Market validation: add `evidenceNotes` for each career from the owner's job-posting research (leave empty with a TODO flag if not yet collected).
   **Deliverables:** running API, OpenAPI page, Supertest suite, Postman or `.http` examples.
   **Acceptance criteria**

- All Section 5.4 read endpoints return correct data with correct status codes; invalid input returns the standard error shape.
- Auth tests: wrong password, duplicate email, expired session, role escalation attempt.
- Rate limiting verified by test. No stack traces in production responses.
- API test coverage at least 85% on routes and services.
  **Codex prompt**

```text
Implement Phase 2 from docs/SPEC.md. Build Mongoose models and the Express routes in section 5.4 (read endpoints
for programs, skills, careers, health; auth; profile). Validate every request with the shared Zod schemas, add the
standard error shape, Pino request-ID logging, Helmet, CORS allow-list, rate limiting, and mongo-sanitisation.
Generate OpenAPI docs at /api/docs. Write Supertest tests including auth failure cases and rate limiting. Do not
build the recommendation endpoint yet. Document decisions in docs/phase-2-notes.md.
```

### Phase 3: The recommendation engine

**Goal:** the deterministic, explainable scoring core, exposed by the API.
**Tasks**

1. Implement Section 4.1 to 4.9 in `packages/engine` exactly as specified, with the types in Section 4.8.
2. Fixtures: 10 golden students for BSES (for example: only Semester 1 done; through Semester 4; through Semester 6 with a TinyML project; strong ML self-skills but little hardware), expected outputs computed by hand and documented in `packages/engine/FIXTURES.md`.
3. Property-based tests (Section 4.10) with `fast-check`.
4. `POST /recommendations`, `GET /recommendations/:id`, `POST /recommendations/simulate`.
5. Tune nothing by feel: any weight change must be justified in the notes file with before/after fixture results.
   **Deliverables:** engine package, fixtures, API endpoints, benchmark script.
   **Acceptance criteria**

- All golden tests within ±0.5; all property tests pass over 1,000 random cases.
- Core-gate cap behaves as specified (tested).
- `projectedPercent ≥ matchPercent` for every career when no course is skipped.
- Ranking 20 careers completes in under 20 ms; `POST /recommendations` p95 under 300 ms locally.
- Engine has zero imports from `apps/*` or database libraries.
  **Codex prompt**

```text
Implement Phase 3 from docs/SPEC.md section 4 in packages/engine as a pure, deterministic TypeScript package.
Follow the formulas exactly: courseLevel cap 0.8, selfLevel with evidence factors, probabilistic union capped at
0.95, weighted coverage, core gate at coverage < 0.25 capping at 0.70, confidence band, projected-at-graduation,
explainability payload with SourceRefs, and marginal-gain next best actions. Create 10 hand-computed golden
fixtures with a FIXTURES.md explaining each calculation, plus fast-check property tests. Wire POST /recommendations,
GET /recommendations/:id and POST /recommendations/simulate in apps/api using the engine and the seeded data.
Add a benchmark script. Document every judgement call in docs/phase-3-notes.md.
```

### Phase 4: Design system and the student experience

**Goal:** the complete student-facing app, beautiful and unmistakably hand-designed.
**Tasks**

1. Implement tokens, fonts, and base styles from Section 6 (CSS variables, Tailwind `@theme`, dark mode, reduced-motion). Build primitives first: Button, Input, Select, Checkbox, Tabs, Dialog, Sheet, Tooltip, Skeleton, Table, Chip, Rule, SectionMarker, all restyled.
2. Build the signature components: Trace map, Match numeral, Skill ledger, Roadmap timeline, Intake stepper (Section 6.6).
3. Pages: Landing, Intake (4 steps with local draft), Results, Career detail, Program explorer, Compare, Method.
4. Data layer: TanStack Query, typed API client from shared schemas, optimistic course-status toggling, error and offline states.
5. Content: write all real copy following Section 6.9. No lorem, no placeholders.
6. Run the anti-vibe checklist (Section 6.2) and record the result in `docs/phase-4-notes.md` with screenshots at 320, 768, and 1440px in light and dark.
   **Deliverables:** working UI against the real API, Storybook or a `/design` internal route showing all primitives, screenshots.
   **Acceptance criteria**

- A new user completes the BSES flow (pick degree, mark courses, add skills, see results) in under 90 seconds without instructions.
- Every item in Section 6.2 is verified absent.
- Lighthouse (mobile) at least 95 accessibility, 95 best-practices, performance at least 90; LCP under 2.0s on a mid-range device profile; CLS under 0.05.
- axe-core reports zero serious or critical issues on every page.
- Full keyboard completion of the intake and the roadmap timeline.
  **Codex prompt**

```text
Implement Phase 4 from docs/SPEC.md section 6 in apps/web. Build the design tokens, self-hosted fonts
(Fraunces, Instrument Sans, JetBrains Mono), light and dark themes, then restyled primitives, then the signature
components: Trace map (SVG, 45-degree routed traces, one-time draw-in animation, list alternative), Match numeral
with trace bar (no donut charts), Skill ledger, Roadmap timeline, Intake stepper. Build the pages in 6.10 against
the real API. Follow the anti-vibe-coded checklist in 6.2 strictly: no gradients, no emoji icons, no generic
three-card hero, no unmodified component-library look, no placeholder copy. Write real copy per 6.9. Respect
prefers-reduced-motion and WCAG 2.2 AA. Add Playwright + axe checks for each page and record results and
screenshots in docs/phase-4-notes.md.
```

### Phase 5: Intelligence, depth, and admin

**Goal:** the features that lift the project from "works" to "impressive".
**Tasks**

1. What-if simulator UI (add a course, project, or skill; live delta on match).
2. Elective advisor and "next best actions" panel wired to Section 4.9.
3. Optional LLM explanations (Section 4.11): server-side only, cached, schema-validated output, template fallback, clear labelling in the UI. Never send personal identifiers.
4. Optional semantic skill matching with user confirmation (Section 4.11).
5. PDF export of results (server-rendered or print stylesheet) styled to match the design system.
6. Feedback capture (rating and "does this ranking look right?") feeding the evaluation views.
7. **Admin console:** program importer (paste JSON, validate, diff, upsert), course-skill mapping editor with review workflow, career editor, data completeness dashboard, feedback dashboard. Admin-only, audit-logged.
   **Deliverables:** all features behind feature flags, admin UI, export, updated Method page.
   **Acceptance criteria**

- Disabling the LLM key leaves every screen working with template explanations.
- LLM output never contains a number that is absent from the engine payload (automated check in tests).
- A faculty reviewer can fix a wrong course-skill mapping in the admin UI and see rankings change after reseeding or live reload, with an audit entry.
- PDF export renders correctly for a low-confidence and a high-confidence result.
  **Codex prompt**

```text
Implement Phase 5 from docs/SPEC.md. Build the what-if simulator, elective advisor and next-best-actions panel
using the engine from Phase 3. Add optional LLM narrative explanations via NVIDIA NIM on the
server only (NVIDIA_API_KEY, LLM_MODEL from env), with schema-validated output, caching by input hash, a
template fallback, and a test that rejects any number not present in the engine payload. Add feedback capture,
PDF export, and the admin console (program importer with validation and diff, course-skill editor with review
workflow, career editor, data completeness and feedback dashboards) with audit logging. Everything behind
feature flags. Keep the visual language from section 6. Notes in docs/phase-5-notes.md.
```

### Phase 6: Hardening, evaluation, deployment, and delivery

**Goal:** production-grade quality plus everything the university submission needs.
**Tasks**

1. Security review against the checklist in Section 8.2; dependency audit; secrets scan.
2. Full test pass: unit, API, e2e (Playwright critical paths), accessibility, visual regression for key pages.
3. Performance work: bundle analysis, code splitting, image and font optimisation, HTTP caching, DB query review.
4. Deploy: web, API, and MongoDB Atlas; environment configuration; health checks; basic uptime monitoring; error tracking (Sentry or equivalent, with PII scrubbing).
5. **Data finalisation:** the owner completes every `needsReview` item for BSES from the official roadmap; a faculty member or senior student reviews course-skill mappings and career profiles; `reviewStatus` set to `reviewed`; bump `dataVersion`.
6. Run the evaluation study (Section 9) and generate the results tables.
7. Produce the delivery pack: README with architecture diagram, ERD, API docs link, screenshots, demo script, user guide, limitations, future work.
   **Deliverables:** live URL, tagged release `v1.0.0`, `docs/` delivery pack, evaluation report data.
   **Acceptance criteria**

- CI green; coverage at least 80% overall and at least 95% on `packages/engine`.
- No high or critical vulnerabilities in `npm audit` or an explained exception.
- Lighthouse targets from Phase 4 hold on the deployed site.
- BSES `dataConfidence` is `verified` (or the remaining gaps are listed in the UI and the report).
- A fresh clone runs with `docker compose up` and one seed command, as documented.
  **Codex prompt**

```text
Implement Phase 6 from docs/SPEC.md. Run the security checklist in section 8.2 and fix findings. Add Playwright
e2e for the critical paths (intake, results, what-if, compare, admin edit), axe checks, and visual regression for
key pages. Optimise bundle and caching. Prepare deployment configs for Vercel/Netlify (web), Render/Railway (API)
and MongoDB Atlas, with health checks and PII-scrubbed error tracking. Generate docs/delivery pack: README with
architecture diagram (Mermaid), ERD, API summary, screenshots, demo script and limitations. Add scripts that
export evaluation data (feedback, golden-set agreement) to CSV. List every remaining needsReview data item in
docs/open-data-items.md.
```

---

## 8. Quality bar

### 8.1 Definition of done (every task)

Typed with no `any` without justification · validated inputs · tests added or updated · no console errors or warnings · accessible by keyboard · works at 320px · copy reviewed · docs updated.

### 8.2 Security checklist

- Secrets only in environment variables; `.env` ignored; secret scanning in CI.
- Passwords hashed (Argon2id or bcrypt with a safe cost); constant-time comparisons; generic auth error messages.
- Cookies: httpOnly, Secure in production, SameSite=Lax; CSRF protection for state-changing requests.
- Strict CORS allow-list; Helmet with a real Content Security Policy; no inline scripts.
- NoSQL-injection protection (sanitise operators in input; validate types with Zod).
- Rate limits on auth and LLM endpoints; request size limits; pagination caps.
- Admin routes: role check, audit log, no mass-assignment (explicit field allow-lists).
- LLM safety: user text is data, never instructions; strip it from system prompts; schema-validate the output; never send emails or IDs.
- Privacy: anonymous snapshots expire; account deletion endpoint removes all user data; a short privacy note in the footer.

### 8.3 Performance budgets

JS under 180KB gzipped on the landing route; route-level code splitting; fonts subset and preloaded; API p95 under 300ms for recommendations; static data cached with ETag; no N+1 queries.

---

## 9. Evaluation and report material

This is what makes the project defensible in front of an examiner.

1. **Gold-set agreement.** Ask 5 to 8 UOL seniors, graduates, or faculty to rank their top 3 careers for 10 sample student profiles (from Phase 3 fixtures plus real volunteers). Report **top-1, top-3 hit rate** and **Kendall's tau** between the engine ranking and the human ranking.
2. **Ablation study.** Compare: (a) roadmap-only, (b) self-skills-only, (c) combined, (d) combined without the core gate. Report the change in agreement.
3. **Usability.** 10 to 15 students complete the task; record completion time and a **System Usability Scale (SUS)** score; capture "does this ranking look right?" feedback through the built-in feedback widget.
4. **Data quality.** Report counts from `data:report` before and after review: verified courses, mappings reviewed, careers backed by job-posting evidence.
5. **Limitations to state openly.** Roadmaps change by intake year; course-to-skill priors are expert estimates; the career catalogue is a curated sample, not the whole market; match percentages are similarity estimates.
6. **Future work.** Live roadmap sync with university data, CV or transcript upload, more UOL faculties, labour-market data feeds, multi-university support, A/B testing of weights against placement outcomes.

Suggested report outline: Introduction · Related work (career recommender systems, content-based filtering, skills ontologies such as O\*NET and ESCO) · Requirements · Data (Section 2 and 3) · Method (Section 4) · System design (Section 5) · UI/UX (Section 6) · Evaluation (this section) · Limitations and ethics · Conclusion.

---

## 10. Appendices

### Appendix A: `AGENTS.md`

Copy into the repo root.

```markdown
# AGENTS.md: Tracepath

## Project

MERN + TypeScript monorepo. Career recommender for University of Lahore students. Full spec: docs/SPEC.md.

## Standing rules

1. Work on ONE phase at a time as defined in docs/SPEC.md section 7. Do not build ahead.
2. Data honesty: never invent UOL courses, credit hours, semesters or career facts. Unknown = null + needsReview.
3. Recommendation scores come only from packages/engine (deterministic, pure, no I/O). LLMs may explain, never score.
4. UI must follow docs/SPEC.md section 6, including the anti-"vibe-coded" checklist (6.2). No gradients, emoji icons,
   generic card grids, unmodified component-library styling, or placeholder copy.
5. TypeScript strict. Validate all external input with Zod schemas from packages/shared.
6. Every change ships with tests. Run `npm run lint && npm run typecheck && npm test && npm run data:validate` before finishing.
7. Accessibility is a requirement (WCAG 2.2 AA), not a polish step.
8. Secrets only via environment variables. Never commit .env.
9. At the end of each phase write docs/phase-N-notes.md (decisions, trade-offs, known gaps).

## Commands

- `npm run dev` (web + api) · `npm run seed` · `npm run data:validate` · `npm run data:report`
- `npm test` · `npm run test:e2e` · `npm run lint` · `npm run typecheck`
```

### Appendix B: environment variables (`.env.example`)

```bash
NODE_ENV=development
PORT=4000
WEB_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/tracepath
JWT_SECRET=change-me-long-random
COOKIE_DOMAIN=
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300
ENABLE_LLM_EXPLANATIONS=false
NVIDIA_API_KEY=
LLM_MODEL=nvidia/llama-3.1-nemotron-70b-instruct
ENABLE_SEMANTIC_SKILLS=false
SENTRY_DSN=
```

### Appendix C: worked scoring example (use as a test fixture)

Student: BSES, finished Semesters 1 to 3 and Data Structures and Algorithms; no self-reported skills.

- `digital_logic`: Digital Logic Design completed → 0.6.
- `microcontrollers`: Introduction to Embedded Systems → 0.3.
- `embedded_firmware`: Introduction to Embedded Systems → 0.2.
- `c_cpp`: Programming Fundamentals 0.35 + Object-Oriented Design 0.2 = 0.55.
- `comm_protocols`, `rtos`, `device_drivers`: 0 (courses not yet taken).

Career `embedded-firmware-engineer` (core r = 0.6, w = 5; important r = 0.5, w = 3; bonus r = 0.4, w = 1):

- Core coverage: c_cpp 0.55/0.6 = 0.917; microcontrollers 0.3/0.6 = 0.5; embedded_firmware 0.2/0.6 = 0.333; comm_protocols 0; digital_logic 1.0.
- Core gate: `comm_protocols` coverage 0 < 0.25, so the cap of 0.70 applies if the raw score exceeds it.
- Important: rtos 0; device_drivers 0; circuit_analysis 0.6/0.5 → 1.0.
- Bonus: python 0 (Python for Embedded Systems is Semester 6); low_power_design 0; git 0; embedded_security 0.
- Raw = (5×(0.917+0.5+0.333+0+1.0) + 3×(0+0+1.0) + 1×0) / (5×5 + 3×3 + 1×4) = (13.75 + 3) / 38 = **0.441 → 44%**.
- After completing all remaining roadmap courses, the projected value must be materially higher; Codex records the exact figure from the engine as a regression fixture.

### Appendix D: glossary

**Roadmap**: UOL's semester-by-semester course plan for a degree. **Skill level**: 0 to 1 estimate of competence in one skill. **Coverage**: how much of a career's required level for a skill the student already has. **Core gate**: cap applied when a defining skill is missing. **Projected match**: match if the student completes the rest of the roadmap. **Marginal gain**: change in match caused by one extra course, project, or skill.

---

_End of specification._
