\# CircuLink



\*\*Intelligent PET Waste Procurement, Optimization, and Material Traceability\*\*



Developed by Team CUVAVE — Institut Teknologi Del



!\[Status](https://img.shields.io/badge/Status-Proof%20of%20Concept-green)

!\[Python](https://img.shields.io/badge/Python-3.12-blue)

!\[JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow)

!\[Optimization](https://img.shields.io/badge/Optimization-MILP-teal)



\## Overview



CircuLink is a decision-support prototype designed to improve PET

plastic waste procurement and material traceability through

mathematical optimization and Digital Material Passports.



The system helps recycling businesses identify suitable material

suppliers, minimize procurement costs, reduce transportation

distances, and manage material quality requirements.



\## Project Background



\- Competition: Sustainable Industry Hack 2026

\- Track: Digital Circular Economy

\- Team: CUVAVE

\- Institution: Institut Teknologi Del



\## Key Features



\- Interactive procurement dashboard

\- Step-by-step user guidance

\- Multi-objective procurement optimization

\- Material quality and inventory management

\- Digital Material Passport

\- Material receiving and weight reconciliation

\- Replacement procurement recommendations

\- CSV export

\- Responsive desktop, tablet, and mobile interfaces



\## Technology Stack



| Component | Technology |

|---|---|

| Frontend | HTML5, CSS3, JavaScript |

| Optimization | Mixed-Integer Linear Programming |

| Computational Engine | Python, SciPy, NumPy |

| Data Analysis | Jupyter Notebook |

| Data Storage | CSV and JSON |

| Version Control | Git and GitHub |



\## System Workflow



1\. Define material demand and quality requirements.

2\. Review available PET material lots.

3\. Calculate the optimal procurement combination.

4\. Compare procurement costs and transportation distances.

5\. Review Digital Material Passports.

6\. Record received material weights.

7\. Reconcile discrepancies and recommend replacements.



\## Repository Structure



&#x20;   circulink/

&#x20;   ├── demo/                  # Interactive web prototype

&#x20;   ├── data/                  # Reference and simulation datasets

&#x20;   ├── hasil/                 # Computational validation results

&#x20;   ├── panduan/               # Project documentation

&#x20;   ├── Analisis\_CircuLink.ipynb

&#x20;   ├── mesin.py               # Optimization engine

&#x20;   ├── test\_mesin.py          # Unit tests

&#x20;   ├── uji.py                 # Scenario validation

&#x20;   ├── tekanan.py             # Sensitivity simulation

&#x20;   ├── uji\_web.cjs            # JavaScript engine validation

&#x20;   ├── uji\_antarmuka.py        # Interface testing

&#x20;   ├── requirements.txt

&#x20;   └── README.md



\## Getting Started



Clone the repository:



&#x20;   git clone https://github.com/aldifnbb/circulink.git

&#x20;   cd circulink



Create a virtual environment:



&#x20;   python -m venv .venv



Activate the environment on Windows:



&#x20;   .\\.venv\\Scripts\\Activate.ps1



Install dependencies:



&#x20;   python -m pip install -r requirements.txt



Run the interactive website:



&#x20;   python -m http.server 8081 --bind 127.0.0.1 --directory demo



Open http://localhost:8081 in your browser.



\## Computational Validation



The delivered prototype includes the following test results:



| Validation | Result |

|---|---|

| Unit testing | 14 tests passed |

| Optimization scenarios | 252 scenarios matched |

| Material reconciliation | 4 scenarios matched |

| Sensitivity simulation | 1,000 simulations |

| Responsive interface | 24 viewport widths tested |



Run the computational tests:



&#x20;   python test\_mesin.py

&#x20;   python uji.py

&#x20;   python tekanan.py

&#x20;   node uji\_web.cjs



\## Data and Limitations



CircuLink uses publicly available reference data and synthetic

procurement scenarios for computational validation.



The prototype has not yet undergone industrial field validation.

The current results demonstrate computational feasibility,

not guaranteed operational savings.



\## Development Roadmap



\- Industrial stakeholder validation

\- Real-world procurement data integration

\- Persistent database integration

\- Environmental impact assessment

\- Industrial pilot deployment



\## Development Team



\*\*CUVAVE — Institut Teknologi Del\*\*



\- Aldi Fahrel Nababan — Team Leader

\- Nahesson Sugos Nainggolan — Team Member

\- Marojahan Christian Cokiray Hutahaean — Team Member



\---



CircuLink — Connecting Waste to Industrial Value.



