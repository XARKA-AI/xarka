/*
 * Everything the careers pages say, in one place. The pages render it, and the build reads it to write
 * each page's own <head> and the Google JobPosting data (scripts/static-page-meta.ts). The emailer
 * (api/careers.ts) reads it too, outside Vite, so keep this file free of React and of imports.
 *
 * Adding a role: add it to JOBS and add its URL to public/sitemap.xml (a test checks they match).
 * Closing a role: remove both. Google penalises job data left up after a role is filled.
 */

export const APPLY_EMAIL = "rishi.gupta@xarka.in";

/** The opportunity an application names when it is not for a listed role. */
export const OPEN_APPLICATION = { slug: "open", title: "Open application" };

export const CAREERS_META = {
  path: "/careers",
  title: "Careers at Xarka | AI, Robotics & Engineering Jobs in Mumbai",
  description:
    "Join a multidisciplinary team of engineers and researchers advancing the frontiers of artificial intelligence, robotics, defence and industrial technology.",
};

export const BUILDING = [
  {
    title: "Industrial intelligence",
    text: "Entire manufacturing facilities replicated in software, with hundreds of interconnected machines, live operational data and AI systems capable of anticipating equipment failures.",
  },
  {
    title: "Defence & perception",
    text: "Advanced computer vision systems that combine optical and thermal imagery to provide real-time situational awareness in demanding environments.",
  },
  {
    title: "Robotics & physical AI",
    text: "Robots trained inside physically accurate simulations, learning to perform complex industrial tasks before deployment on real hardware.",
  },
  {
    title: "Intelligent infrastructure",
    text: "Digital representations of ports, industrial facilities and large public spaces that help operators understand, simulate and manage complex environments.",
  },
  {
    title: "Sovereign artificial intelligence",
    text: "Language models and AI infrastructure that organisations can deploy within their own environments, retaining control over their data and computing resources.",
  },
  {
    title: "Autonomous AI systems",
    text: "Networks of specialised AI agents capable of researching, reasoning, coordinating and executing complex professional workflows.",
  },
];

export const WHY_JOIN = [
  {
    title: "Get here early.",
    text: "The decisions we make today will shape the company we become. Join while individual engineers can still influence its architecture, products, culture and direction.",
  },
  {
    title: "Own entire problems.",
    text: "Take an idea from a whiteboard through research, prototyping, engineering and deployment. See what happens when something you've built meets the real world.",
  },
  {
    title: "Work beyond your discipline.",
    text: "Mechanical engineers working with AI researchers. Software engineers working with industrial machinery. Computer vision engineers working with robotics and simulation. We encourage engineers to develop expertise beyond their original specialisation.",
  },
  {
    title: "Work directly with the founders.",
    text: "Bring ideas, challenge assumptions and participate in decisions that determine what we build next.",
  },
  {
    title: "Grow with the company.",
    text: "We want the engineers who build our earliest systems to have the opportunity to lead the teams, products and engineering divisions that emerge from them.",
  },
];

export const CAREERS_FAQ = [
  {
    question: "Where is Xarka based?",
    answer:
      "Xarka AI Technologies is headquartered in Mumbai, Maharashtra, India. Our current openings are on-site positions in Mumbai.",
  },
  {
    question: "Does Xarka hire mechanical engineers for AI roles?",
    answer:
      "Yes. Our Founding Engineer and physical AI opportunities are particularly suited to engineers combining mechanical engineering, industrial experience, automation and artificial intelligence.",
  },
  {
    question: "Do I need a degree from an IIT or another premier institution?",
    answer:
      "We evaluate candidates on their technical ability, engineering judgement, experience and demonstrated work. We welcome applications from all educational backgrounds.",
  },
  {
    question: "Does Xarka hire fresh graduates?",
    answer:
      "Yes. Our research internships and open applications are suitable for promising early-career engineers with strong technical projects.",
  },
  {
    question: "What should I include in my application?",
    answer:
      "Your CV, relevant work experience and examples of things you've built. GitHub repositories, research papers, demonstration videos, technical portfolios and personal projects are welcome.",
  },
  {
    question: "Can I apply if I don't meet every listed requirement?",
    answer:
      "Yes. If you have strong fundamentals and can demonstrate your ability to learn and execute, we encourage you to apply.",
  },
];

export const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: CAREERS_FAQ.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

export type Job = {
  slug: string;
  title: string;
  discipline: string;
  location: string;
  workplace: string;
  address: { locality: string; region: string; country: string };
  employment: string;
  /** schema.org employmentType */
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACTOR" | "INTERN";
  /** text is what the page shows; min and max are rupees per unit, for Google */
  salary: { text: string; min: number; max: number; unit: "YEAR" | "MONTH" };
  equity?: string;
  /** YYYY-MM-DD, the day the role was first published */
  datePosted: string;
  metaTitle: string;
  metaDescription: string;
  /** Shown when the role is opened on /careers, and at the top of its own page unless it has an opportunity. */
  summary: string[];
  opportunity?: string[];
  sections: { title: string; items: string[] }[];
  notes: string[];
};

const MUMBAI = {
  location: "Mumbai, India",
  workplace: "On-site",
  address: { locality: "Mumbai", region: "Maharashtra", country: "IN" },
};

export const JOBS: Job[] = [
  {
    ...MUMBAI,
    slug: "founding-engineer",
    title: "Founding Engineer",
    discipline: "Mechanical Engineering · Industrial AI · Digital Twins",
    employment: "Full-time",
    employmentType: "FULL_TIME",
    salary: { text: "₹12–24 LPA", min: 1200000, max: 2400000, unit: "YEAR" },
    equity: "ESOPs",
    datePosted: "2026-12-19",
    metaTitle: "Founding Engineer – Mechanical Engineering & AI Jobs in Mumbai | Xarka",
    metaDescription:
      "Join Xarka in Mumbai as a Founding Engineer. Work on industrial AI, digital twins, machinery integration, robotics and predictive maintenance.",
    summary: [
      "We're looking for a mechanical engineer with industrial experience, an unusually broad technical appetite and the ability to bring machinery, electronics, software and artificial intelligence together.",
      "You'll work directly with the founders to establish Xarka's industrial engineering capabilities and develop the systems that connect physical machinery to our digital twin platform.",
    ],
    opportunity: [
      "Imagine walking into a manufacturing facility, understanding how every machine operates, connecting its equipment to a live digital replica, and developing AI systems that can predict failures, simulate operational changes and improve production.",
      "That's what we're building at Xarka.",
      "We're looking for a mechanical engineer who has spent time around real machinery and is equally fascinated by what artificial intelligence, robotics and software can do with it.",
      "As a Founding Engineer, you'll work directly with the founders to build our industrial digital twin capabilities from the ground up. You'll have a say in what we build, which technologies we use and how we solve some of our most challenging engineering problems.",
    ],
    sections: [
      {
        title: "You might be the person we're looking for if",
        items: [
          "You've worked in an industrial environment and constantly found yourself thinking about how things could be automated or improved.",
          "You've taught yourself programming, electronics, AI or another discipline outside your formal education.",
          "You enjoy taking things apart, understanding how they work and building something better.",
          "You've built personal projects, prototypes or engineering systems simply because you wanted to see if you could.",
          "You're comfortable starting with an unfamiliar problem and figuring out how to solve it.",
          "You want to move beyond traditional mechanical engineering and work at the intersection of physical systems and artificial intelligence.",
        ],
      },
      {
        title: "What you'll have the opportunity to build",
        items: [
          "Real-time digital twins of entire manufacturing facilities.",
          "AI-powered predictive maintenance systems.",
          "Computer vision systems for industrial safety and quality inspection.",
          "Physics-based simulations of machinery and industrial processes.",
          "Intelligent robotic and industrial automation systems.",
          "Hardware and software integrations connecting existing machinery to modern AI infrastructure.",
        ],
      },
      {
        title: "What you'll do",
        items: [
          "Study industrial machinery, manufacturing processes and plant operations.",
          "Integrate equipment, sensors, PLCs, SCADA systems and industrial IoT devices.",
          "Develop digital twins of machines, production lines and industrial facilities.",
          "Build predictive maintenance and equipment monitoring solutions.",
          "Explore robotics, automation, simulation and AI-driven engineering.",
          "Conduct site assessments and oversee technical implementations.",
          "Help determine our engineering architecture and technology roadmap.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "A background in mechanical engineering, mechatronics or a related discipline.",
          "Hands-on industrial, manufacturing or machinery experience.",
          "Strong engineering fundamentals and practical problem-solving ability.",
          "Familiarity with programming, preferably Python, and modern AI tools.",
          "A demonstrated ability to independently learn unfamiliar technologies.",
        ],
      },
    ],
    notes: [
      "Experience with CAD, industrial communication protocols, robotics, NVIDIA Isaac Sim, embedded systems or machine learning is valuable.",
      "We're particularly interested in engineers who have taught themselves skills outside their formal education and built things out of their own curiosity.",
    ],
  },
  {
    ...MUMBAI,
    slug: "robotics-simulation-engineer",
    title: "Robotics & Simulation Engineer",
    discipline: "Physical AI · Robotics · Simulation",
    employment: "Full-time",
    employmentType: "FULL_TIME",
    salary: { text: "₹5–15 LPA", min: 500000, max: 1500000, unit: "YEAR" },
    datePosted: "2026-12-19",
    metaTitle: "Robotics & Simulation Engineer Job in Mumbai | Xarka",
    metaDescription:
      "Robotics & Simulation Engineer at Xarka in Mumbai. Robotic manipulation, physics-based simulation, synthetic data and simulation-to-reality. ₹5–15 LPA.",
    summary: [
      "Build virtual environments where machines can learn, experiment and develop capabilities before entering the physical world.",
      "You'll work on robotic manipulation, industrial automation and simulation-driven development, helping establish Xarka's capabilities in physical AI.",
    ],
    sections: [
      {
        title: "What you'll do",
        items: [
          "Develop physics-based robotic simulations.",
          "Build and test robotic manipulation and automation systems.",
          "Generate synthetic training data for computer vision and robotics.",
          "Explore reinforcement learning and simulation-to-reality transfer.",
          "Model industrial environments and manufacturing processes.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "Experience in robotics, mechanical engineering, computer science or control systems.",
          "Proficiency in Python or C++.",
          "Understanding of kinematics, dynamics and control theory.",
          "Experience with Isaac Sim, ROS 2, MuJoCo, Gazebo or comparable platforms.",
          "A portfolio of practical robotics or simulation projects.",
        ],
      },
    ],
    notes: [],
  },
  {
    ...MUMBAI,
    slug: "computer-vision-engineer",
    title: "Computer Vision Engineer",
    discipline: "Machine Perception · Defence · Edge AI",
    employment: "Full-time",
    employmentType: "FULL_TIME",
    salary: { text: "₹5–15 LPA", min: 500000, max: 1500000, unit: "YEAR" },
    datePosted: "2026-12-19",
    metaTitle: "Computer Vision Engineer Job in Mumbai | Xarka",
    metaDescription:
      "Computer Vision Engineer at Xarka in Mumbai. Real-time detection and tracking, optical and thermal imagery, edge deployment and defence. ₹5–15 LPA.",
    summary: [
      "Develop the visual intelligence that allows machines to interpret their surroundings, understand complex environments and respond to changing conditions.",
      "Your work will span industrial safety, autonomous systems, infrastructure monitoring and defence applications.",
    ],
    sections: [
      {
        title: "What you'll do",
        items: [
          "Develop real-time object detection, segmentation and tracking systems.",
          "Work with optical, thermal and multi-camera imagery.",
          "Build computer vision solutions for industrial monitoring and inspection.",
          "Optimise deep learning models for edge deployment.",
          "Develop training pipelines using real and synthetic datasets.",
          "Evaluate model performance under challenging environmental conditions.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "Strong foundations in computer vision and deep learning.",
          "Proficiency in Python, PyTorch and OpenCV.",
          "Experience training and deploying vision models.",
          "Understanding of camera geometry, image processing and model optimisation.",
        ],
      },
    ],
    notes: [
      "Experience with CUDA, TensorRT, NVIDIA Jetson or sensor fusion is valuable.",
    ],
  },
  {
    ...MUMBAI,
    slug: "ai-research-engineer",
    title: "AI Research Engineer",
    discipline: "Foundation Models · Multimodal AI · Autonomous Agents",
    employment: "Full-time",
    employmentType: "FULL_TIME",
    salary: { text: "₹5–15 LPA", min: 500000, max: 1500000, unit: "YEAR" },
    datePosted: "2026-12-19",
    metaTitle: "AI Research Engineer Job in Mumbai | Xarka",
    metaDescription:
      "AI Research Engineer at Xarka in Mumbai. Language models, multimodal architectures, reasoning systems and specialised AI agents. ₹5–15 LPA.",
    summary: [
      "Help develop the underlying intelligence powering Xarka's products.",
      "You'll experiment with language models, multimodal architectures, reasoning systems and specialised AI agents, taking promising research into production.",
    ],
    sections: [
      {
        title: "What you'll do",
        items: [
          "Research and develop domain-specific language models.",
          "Build multi-agent reasoning and orchestration systems.",
          "Experiment with fine-tuning, reinforcement learning and model distillation.",
          "Develop evaluation frameworks for accuracy, reliability and reasoning.",
          "Optimise inference performance and computational efficiency.",
          "Explore models capable of reasoning across text, images, video and structured data.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "Strong mathematical and machine learning fundamentals.",
          "Proficiency in Python and modern deep learning frameworks.",
          "Experience working with transformers and language models.",
          "An ability to read, reproduce and extend research papers.",
          "Evidence of independent experimentation and original technical work.",
        ],
      },
    ],
    notes: [
      "Research publications, open-source contributions and independently developed models are particularly welcome.",
    ],
  },
  {
    ...MUMBAI,
    slug: "forward-deployed-engineer",
    title: "Forward Deployed Engineer",
    discipline: "Applied AI · Industrial Systems · Enterprise Engineering",
    employment: "Full-time",
    employmentType: "FULL_TIME",
    salary: { text: "₹5–15 LPA", min: 500000, max: 1500000, unit: "YEAR" },
    datePosted: "2026-12-19",
    metaTitle: "Forward Deployed Engineer Job in Mumbai | Xarka",
    metaDescription:
      "Forward Deployed Engineer at Xarka in Mumbai. Build and deploy AI systems with industrial and enterprise teams, on site. ₹5–15 LPA.",
    summary: [
      "Work at the point where Xarka's technology meets the real world.",
      "You'll enter unfamiliar industries, understand how complex organisations operate and build software and AI systems around their most consequential engineering problems.",
    ],
    sections: [
      {
        title: "What you'll do",
        items: [
          "Work directly with industrial and enterprise teams.",
          "Understand operational workflows, infrastructure and technical constraints.",
          "Design and prototype AI-powered solutions.",
          "Integrate Xarka's products with existing enterprise and industrial systems.",
          "Take responsibility for implementation, testing and deployment.",
          "Translate recurring field problems into new product capabilities.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "Strong software engineering and systems-thinking ability.",
          "Experience with Python, APIs, databases and application development.",
          "The ability to understand unfamiliar industries quickly.",
          "Confidence working directly with technical and business stakeholders.",
          "A willingness to travel to deployment sites when required.",
        ],
      },
    ],
    notes: [],
  },
  {
    ...MUMBAI,
    slug: "founders-office-engineering",
    title: "Founder's Office – Engineering",
    discipline: "Special Projects · Research · Rapid Prototyping",
    employment: "Full-time",
    employmentType: "FULL_TIME",
    salary: { text: "₹5–15 LPA", min: 500000, max: 1500000, unit: "YEAR" },
    datePosted: "2026-12-19",
    metaTitle: "Founder's Office, Engineering: Job in Mumbai | Xarka",
    metaDescription:
      "Founder's Office, Engineering at Xarka in Mumbai. Special projects, research and rapid prototyping with the founders. ₹5–15 LPA.",
    summary: [
      "Some of the most interesting engineering problems at Xarka don't belong to an existing department.",
      "You'll work directly with the founders to explore emerging technologies, investigate new product opportunities and turn technically ambitious ideas into working prototypes.",
    ],
    sections: [
      {
        title: "What you'll do",
        items: [
          "Investigate emerging technologies and assess their commercial applications.",
          "Build proof-of-concept systems across software, hardware and AI.",
          "Evaluate technical feasibility, engineering complexity and development costs.",
          "Experiment with research papers, open-source projects and new development tools.",
          "Take early-stage projects from initial exploration to working demonstrations.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "Exceptional technical curiosity and independent learning ability.",
          "A broad understanding of engineering, software and artificial intelligence.",
          "The ability to build working prototypes quickly.",
          "Strong analytical thinking and clear communication.",
          "A history of pursuing ambitious personal projects.",
        ],
      },
    ],
    notes: [
      "You might be an engineer who has built a drone, trained a neural network, designed a mechanical assembly and launched a software product, all within the same year.",
      "We'd like to meet you.",
    ],
  },
  {
    ...MUMBAI,
    slug: "research-intern-physical-ai",
    title: "Research Intern – Physical AI",
    discipline: "Robotics · Simulation · Machine Intelligence",
    employment: "Internship",
    employmentType: "INTERN",
    salary: { text: "₹15,000–30,000/month", min: 15000, max: 30000, unit: "MONTH" },
    datePosted: "2026-12-19",
    metaTitle: "Research Intern, Physical AI: Internship in Mumbai | Xarka",
    metaDescription:
      "Physical AI research internship at Xarka in Mumbai for students and recent graduates. Robotics, simulation and computer vision. ₹15,000–30,000/month.",
    summary: [
      "For students and early-career engineers who want to experiment with the technologies shaping the next generation of intelligent machines.",
    ],
    sections: [
      {
        title: "What you'll do",
        items: [
          "Build robotic simulations and experimental AI systems.",
          "Develop synthetic datasets and computer vision experiments.",
          "Reproduce research papers and evaluate emerging techniques.",
          "Prototype applications combining mechanical engineering and machine learning.",
          "Contribute to ongoing engineering and research projects.",
        ],
      },
      {
        title: "What we're looking for",
        items: [
          "Students or recent graduates in engineering, mathematics, physics or computer science.",
          "Working knowledge of Python or C++.",
          "A strong interest in robotics, AI or simulation.",
          "Evidence of independent technical projects and experimentation.",
        ],
      },
    ],
    notes: [],
  },
];

export const jobPath = (job: Job) => `/careers/${job.slug}`;

export const payLine = (job: Job) => (job.equity ? `${job.salary.text} + ${job.equity}` : job.salary.text);

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const paragraph = (text: string) => `<p>${escapeHtml(text)}</p>`;
const list = (title: string, items: string[]) =>
  `${paragraph(title)}<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;

/** Google JobPosting data. Its description must say what the visible page says, so it is built from the same text. */
export const jobPostingSchema = (job: Job, siteUrl: string) => ({
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: job.title,
  description: [
    paragraph(`${job.discipline}. ${job.location}. ${job.employment}. ${job.workplace}. ${payLine(job)}.`),
    ...(job.opportunity ?? job.summary).map(paragraph),
    ...job.sections.map((section) => list(section.title, section.items)),
    ...job.notes.map(paragraph),
  ].join(""),
  identifier: { "@type": "PropertyValue", name: "Xarka", value: job.slug },
  datePosted: job.datePosted,
  employmentType: job.employmentType,
  baseSalary: {
    "@type": "MonetaryAmount",
    currency: "INR",
    value: {
      "@type": "QuantitativeValue",
      minValue: job.salary.min,
      maxValue: job.salary.max,
      unitText: job.salary.unit,
    },
  },
  ...(job.equity && { jobBenefits: job.equity }),
  /** The whole application is made in the popup on this page. */
  directApply: true,
  hiringOrganization: {
    "@type": "Organization",
    name: "Xarka",
    sameAs: siteUrl,
    logo: `${siteUrl}/xarka_logo.png`,
  },
  jobLocation: {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      addressLocality: job.address.locality,
      addressRegion: job.address.region,
      addressCountry: job.address.country,
    },
  },
  url: `${siteUrl}${jobPath(job)}`,
});
