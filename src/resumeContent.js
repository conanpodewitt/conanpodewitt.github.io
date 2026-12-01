export const experience = [
  {
    company: "Rocket Software",
    roles: [
      {
        title: "Software Engineer I",
        model: "mainframe",
        dates: "August 2026 – Present",
        place: "Perth, WA",
        bullets: [],
      },
      {
        title: "Software Engineering Intern · NextGen Academy",
        summary: "NextGen was an intensive academy in mainframe systems programming. I learned by writing programs, submitting jobs and navigating IBM Z through a 3270 terminal.",
        model: "terminal",
        dates: "February 2026 – August 2026",
        place: "Perth, WA",
        bullets: [
          "Practised low-level programming in High-Level Assembler (HLASM).",
          "Learned to describe and run batch jobs with JCL.",
          "Used REXX, DTL and IBM COBOL in exercises on building ISPF screens.",
          "Studied transaction processing in CICS and IMS, alongside Db2, IMS databases and Rocket Model 204 (SOUL).",
        ],
      },
    ],
  },
  {
    company: "Sir Charles Gairdner Hospital",
    roles: [
      {
        title: "Full-stack Developer",
        model: "djangoStack",
        dates: "April 2024 – January 2026",
        place: "Nedlands, Western Australia",
        bullets: [
          "Helped launch eMED2.",
          "Refactored legacy code to address security issues.",
          "Updated eMED’s external loan applet.",
          "Set up Vaultwarden for the Medical Technology and Physics team and documented how to deploy and verify it.",
        ],
      },
      {
        title: "Software Engineering Work Experience Student",
        dates: "January 2024 – March 2024",
        place: "Nedlands, Western Australia",
        bullets: [
          "I worked with the team on front-end components for the new NMHS eMED system, which is an internal web platform for managing medical equipment and staff.",
          "Reviewed and tested code from other team members through Git pull requests and handled merging approved branches into the main development branch.",
          "Contributed to smaller Med Tech projects, including research and development work on an in-house CPR Training Device.",
        ],
      },
    ],
  },
  {
    company: "City of Bayswater",
    roles: [
      {
        title: "Shift Supervisor",
        dates: "April 2024 – December 2024",
        place: "Embleton, Western Australia",
        bullets: [
          "I oversaw operations and coordinated instructor schedules in scenarios where flexibility and improvisation were required.",
          "Managed lesson flow, handled customer inquiries, and ensured safety protocols were followed throughout my domain.",
        ],
      },
      {
        title: "Swim Instructor",
        model: "paceClock",
        dates: "September 2020 – April 2024",
        place: "Embleton, Western Australia",
        bullets: [
          "I taught water safety and survival skills to students of various ages, along with squad swimming exercises.",
          "Stepped into session supervisor roles when needed and handled training and management of new instructors.",
          "Maintained clear communication between parents and students to avoid misunderstandings and ensure everyone was on the same page.",
        ],
      },
    ],
  },
];

export const education = [
  {
    school: "The University of Western Australia",
    credential: "Master of Professional Engineering, Software Engineering",
    dates: "July 2023 – November 2025",
  },
  {
    school: "The University of Western Australia",
    credential: "Bachelor of Science, Engineering Science",
    dates: "February 2020 – July 2023",
  },
];

export const projects = [
  { id: "pioneer-project", name: "Pioneer 3-AT", title: "Language-model control",
    meta: "July 2024 – May 2025 · The University of Western Australia",
    description: "I built a containerised ROS 2 system that connected camera captions, language-model prompts and robot commands. A caption described what the robot could see. The prompt combined that description with the instruction, and a separate component executed the resulting command.",
    model: "pioneer" },
  { id: "computing", name: "High-performance computing", title: "Multiplying sparse matrices",
    meta: "C · OpenMP · MPI",
    description: "I compared ways to multiply two randomly generated sparse matrices in C. OpenMP lets threads share the input matrices. With MPI, processes have separate memory and exchange data. The calculation stays the same across both approaches, which makes it a useful way to compare the cost of dividing up the work.",
    url: "https://github.com/conanpodewitt/omp-mpi-matrix-multiplier", model: "matrices" },
  { id: "ensemble", name: "Machine learning", title: "Ensemble classifiers",
    description: "I explored voting classifiers for tumour classification and random forests for face recognition.",
    url: "https://github.com/conanpodewitt/ensemble-learning" },
];

export const skills = [
  { area: "Robotics and AI", app: "projects", entry: "pioneer-project",
    items: ["ROS 2", "Language-model control", "Natural language processing"] },
  { area: "Machine learning", app: "projects", entry: "ensemble", items: ["Machine learning"] },
  { area: "Systems programming", app: "projects", entry: "computing",
    items: ["High-performance computing", "Parallel programming", "Distributed-memory programming"] },
  { area: "Mainframe development", app: "work", entry: "role-terminal",
    items: ["z/OS", "HLASM", "JCL", "REXX", "COBOL", "ISPF", "CICS", "IBM IMS", "Db2", "VSAM"] },
  { area: "Web development", app: "work", entry: "role-djangoStack",
    items: ["Django", "Full-stack development"] },
];
