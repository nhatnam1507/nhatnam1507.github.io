// Content layer: the CV itself, and the single source of truth for both the
// portfolio (/) and the printable CV (/cv). Pure data, no logic.
// After editing, run `npm run validate`; CI rebuilds the PDF from this file.
import type { Profile } from '@/domain/types';

export const profile: Profile = {
  name: 'Nam Nguyen Nhat',
  title: 'Senior Software Engineer',
  tagline: 'Backend · Cloud · DevOps',
  location: 'Ha Noi, Vietnam',
  careerStart: '2020-09-01',
  contact: {
    email: 'nhatnam.150798@gmail.com',
    phone: '0333921555',
    linkedin: 'linkedin.com/in/nhatnam1507',
    github: 'github.com/nhatnam1507',
  },
  summary:
    'A versatile, hardworking individual, driven to meet or exceed a company’s expectations and deliver high-quality software products. Experienced in backend development and deployment across the full software development life cycle. Offers a strong background in creative problem-solving and a proven ability to multi-task and prioritize in fast-paced, high-pressure environments.',

  experience: [
    {
      role: 'Senior Software Engineer',
      company: 'Andpad Vietnam',
      description:
        'IoT services inside the ANDPAD ecosystem that let users manage devices and monitor their status from a web-based dashboard.',
      teamSize: '3–5',
      location: 'Hanoi, Vietnam',
      start: 'Mar 2026',
      end: 'Present',
      bullets: [
        'Developed microservice APIs with Go and gRPC, enabling reliable, high-performance internal communication and supporting thousands of IoT devices.',
        'Developed an API for the internal frontend team with Go and GraphQL, simplifying data access and integration.',
        'Deployed services to AWS (EC2/ECS/EKS, Lambda, S3/RDS) with GitHub Actions, making releases smooth and reliable.',
        'Monitored production systems with Datadog, resolving issues and maintaining system stability.',
      ],
      tags: ['Go', 'gRPC', 'GraphQL', 'MySQL', 'AWS (EKS, Lambda)', 'GitHub Actions', 'Datadog'],
      // portfolio-only fields: timeline label, one-line story, headline metric
      label: 'Andpad',
      highlight:
        'gRPC and GraphQL services on AWS (ECS/EKS, Lambda), shipped through GitHub Actions and watched with Datadog.',
      impact: { value: 'gRPC', label: 'calls between internal microservices' },
    },
    {
      role: 'Software Engineer',
      company: 'Rikkeisoft',
      project: 'Synapse ITS',
      description:
        'A cloud platform for intelligent transportation systems that collects and manages data from roadside IoT devices.',
      teamSize: '6–10',
      location: 'Hanoi, Vietnam',
      start: 'May 2025',
      end: 'Feb 2026',
      bullets: [
        'Implemented single sign-on with OIDC, letting users log in through Okta, Keycloak, Google or Microsoft.',
        'Developed data-routing services with Go and Google Cloud Pub/Sub, streaming data from a high-volume IoT device fleet.',
        'Developed Go parsers to decode IoT byte-stream data, improving processing accuracy and scalability.',
        'Developed unit tests with Go’s testing package and Testify, catching bugs early in development.',
        'Refactored and extended the test suite with Go, improving test quality and raising code coverage above 90%.',
      ],
      tags: ['Go', 'Multi-IdP SSO', 'GCP Pub/Sub', 'IoT', 'Testify'],
      label: 'Synapse ITS',
      highlight:
        'OIDC single sign-on across Okta, Keycloak, Google and Microsoft, plus Go pipelines streaming IoT data into Pub/Sub.',
      impact: { value: '90%+', label: 'test coverage after refactor' },
    },
    {
      role: 'DevOps Engineer',
      company: 'Rikkeisoft',
      project: 'Data Dynamics',
      description:
        'A microservice platform for enterprise data management, delivered on-prem through an automated installer.',
      teamSize: '11–20',
      location: 'Hanoi, Vietnam',
      start: 'Nov 2023',
      end: 'May 2025',
      bullets: [
        'Built CI/CD pipelines across multiple projects with Azure DevOps and Python, automating deployments and cutting manual work by about 80%.',
        'Established a branching strategy with Git, aligning multiple teams on one standard workflow.',
        'Built a platform installer with Ansible and Python, automating on-prem delivery and ensuring consistent environment setup.',
        'Set up centralized logging and monitoring with the ELK stack, Grafana and Prometheus, enabling early issue detection.',
        'Built event producers and consumers with Java (Spring) and Kafka, enabling real-time data exchange between microservices.',
        'Integrated authentication into the REST API server with Okta, securing and controlling access.',
        'Managed sprint planning and task delegation with Jira, keeping delivery on schedule.',
      ],
      tags: ['Java Spring', 'Python', 'Azure DevOps', 'Ansible', 'Kafka', 'ELK/Grafana/Prometheus', 'Okta', 'Jira'],
      label: 'Data Dynamics',
      highlight:
        'CI/CD across projects, an Ansible platform installer, ELK + Grafana + Prometheus observability and Kafka messaging.',
      impact: { value: 'CI/CD', label: 'pipelines standardised across projects' },
    },
    {
      role: 'Software Engineer',
      company: 'Rikkeisoft',
      project: 'AllianceBernstein',
      description:
        'Modernising a legacy financial application for a global asset manager: from VMs and SVN to Kubernetes and Git.',
      teamSize: '6–10',
      location: 'Hanoi, Vietnam',
      start: 'Feb 2023',
      end: 'Sep 2024',
      bullets: [
        'Maintained the core application with C#/.NET and C/C++, resolving high-priority customer incidents and sustaining uptime.',
        'Led the migration from SVN to Git, moving three teams to a modern version-control workflow.',
        'Migrated a legacy application from VMs to Kubernetes (AKS) with a lift-and-shift approach, improving scalability.',
        'Built CI/CD pipelines with Liquibase for the application and multiple MSSQL databases, automating deployment end to end.',
      ],
      tags: ['C#/.NET', 'C/C++', 'AKS', 'Kubernetes', 'Liquibase', 'MSSQL', 'Git'],
      label: 'AllianceBernstein',
      highlight:
        'Led SVN → Git for three teams, lifted a legacy app from VMs to AKS and automated MSSQL releases with Liquibase.',
      impact: { value: 'VM→K8s', label: 'lift-and-shift to AKS' },
    },
    {
      role: 'Software Engineer',
      company: 'Rikkeisoft',
      project: 'Welby',
      description:
        'A healthcare data backend rebuilt on the FHIR standard so medical records can be exchanged between systems.',
      teamSize: '3–5',
      location: 'Hanoi, Vietnam',
      start: 'Feb 2023',
      end: 'Aug 2023',
      bullets: [
        'Designed a database schema with PostgreSQL and the FHIR standard, enabling medical data exchange between systems.',
        'Developed unit tests for the new schema with Go, catching data issues early.',
        'Built custom migration tools with Go, moving all data without loss.',
        'Built an API repository layer with Go and PostgreSQL, enabling reliable data access.',
      ],
      tags: ['Go', 'PostgreSQL', 'FHIR', 'Data migration'],
      label: 'Welby',
      highlight:
        'Designed a FHIR-based healthcare schema and wrote Go migration tools that moved the data without loss.',
      impact: { value: '0', label: 'records lost in migration' },
    },
    {
      role: 'Software Engineer',
      company: 'Toshiba Software Development',
      description: 'Toshiba’s document-recognition engine for digitising paper forms in enterprise workflows.',
      teamSize: '6–10',
      location: 'Hanoi, Vietnam',
      start: 'May 2022',
      end: 'Feb 2023',
      bullets: [
        'Maintained the core OCR engine with C/C++, supporting paper-form recognition in enterprise workflows.',
        'Built a REST API on top of the OCR engine with Java (Spring), making it available to other services.',
        'Built a proof-of-concept CI/CD pipeline with AWS, demonstrating the value of automated deployments.',
      ],
      tags: ['C/C++', 'OCR', 'Java Spring', 'AWS'],
      label: 'OCR engine',
      highlight: 'Maintained a C/C++ OCR engine, exposed it through a Spring REST API and prototyped CI/CD to AWS.',
      impact: { value: 'C++→API', label: 'engine served as a REST service' },
    },
    {
      role: 'Software Engineer',
      company: 'Toshiba Software Development',
      description: 'A SCADA system for monitoring and controlling power-grid substations.',
      teamSize: '3–5',
      location: 'Hanoi, Vietnam',
      start: 'Sep 2020',
      end: 'May 2022',
      bullets: [
        'Maintained a SCADA server system with C/C++, ensuring reliable operation in an industrial environment.',
        'Redesigned data processing with a C/C++ multithreaded thread pool, improving performance by 20%.',
        'Developed unit test plans with GTest, validating system functionality.',
      ],
      tags: ['C/C++', 'SCADA', 'Multithreading', 'GTest'],
      label: 'SCADA',
      highlight: 'Kept an industrial SCADA server running reliably and sped it up with a C/C++ thread-pool redesign.',
      impact: { value: '+20%', label: 'processing performance' },
    },
  ],

  education: [
    {
      school: 'Hanoi University of Science and Technology',
      degree: 'BS in Automation Engineering Technology',
      start: 'Sep 2016',
      end: 'May 2020',
    },
  ],

  certificates: [
    {
      name: 'IELTS Academic',
      short: 'Academic English',
      issuer: 'British Council',
      id: '26VN528368NGUN002A',
      date: 'Aug 2026 – Aug 2028',
      badge: '6.0',
    },
    {
      name: 'AWS Certified Solutions Architect – Associate',
      short: 'Solutions Architect',
      issuer: 'Amazon Web Services',
      id: 'EP2SK0FCW2QQQWWR',
      date: 'May 27, 2023',
      badge: 'SAA',
    },
    {
      name: 'AWS Certified Cloud Practitioner',
      short: 'Cloud Practitioner',
      issuer: 'Amazon Web Services',
      id: 'EJQ8R24KZBF110C9',
      date: 'Sep 24, 2022',
      badge: 'CCP',
    },
    {
      name: 'TOEIC',
      short: 'English proficiency',
      issuer: 'ETS',
      id: '810 / 990',
      date: 'Jan 2021 – Jan 2023',
      badge: '810',
    },
  ],

  skills: {
    core: ['Golang', 'PostgreSQL', 'Docker', 'Kubernetes (Helm)', 'CI/CD & Git'],
    exploring: ['Python', 'AI harness'],
    groups: [
      { label: 'languages', items: ['Go', 'C / C++', 'Java (Spring)', 'SQL', 'Python'] },
      { label: 'cloud', items: ['AWS', 'Google Cloud', 'Azure AKS'] },
      { label: 'infra', items: ['Docker', 'Kubernetes', 'Helm', 'Ansible'] },
      { label: 'apis', items: ['gRPC', 'GraphQL', 'REST'] },
      { label: 'data', items: ['PostgreSQL', 'MSSQL', 'Kafka', 'Pub/Sub', 'Liquibase'] },
      { label: 'delivery', items: ['GitHub Actions', 'CI/CD', 'Git'] },
      { label: 'observability', items: ['Datadog', 'ELK', 'Grafana', 'Prometheus'] },
      { label: 'testing', items: ['Go testing', 'Testify', 'GTest'] },
    ],
  },
};
