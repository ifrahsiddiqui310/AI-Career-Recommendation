# BSES golden fixtures

The fixtures exercise the deterministic formulas against the checked-in BS Embedded Systems seed. Course IDs use lowercase kebab-case course titles. Each expected current score is computed as weighted coverage divided by total requirement weight, then applies the core gate and (where present) the 85/15 interest blend. Scores are rounded to integer percent for display.

| # | Student profile | Target career | Weighted coverage / total weight | Gate | Interest score | Expected |
|---:|---|---|---:|:---:|---:|---:|
| 1 | No completed courses | `embedded-firmware-engineer` | 0.000 / 38 = 0.0000 | yes | 0.000 | 0% |

## Fixture 1: No completed courses

Input: semester 1; 0 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): c_cpp 0.00, microcontrollers 0.00, embedded_firmware 0.00, comm_protocols 0.00, digital_logic 0.00, rtos 0.00, device_drivers 0.00, circuit_analysis 0.00, python 0.00, low_power_design 0.00, git_version_control 0.00, embedded_security 0.00.
Formula result: raw weighted coverage 0.0000; core gate applied; interest share 0.0000; final 0.0000 ? 0%.

| 2 | Semester 1 completed | `embedded-firmware-engineer` | 3.000 / 38 = 0.0789 | yes | 0.000 | 8% |

## Fixture 2: Semester 1 completed

Input: semester 2; 8 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): c_cpp 0.00, microcontrollers 0.00, embedded_firmware 0.00, comm_protocols 0.00, digital_logic 0.00, rtos 0.00, device_drivers 0.00, circuit_analysis 1.00, python 0.00, low_power_design 0.00, git_version_control 0.00, embedded_security 0.00.
Formula result: raw weighted coverage 0.0789; core gate applied; interest share 0.0000; final 0.0789 ? 8%.

| 3 | Semester 1 completed, Semester 2 in progress | `control-systems-engineer` | 8.875 / 39 = 0.2276 | yes | 0.000 | 23% |

## Fixture 3: Semester 1 completed, Semester 2 in progress

Input: semester 2; 14 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): control_systems 0.00, modeling_simulation 0.00, math_foundations 0.78, signal_processing 0.00, circuit_analysis 1.00, microcontrollers 0.00, python 0.00, sensors_actuators 0.00, numerical_computing 0.00, robotics_fundamentals 0.00, embedded_firmware 0.00.
Formula result: raw weighted coverage 0.2276; core gate applied; interest share 0.0000; final 0.2276 ? 23%.

| 4 | Through Semester 3 | `embedded-firmware-engineer` | 17.250 / 38 = 0.4539 | yes | 0.000 | 45% |

## Fixture 4: Through Semester 3

Input: semester 4; 19 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): c_cpp 0.92, microcontrollers 0.50, embedded_firmware 0.33, comm_protocols 0.00, digital_logic 1.00, rtos 0.00, device_drivers 0.00, circuit_analysis 1.00, python 0.50, low_power_design 0.00, git_version_control 0.00, embedded_security 0.00.
Formula result: raw weighted coverage 0.4539; core gate applied; interest share 0.0000; final 0.4539 ? 45%.

| 5 | Through Semester 4 | `rtos-embedded-software-engineer` | 17.883 / 40 = 0.4471 | yes | 0.000 | 45% |

## Fixture 5: Through Semester 4

Input: semester 5; 22 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): c_cpp 0.92, rtos 0.00, operating_systems 0.00, embedded_firmware 1.00, data_structures_algorithms 1.00, device_drivers 0.40, computer_architecture 0.00, comm_protocols 0.40, software_engineering 0.30, embedded_linux 0.00, testing_qa 0.00, git_version_control 0.00.
Formula result: raw weighted coverage 0.4471; core gate applied; interest share 0.0000; final 0.4471 ? 45%.

| 6 | Through Semester 6 | `embedded-linux-engineer` | 24.017 / 40 = 0.6004 | yes | 0.000 | 60% |

## Fixture 6: Through Semester 6

Input: semester 7; 31 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): linux 0.33, c_cpp 0.92, operating_systems 1.00, device_drivers 0.83, embedded_linux 0.00, computer_architecture 0.80, comm_protocols 1.00, git_version_control 0.00, devops_ci_cd 0.40, python 1.00, networking 0.00, embedded_security 1.00.
Formula result: raw weighted coverage 0.6004; core gate applied; interest share 0.0000; final 0.6004 ? 60%.

| 7 | Through Semester 6 with TinyML evidence | `edge-ai-tinyml-engineer` | 34.083 / 43 = 0.7000 | yes | 0.000 | 70% |

## Fixture 7: Through Semester 6 with TinyML evidence

Input: semester 7; 31 course statuses; 2 self-skill claims.

Coverage by skill (skillId: coverage): tinyml_edge_ai 1.00, ml_fundamentals 1.00, deep_learning 0.00, c_cpp 0.92, python 1.00, microcontrollers 1.00, numerical_computing 1.00, computer_vision 0.00, mlops 1.00, math_foundations 1.00, rtos 1.00, low_power_design 0.50, embedded_firmware 1.00.
Formula result: raw weighted coverage 0.7000; core gate applied; interest share 0.0000; final 0.7000 ? 70%.

| 8 | Strong ML self-skills, no completed hardware courses | `machine-learning-engineer` | 25.000 / 40 = 0.6250 | no | 0.000 | 63% |

## Fixture 8: Strong ML self-skills, no completed hardware courses

Input: semester 1; 0 course statuses; 5 self-skill claims.

Coverage by skill (skillId: coverage): ml_fundamentals 1.00, python 1.00, deep_learning 1.00, math_foundations 1.00, data_structures_algorithms 1.00, mlops 0.00, databases 0.00, numerical_computing 0.00, software_engineering 0.00, nlp 0.00, cloud_basics 0.00, generative_ai_agents 0.00.
Formula result: raw weighted coverage 0.6250; core gate not applied; interest share 0.0000; final 0.6250 ? 63%.

| 9 | Hardware evidence and interest in IoT | `iot-solutions-engineer` | 9.167 / 40 = 0.2292 | yes | 1.000 | 34% |

## Fixture 9: Hardware evidence and interest in IoT

Input: semester 4; 19 course statuses; 2 self-skill claims.

Coverage by skill (skillId: coverage): iot_connectivity 0.50, microcontrollers 1.00, sensors_actuators 0.00, comm_protocols 0.00, python 0.33, cloud_basics 0.00, networking 0.00, web_backend 0.00, iot_security 0.00, databases 0.00, web_frontend 0.00, tinyml_edge_ai 0.00.
Formula result: raw weighted coverage 0.2292; core gate applied; interest share 1.0000; final 0.3448 ? 34%.

| 10 | Through Semester 6 with Introduction to Embedded Systems skipped | `embedded-firmware-engineer` | 34.650 / 38 = 0.9118 | no | 0.000 | 91% |

## Fixture 10: Through Semester 6 with Introduction to Embedded Systems skipped

Input: semester 7; 31 course statuses; 0 self-skill claims.

Coverage by skill (skillId: coverage): c_cpp 0.92, microcontrollers 1.00, embedded_firmware 1.00, comm_protocols 0.83, digital_logic 1.00, rtos 0.80, device_drivers 1.00, circuit_analysis 1.00, python 1.00, low_power_design 0.50, git_version_control 0.00, embedded_security 1.00.
Formula result: raw weighted coverage 0.9118; core gate not applied; interest share 0.0000; final 0.9118 ? 91%.

## Scope notes

- Expected matches use the listed course contributions, grade factors, evidence factors, and career weights in Sections 3 and 4; no engine weights were tuned.
- Each golden assertion checks one hand-computable career score while recommend returns and ranks all 20 careers.
- For unselected electives whose pickCount is null, projected results assume one best-gain pick per pool because the official pick count is unknown.
- Project starter uplifts are used by what-if actions; they do not affect current or projected-at-graduation scores.
