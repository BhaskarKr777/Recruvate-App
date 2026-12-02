import { appParams } from '@/lib/app-params';
import { getCandidateBasePath } from '@/lib/candidateSlug';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { compressVideoIfNeeded, AUTO_COMPRESS_THRESHOLD_BYTES } from '@/lib/videoCompress';

const { appId } = appParams;

// Seed jobs for local offline development / preview
const INITIAL_JOBS = [
  {
    id: "job-1",
    title: "Senior Technical Recruiter",
    company: "Recruvate Pan India",
    department: "Human Resources",
    location: "Mumbai · Hybrid",
    type: "Full-time",
    salary_range: "₹12,00,000 - ₹18,00,000",
    skills: ["Tech Hiring", "Executive Search", "ATS", "Talent Sourcing"],
    description: "Lead technical recruitment for high-growth tech startups and unicorns across Pan India.",
    open_positions: 2,
    experience_level: "3-5 years",
    work_mode: "Hybrid",
    deadline: "2026-12-15",
    is_active: true,
    views_count: 248,
    applicants_count: 6,
    created_date: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: "job-2",
    title: "Lead Frontend Engineer (React)",
    company: "Fintech Partner Unicorn",
    department: "Engineering",
    location: "Bengaluru · On-site",
    type: "Full-time",
    salary_range: "₹24,00,000 - ₹35,00,000",
    skills: ["React", "TypeScript", "Tailwind CSS", "Architecture", "PWA"],
    description: "Architect candidate-facing and recruiter portals using modern React, Tailwind, and performant web technologies.",
    open_positions: 3,
    experience_level: "5+ years",
    work_mode: "On-site",
    deadline: "2026-12-20",
    is_active: true,
    views_count: 412,
    applicants_count: 8,
    created_date: new Date(Date.now() - 86400000 * 3).toISOString()
  },
  {
    id: "job-3",
    title: "People & Culture Specialist",
    company: "Recruvate Spotlight",
    department: "Human Resources",
    location: "Delhi NCR · Hybrid",
    type: "Full-time",
    salary_range: "₹9,00,000 - ₹14,00,000",
    skills: ["HR Operations", "Employee Experience", "Talent Acquisition"],
    description: "Drive people programs, onboarding excellence, and candidate experience for executive roles.",
    open_positions: 1,
    experience_level: "2-4 years",
    work_mode: "Hybrid",
    deadline: "2026-12-10",
    is_active: true,
    views_count: 185,
    applicants_count: 3,
    created_date: new Date(Date.now() - 86400000 * 5).toISOString()
  },
  {
    id: "job-4",
    title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    department: "Engineering",
    location: "Remote · India",
    type: "Full-time",
    salary_range: "₹18,00,000 - ₹28,00,000",
    skills: ["React", "Node.js", "PostgreSQL", "REST APIs"],
    description: "Build robust recruiter APIs and candidate pipelines connecting thousands of applicants daily.",
    open_positions: 2,
    experience_level: "3-5 years",
    work_mode: "Remote",
    deadline: "2026-12-30",
    is_active: true,
    views_count: 320,
    applicants_count: 5,
    created_date: new Date(Date.now() - 86400000 * 7).toISOString()
  },
  {
    id: "job-5",
    title: "Senior Product Designer",
    company: "Consumer Tech Partner",
    department: "Design",
    location: "Bengaluru · Hybrid",
    type: "Full-time",
    salary_range: "₹20,00,000 - ₹30,00,000",
    skills: ["Product Design", "Figma", "Design Systems", "User Research"],
    description: "Design mobile-first job search flows, video-first applicant experiences, and recruiter tools.",
    open_positions: 1,
    experience_level: "4-6 years",
    work_mode: "Hybrid",
    deadline: "2026-12-18",
    is_active: true,
    views_count: 290,
    applicants_count: 4,
    created_date: new Date(Date.now() - 86400000 * 8).toISOString()
  },
  {
    id: "job-6",
    title: "AI / Machine Learning Engineer",
    company: "AI Labs Partner",
    department: "Engineering",
    location: "Bengaluru · Hybrid",
    type: "Full-time",
    salary_range: "₹28,00,000 - ₹45,00,000",
    skills: ["Python", "PyTorch", "LLMs", "RAG", "FastAPI"],
    description: "Build generative AI pipelines, fine-tuned embedding search, and conversational intelligence systems.",
    open_positions: 2,
    experience_level: "3-6 years",
    work_mode: "Hybrid",
    deadline: "2026-12-28",
    is_active: true,
    views_count: 380,
    applicants_count: 6,
    created_date: new Date(Date.now() - 86400000 * 4).toISOString()
  },
  {
    id: "job-7",
    title: "DevOps & Cloud Infrastructure Architect",
    company: "CloudScale Partner",
    department: "Infrastructure",
    location: "Remote · India",
    type: "Full-time",
    salary_range: "₹25,00,000 - ₹38,00,000",
    skills: ["Kubernetes", "AWS", "Terraform", "CI/CD", "Docker"],
    description: "Design multi-region zero-downtime Kubernetes clusters, observability pipelines, and infrastructure as code.",
    open_positions: 1,
    experience_level: "5+ years",
    work_mode: "Remote",
    deadline: "2026-12-25",
    is_active: true,
    views_count: 210,
    applicants_count: 3,
    created_date: new Date(Date.now() - 86400000 * 6).toISOString()
  },
  {
    id: "job-8",
    title: "Product Growth Manager",
    company: "Recruvate Spotlight",
    department: "Product",
    location: "Mumbai · Hybrid",
    type: "Full-time",
    salary_range: "₹18,00,000 - ₹28,00,000",
    skills: ["Product Analytics", "A/B Testing", "Mixpanel", "Retention", "Funnel Optimization"],
    description: "Lead user acquisition and conversion experiments for our recruiter and candidate job platforms.",
    open_positions: 2,
    experience_level: "3-5 years",
    work_mode: "Hybrid",
    deadline: "2026-12-22",
    is_active: true,
    views_count: 275,
    applicants_count: 5,
    created_date: new Date(Date.now() - 86400000 * 5).toISOString()
  }
];

// Seed applicants for HR Dashboard demo (25 rich profiles for scrolling & testing)
const INITIAL_APPLICATIONS = [
  {
    id: "app-101",
    job_id: "job-1",
    job_title: "Senior Technical Recruiter",
    company: "Recruvate Pan India",
    candidate_id: "cand-1",
    candidate_name: "Pooja Varma",
    candidate_email: "pooja.varma@gmail.com",
    candidate_phone: "+91 98201 44521",
    location: "Mumbai, Maharashtra",
    experience_years: 5,
    department: "Human Resources",
    match_score: 94,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 14).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_duration: 68,
    video_quality: "Clear · Good pace",
    resume_name: "Pooja_Varma_CV_2026.pdf",
    resume_url: "/resumes/Pooja_Varma_CV_2026.pdf",
    skills: ["Tech Hiring", "ATS", "Executive Search", "LinkedIn Recruiter"],
    notes: "5+ years scaling tech teams in Bangalore and Mumbai. Strong focus on senior ICs."
  },
  {
    id: "app-102",
    job_id: "job-2",
    job_title: "Lead Frontend Engineer (React)",
    company: "Fintech Partner Unicorn",
    candidate_id: "cand-2",
    created_by_id: "usr-cand-rahul",
    candidate_name: "Arjun Mehta",
    candidate_email: "arjun.mehta.dev@gmail.com",
    candidate_phone: "+91 97112 88934",
    location: "Bengaluru, Karnataka",
    experience_years: 6,
    department: "Engineering",
    match_score: 92,
    status: "interview",
    applied_at: new Date(Date.now() - 3600000 * 28).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_duration: 54,
    video_quality: "Clear · Crisp technical overview",
    resume_name: "Arjun_Mehta_Lead_Frontend_CV.pdf",
    resume_url: "/resumes/Arjun_Mehta_Lead_Frontend_CV.pdf",
    skills: ["React", "TypeScript", "Tailwind CSS", "Architecture", "PWA"],
    notes: "Built design systems and high-throughput checkout applications at tier-1 fintech."
  },
  {
    id: "app-103",
    job_id: "job-5",
    job_title: "Senior Product Designer",
    company: "Consumer Tech Partner",
    candidate_id: "cand-3",
    candidate_name: "Sneha Kapoor",
    candidate_email: "sneha.design@gmail.com",
    candidate_phone: "+91 99304 11293",
    location: "Bengaluru, Karnataka",
    experience_years: 5,
    department: "Design",
    match_score: 96,
    status: "in_review",
    applied_at: new Date(Date.now() - 3600000 * 41).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    video_duration: 72,
    video_quality: "High clarity · Passionate",
    resume_name: "Sneha_Kapoor_Design_Portfolio.pdf",
    resume_url: "/resumes/Sneha_Kapoor_Design_Portfolio.pdf",
    skills: ["Figma", "UI/UX", "User Research", "Prototyping", "Design Systems"],
    notes: "Designed consumer mobile apps with over 2M monthly active users."
  },
  {
    id: "app-104",
    job_id: "job-1",
    job_title: "Senior Technical Recruiter",
    company: "Recruvate Pan India",
    candidate_id: "cand-4",
    candidate_name: "Vikram Malhotra",
    candidate_email: "vikram.malhotra@yahoo.com",
    candidate_phone: "+91 98450 77123",
    location: "Delhi NCR · Noida",
    experience_years: 4,
    department: "Human Resources",
    match_score: 82,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_duration: 61,
    video_quality: "Clear speech · Confident",
    resume_name: "Vikram_M_Recruiter_Resume.pdf",
    resume_url: "/resumes/Vikram_M_Recruiter_Resume.pdf",
    skills: ["Talent Sourcing", "Screening", "Interviewing", "Campus Hiring"],
    notes: "Wide network across top tier engineering colleges in India."
  },
  {
    id: "app-105",
    job_id: "job-4",
    job_title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    candidate_id: "cand-5",
    created_by_id: "usr-cand-rahul",
    candidate_name: "Rohan Deshmukh",
    candidate_email: "rohan.deshmukh@gmail.com",
    candidate_phone: "+91 98230 45671",
    location: "Pune, Maharashtra",
    experience_years: 4,
    department: "Engineering",
    match_score: 95,
    status: "shortlisted",
    applied_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    video_duration: 65,
    video_quality: "Sharp · Concise demo",
    resume_name: "Rohan_Deshmukh_FullStack_CV.pdf",
    resume_url: "/resumes/Rohan_Deshmukh_FullStack_CV.pdf",
    skills: ["Node.js", "React", "PostgreSQL", "GraphQL", "Docker"],
    notes: "Specializes in event-driven microservices and low-latency API architecture."
  },
  {
    id: "app-106",
    job_id: "job-3",
    job_title: "People & Culture Specialist",
    company: "Recruvate Spotlight",
    candidate_id: "cand-6",
    candidate_name: "Ananya Iyer",
    candidate_email: "ananya.iyer@gmail.com",
    candidate_phone: "+91 99012 33456",
    location: "Bengaluru, Karnataka",
    experience_years: 3,
    department: "Human Resources",
    match_score: 91,
    status: "interview",
    applied_at: new Date(Date.now() - 3600000 * 32).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_duration: 58,
    video_quality: "Energetic · Well-spoken",
    resume_name: "Ananya_Iyer_People_Culture.pdf",
    resume_url: "/resumes/Ananya_Iyer_People_Culture.pdf",
    skills: ["HR Operations", "Employee Engagement", "Culture Building", "Onboarding"],
    notes: "Spearheaded company culture initiatives with a 92% employee satisfaction score."
  },
  {
    id: "app-107",
    job_id: "job-2",
    job_title: "Lead Frontend Engineer (React)",
    company: "Fintech Partner Unicorn",
    candidate_id: "cand-7",
    candidate_name: "Karthik Ramanathan",
    candidate_email: "karthik.ram@techdev.io",
    candidate_phone: "+91 98401 77652",
    location: "Chennai, Tamil Nadu",
    experience_years: 7,
    department: "Engineering",
    match_score: 97,
    status: "shortlisted",
    applied_at: new Date(Date.now() - 3600000 * 8).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    video_duration: 60,
    video_quality: "Exceptional depth · Senior presence",
    resume_name: "Karthik_R_Lead_Frontend_2026.pdf",
    resume_url: "/resumes/Karthik_R_Lead_Frontend_2026.pdf",
    skills: ["React 19", "Next.js", "Performance Optimization", "WebSockets", "State Machines"],
    notes: "Previously Principal FE at payment gateway; halved LCP and bundle size."
  },
  {
    id: "app-108",
    job_id: "job-5",
    job_title: "Senior Product Designer",
    company: "Consumer Tech Partner",
    candidate_id: "cand-8",
    candidate_name: "Meera Nair",
    candidate_email: "meera.nair.ux@gmail.com",
    candidate_phone: "+91 97455 12389",
    location: "Remote · Kochi, Kerala",
    experience_years: 4,
    department: "Design",
    match_score: 89,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    video_duration: 55,
    video_quality: "Visual thinker · Articulate",
    resume_name: "Meera_Nair_UX_Portfolio.pdf",
    resume_url: "/resumes/Meera_Nair_UX_Portfolio.pdf",
    skills: ["Product Strategy", "Figma", "Micro-interactions", "Design Ops"],
    notes: "Led overhaul of SaaS analytics dashboard resulting in 35% higher task completion."
  },
  {
    id: "app-109",
    job_id: "job-4",
    job_title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    candidate_id: "cand-9",
    candidate_name: "Aditya Joshi",
    candidate_email: "aditya.joshi.dev@gmail.com",
    candidate_phone: "+91 98204 99120",
    location: "Mumbai, Maharashtra",
    experience_years: 5,
    department: "Engineering",
    match_score: 93,
    status: "in_review",
    applied_at: new Date(Date.now() - 3600000 * 22).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    video_duration: 63,
    video_quality: "Pragmatic · Solid communicator",
    resume_name: "Aditya_Joshi_Senior_FullStack.pdf",
    resume_url: "/resumes/Aditya_Joshi_Senior_FullStack.pdf",
    skills: ["React", "TypeScript", "Node.js", "MongoDB", "AWS Lambda"],
    notes: "Built payment integration pipelines handling $50M+ ARR."
  },
  {
    id: "app-110",
    job_id: "job-1",
    job_title: "Senior Technical Recruiter",
    company: "Recruvate Pan India",
    candidate_id: "cand-10",
    candidate_name: "Ritu Sengupta",
    candidate_email: "ritu.sengupta@talent.org",
    candidate_phone: "+91 98300 66541",
    location: "Kolkata, West Bengal",
    experience_years: 6,
    department: "Human Resources",
    match_score: 88,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 46).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_duration: 50,
    video_quality: "Warm · High recruiter instincts",
    resume_name: "Ritu_Sengupta_Executive_Search.pdf",
    resume_url: "/resumes/Ritu_Sengupta_Executive_Search.pdf",
    skills: ["Executive Search", "Leadership Hiring", "Diversity Hiring", "Boolean Search"],
    notes: "Closed 40+ engineering leadership mandates across APAC startups."
  },
  {
    id: "app-111",
    job_id: "job-2",
    job_title: "Lead Frontend Engineer (React)",
    company: "Fintech Partner Unicorn",
    candidate_id: "cand-11",
    candidate_name: "Devendra Patel",
    candidate_email: "devendra.patel@gmail.com",
    candidate_phone: "+91 97234 88712",
    location: "Ahmedabad, Gujarat",
    experience_years: 5,
    department: "Engineering",
    match_score: 86,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_duration: 66,
    video_quality: "Solid basics · Enthusiastic",
    resume_name: "Devendra_Patel_Frontend_Lead.pdf",
    resume_url: "/resumes/Devendra_Patel_Frontend_Lead.pdf",
    skills: ["React", "Redux Toolkit", "REST APIs", "Tailwind CSS", "Jest"],
    notes: "Strong mentor for junior engineers; organized local frontend meetups."
  },
  {
    id: "app-112",
    job_id: "job-3",
    job_title: "People & Culture Specialist",
    company: "Recruvate Spotlight",
    candidate_id: "cand-12",
    candidate_name: "Kavita Reddy",
    candidate_email: "kavita.reddy@hrworks.com",
    candidate_phone: "+91 98490 55129",
    location: "Hyderabad, Telangana",
    experience_years: 4,
    department: "Human Resources",
    match_score: 94,
    status: "joining",
    joining_date: "2026-12-05",
    joining_status: "Offer Accepted · Background Verification In Progress",
    applied_at: new Date(Date.now() - 3600000 * 60).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    video_duration: 70,
    video_quality: "Polished · Executive level clarity",
    resume_name: "Kavita_Reddy_HR_Leader.pdf",
    resume_url: "/resumes/Kavita_Reddy_HR_Leader.pdf",
    skills: ["Strategic HR", "Retention Strategies", "Performance Management", "HR Analytics"],
    notes: "Reduced first-year attrition by 22% through structured 30-60-90 check-ins."
  },
  {
    id: "app-113",
    job_id: "job-4",
    job_title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    candidate_id: "cand-13",
    candidate_name: "Siddharth Singhania",
    candidate_email: "sid.singhania@gmail.com",
    candidate_phone: "+91 98110 34567",
    location: "Delhi NCR · Gurugram",
    experience_years: 3,
    department: "Engineering",
    match_score: 90,
    status: "interview",
    applied_at: new Date(Date.now() - 3600000 * 36).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    video_duration: 57,
    video_quality: "Agile mindset · Crisp code walk",
    resume_name: "Siddharth_S_FullStack_Resume.pdf",
    resume_url: "/resumes/Siddharth_S_FullStack_Resume.pdf",
    skills: ["React", "Express.js", "PostgreSQL", "Redis", "Docker"],
    notes: "Built real-time messaging layer with Redis Pub/Sub serving 100k socket connections."
  },
  {
    id: "app-114",
    job_id: "job-5",
    job_title: "Senior Product Designer",
    company: "Consumer Tech Partner",
    candidate_id: "cand-14",
    candidate_name: "Tanvi Bansal",
    candidate_email: "tanvi.design@gmail.com",
    candidate_phone: "+91 99100 22345",
    location: "Delhi NCR · Gurugram",
    experience_years: 6,
    department: "Design",
    match_score: 95,
    status: "shortlisted",
    applied_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_duration: 64,
    video_quality: "Creative flair · Compelling storyteller",
    resume_name: "Tanvi_Bansal_Staff_Designer.pdf",
    resume_url: "/resumes/Tanvi_Bansal_Staff_Designer.pdf",
    skills: ["Design Systems", "Design Leadership", "Figma Tokens", "Design Sprint"],
    notes: "Pioneered unified multi-platform design tokens for web and iOS/Android."
  },
  {
    id: "app-115",
    job_id: "job-2",
    job_title: "Lead Frontend Engineer (React)",
    company: "Fintech Partner Unicorn",
    candidate_id: "cand-15",
    candidate_name: "Abhinav Kulkarni",
    candidate_email: "abhinav.kulkarni@devmail.com",
    candidate_phone: "+91 98801 99887",
    location: "Bengaluru, Karnataka",
    experience_years: 4,
    department: "Engineering",
    match_score: 84,
    status: "in_review",
    applied_at: new Date(Date.now() - 3600000 * 26).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    video_duration: 59,
    video_quality: "Direct · Tech focused",
    resume_name: "Abhinav_K_React_Architect.pdf",
    resume_url: "/resumes/Abhinav_K_React_Architect.pdf",
    skills: ["React", "Next.js", "SSR", "Vite", "Turborepo"],
    notes: "Authored open source monorepo boilerplates with 1.2k GitHub stars."
  },
  {
    id: "app-116",
    job_id: "job-3",
    job_title: "People & Culture Specialist",
    company: "Recruvate Spotlight",
    candidate_id: "cand-16",
    candidate_name: "Neha Choudhary",
    candidate_email: "neha.choudhary@peoplehub.in",
    candidate_phone: "+91 94140 33219",
    location: "Jaipur / Remote, Rajasthan",
    experience_years: 2,
    department: "Human Resources",
    match_score: 87,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 7).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    video_duration: 48,
    video_quality: "Friendly · Structured delivery",
    resume_name: "Neha_Choudhary_HR_Talent.pdf",
    resume_url: "/resumes/Neha_Choudhary_HR_Talent.pdf",
    skills: ["Campus Recruiting", "HRIS", "Compensation Benchmarking", "Talent Brand"],
    notes: "Managed university recruitment drives hiring 80+ engineering graduates."
  },
  {
    id: "app-117",
    job_id: "job-4",
    job_title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    candidate_id: "cand-17",
    candidate_name: "Varun Sundaram",
    candidate_email: "varun.sundaram@tech.net",
    candidate_phone: "+91 99400 12890",
    location: "Bengaluru, Karnataka",
    experience_years: 6,
    department: "Engineering",
    match_score: 98,
    status: "offered",
    applied_at: new Date(Date.now() - 3600000 * 72).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    video_duration: 71,
    video_quality: "Elite problem solver · Fast thinker",
    resume_name: "Varun_Sundaram_Principal_SE.pdf",
    resume_url: "/resumes/Varun_Sundaram_Principal_SE.pdf",
    skills: ["React", "Node.js", "Kubernetes", "Kafka", "Distributed Systems"],
    notes: "Top 1% engineer; former Tech Lead who scaled systems from 1k to 500k QPS."
  },
  {
    id: "app-118",
    job_id: "job-1",
    job_title: "Senior Technical Recruiter",
    company: "Recruvate Pan India",
    candidate_id: "cand-18",
    candidate_name: "Shruti Hegde",
    candidate_email: "shruti.hegde@talentpro.com",
    candidate_phone: "+91 98455 44321",
    location: "Bengaluru, Karnataka",
    experience_years: 4,
    department: "Human Resources",
    match_score: 93,
    status: "shortlisted",
    applied_at: new Date(Date.now() - 3600000 * 16).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_duration: 62,
    video_quality: "High velocity · Data-driven recruiter",
    resume_name: "Shruti_Hegde_Recruitment_Lead.pdf",
    resume_url: "/resumes/Shruti_Hegde_Recruitment_Lead.pdf",
    skills: ["AI Talent Sourcing", "Candidate Experience", "Offer Negotiation", "Greenhouse"],
    notes: "Maintained a 94% offer acceptance rate over the last 18 months."
  },
  {
    id: "app-119",
    job_id: "job-5",
    job_title: "Senior Product Designer",
    company: "Consumer Tech Partner",
    candidate_id: "cand-19",
    candidate_name: "Rahul Bhatia",
    candidate_email: "rahul.bhatia.design@gmail.com",
    candidate_phone: "+91 98200 88765",
    location: "Mumbai, Maharashtra",
    experience_years: 3,
    department: "Design",
    match_score: 81,
    status: "rejected",
    applied_at: new Date(Date.now() - 3600000 * 50).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_duration: 51,
    video_quality: "Good visuals · Basic rationale",
    resume_name: "Rahul_Bhatia_UI_Designer.pdf",
    resume_url: "/resumes/Rahul_Bhatia_UI_Designer.pdf",
    skills: ["UI Design", "Visual Assets", "Illustrations", "Adobe XD"],
    notes: "Strong graphic skills; product thinking needed further depth for senior role."
  },
  {
    id: "app-120",
    job_id: "job-4",
    job_title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    candidate_id: "cand-20",
    created_by_id: "usr-cand-rahul",
    candidate_name: "Ishaan Saxena",
    candidate_email: "ishaan.saxena@outlook.com",
    candidate_phone: "+91 98101 22987",
    location: "Delhi NCR · Noida",
    experience_years: 3,
    department: "Engineering",
    match_score: 85,
    status: "joining",
    joining_date: "2026-12-18",
    joining_status: "Offer Accepted · Pre-boarding documentation complete",
    applied_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    video_duration: 53,
    video_quality: "Clear audio · Good demonstration",
    resume_name: "Ishaan_Saxena_Software_Engineer.pdf",
    resume_url: "/resumes/Ishaan_Saxena_Software_Engineer.pdf",
    skills: ["TypeScript", "React", "Node.js", "Prisma", "PostgreSQL"],
    notes: "Fast learner with 3 production SaaS projects shipped independently."
  },
  {
    id: "app-121",
    job_id: "job-2",
    job_title: "Lead Frontend Engineer (React)",
    company: "Fintech Partner Unicorn",
    candidate_id: "cand-21",
    candidate_name: "Deepa Krishnan",
    candidate_email: "deepa.krishnan@devpro.io",
    candidate_phone: "+91 99890 33412",
    location: "Hyderabad, Telangana",
    experience_years: 5,
    department: "Engineering",
    match_score: 92,
    status: "interview",
    applied_at: new Date(Date.now() - 3600000 * 30).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    video_duration: 67,
    video_quality: "Articulate · Strong system architecture",
    resume_name: "Deepa_Krishnan_Staff_FE.pdf",
    resume_url: "/resumes/Deepa_Krishnan_Staff_FE.pdf",
    skills: ["React", "Micro-frontends", "Module Federation", "Tailwind CSS", "Cypress"],
    notes: "Architected micro-frontend platform supporting 6 distributed feature teams."
  },
  {
    id: "app-122",
    job_id: "job-1",
    job_title: "Senior Technical Recruiter",
    company: "Recruvate Pan India",
    candidate_id: "cand-22",
    candidate_name: "Aman Verma",
    candidate_email: "aman.verma.hr@gmail.com",
    candidate_phone: "+91 98765 11234",
    location: "Chandigarh · Remote",
    experience_years: 3,
    department: "Human Resources",
    match_score: 78,
    status: "rejected",
    applied_at: new Date(Date.now() - 3600000 * 55).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_duration: 46,
    video_quality: "Brief · Needs more depth",
    resume_name: "Aman_Verma_Recruiter.pdf",
    resume_url: "/resumes/Aman_Verma_Recruiter.pdf",
    skills: ["Recruiting", "Cold Calling", "Job Portals", "Resume Screening"],
    notes: "Focused mostly on contract hiring; looking for full-time product hiring exp."
  },
  {
    id: "app-123",
    job_id: "job-5",
    job_title: "Senior Product Designer",
    company: "Consumer Tech Partner",
    candidate_id: "cand-23",
    candidate_name: "Priyanka Das",
    candidate_email: "priyanka.das.design@gmail.com",
    candidate_phone: "+91 97654 33210",
    location: "Pune, Maharashtra",
    experience_years: 5,
    department: "Design",
    match_score: 94,
    status: "in_review",
    applied_at: new Date(Date.now() - 3600000 * 19).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    video_duration: 65,
    video_quality: "Excellent storytelling · High empathy",
    resume_name: "Priyanka_Das_Product_Design.pdf",
    resume_url: "/resumes/Priyanka_Das_Product_Design.pdf",
    skills: ["Service Design", "User Journeys", "Figma", "Accessibility (a11y)", "Design Systems"],
    notes: "Championed accessibility standards leading to WCAG 2.1 AA compliance across all products."
  },
  {
    id: "app-124",
    job_id: "job-4",
    job_title: "Full Stack Engineer (Node.js & React)",
    company: "SaaS Scale-up Partner",
    candidate_id: "cand-24",
    candidate_name: "Nikhil Agarwal",
    candidate_email: "nikhil.agarwal.se@gmail.com",
    candidate_phone: "+91 98451 99012",
    location: "Bengaluru, Karnataka",
    experience_years: 4,
    department: "Engineering",
    match_score: 91,
    status: "shortlisted",
    applied_at: new Date(Date.now() - 3600000 * 10).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    video_duration: 58,
    video_quality: "Clear explanations · Practical tech stack",
    resume_name: "Nikhil_Agarwal_FullStack_2026.pdf",
    resume_url: "/resumes/Nikhil_Agarwal_FullStack_2026.pdf",
    skills: ["React", "Node.js", "NestJS", "PostgreSQL", "Docker", "CI/CD"],
    notes: "Led migration from monolith to clean NestJS/React architecture with 99.9% uptime."
  },
  {
    id: "app-125",
    job_id: "job-3",
    job_title: "People & Culture Specialist",
    company: "Recruvate Spotlight",
    candidate_id: "cand-25",
    candidate_name: "Sanya Mirza",
    candidate_email: "sanya.mirza.hr@recruvate.in",
    candidate_phone: "+91 98203 77610",
    location: "Mumbai, Maharashtra",
    experience_years: 3,
    department: "Human Resources",
    match_score: 90,
    status: "applied",
    applied_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    video_pitch_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
    video_duration: 60,
    video_quality: "Engaging · Highly professional",
    resume_name: "Sanya_Mirza_HR_Specialist.pdf",
    resume_url: "/resumes/Sanya_Mirza_HR_Specialist.pdf",
    skills: ["HR Business Partnering", "Employee Relations", "Wellness Programs", "Performance Coaching"],
    notes: "Designed employee wellness and mental health program recognized by industry awards."
  }
];

// Seed employer profile
const INITIAL_EMPLOYER_PROFILE = {
  id: "emp-demo-1",
  company_name: "Recruvate Pan India",
  full_name: "Priya Sharma",
  role_title: "Head of Talent Acquisition",
  industry: "Staffing & Recruitment / Tech",
  company_size: "50-200 employees",
  location: "Mumbai & Bengaluru, India",
  website: "https://recruvate.in",
  work_email: "priya.sharma@recruvate.in",
  company_intro_video_uri: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  company_intro_video_duration: 75,
  onboarding_complete: true,
  verified: true
};

// Local storage helpers
function getStore(key, defaultValue) {
  try {
    const item = localStorage.getItem(`recruvate_${key}`);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setStore(key, value) {
  try {
    localStorage.setItem(`recruvate_${key}`, JSON.stringify(value));
  } catch {}
}

// In-memory / localStorage entity helper
function createEntityStore(name, initialData = []) {
  const existing = getStore(name, null);
  if (existing === null) {
    setStore(name, initialData);
  } else if (name === "Application" && existing.length < initialData.length) {
    // Automatically merge newly added seed applications so users see all candidates immediately
    const existingIds = new Set(existing.map((item) => item.id));
    const toAdd = initialData.filter((item) => !existingIds.has(item.id));
    if (toAdd.length > 0) {
      const merged = [...existing, ...toAdd];
      setStore(name, merged);
    }
  } else if (name === "Job" && existing.length < initialData.length) {
    const existingIds = new Set(existing.map((item) => item.id));
    const toAdd = initialData.filter((item) => !existingIds.has(item.id));
    if (toAdd.length > 0) {
      const merged = [...existing, ...toAdd];
      setStore(name, merged);
    }
  }

  return {
    async filter(criteria = {}, options = {}) {
      let items = getStore(name, initialData) || [];
      items = items.filter((item) => {
        for (const [k, v] of Object.entries(criteria)) {
          if (item[k] !== v) return false;
        }
        return true;
      });

      if (options.sort) {
        const desc = options.sort.startsWith("-");
        const key = desc ? options.sort.slice(1) : options.sort;
        items.sort((a, b) => {
          if (desc) return (b[key] || 0) > (a[key] || 0) ? 1 : -1;
          return (a[key] || 0) > (b[key] || 0) ? 1 : -1;
        });
      }

      if (options.limit) {
        items = items.slice(0, options.limit);
      }

      return name === "Job" ? { items } : items;
    },

    async create(data) {
      const items = getStore(name, initialData) || [];
      const user = getStore("current_user", null);
      const newItem = {
        id: `${name.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        created_date: new Date().toISOString(),
        created_by_id: user?.id || "demo-user-id",
        ...data,
      };
      items.unshift(newItem);
      setStore(name, items);
      return newItem;
    },

    async update(id, patch) {
      const items = getStore(name, initialData) || [];
      const index = items.findIndex((it) => it.id === id);
      if (index === -1) {
        const newItem = { id, ...patch };
        items.unshift(newItem);
        setStore(name, items);
        return newItem;
      }
      items[index] = { ...items[index], ...patch, updated_date: new Date().toISOString() };
      setStore(name, items);
      return items[index];
    },

    async delete(id) {
      const items = getStore(name, initialData) || [];
      const filtered = items.filter((it) => it.id !== id);
      setStore(name, filtered);
      return true;
    },

    async bulkUpdate(patches = []) {
      for (const patch of patches) {
        if (patch.id) await this.update(patch.id, patch);
      }
      return true;
    }
  };
}

const mockEntities = {
  Job: createEntityStore("Job", INITIAL_JOBS),
  CandidateProfile: createEntityStore("CandidateProfile", []),
  EmployerProfile: createEntityStore("EmployerProfile", [INITIAL_EMPLOYER_PROFILE]),
  Application: createEntityStore("Application", INITIAL_APPLICATIONS),
  SavedJob: createEntityStore("SavedJob", []),
  Notification: createEntityStore("Notification", []),
};

// Deterministic full-string hash for collision-free local user IDs
function hashIdentifier(value) {
  let h = 0x811c9dc5;
  const str = String(value || "").trim().toLowerCase();
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + "-" + String(100000 + ((h >>> 0) % 900000));
}

// Mock authentication with role switching
const mockAuth = {
  async me() {
    const user = getStore("current_user", null);
    if (!user) {
      const err = new Error("Unauthenticated");
      err.status = 401;
      throw err;
    }
    return user;
  },

  async loginViaEmailPassword(email, password, role = "candidate") {
    const normalizedEmail = email.trim().toLowerCase();
    const isEmp = role === "employer" || normalizedEmail.includes("hr") || normalizedEmail.includes("employer") || normalizedEmail.includes("recruvate.in");
    const uid = "usr-" + hashIdentifier(normalizedEmail);
    const user = {
      id: uid,
      numeric_id: uid.split("-").pop(),
      email: email.trim(),
      full_name: isEmp ? "Priya Sharma (HR)" : email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      company_name: isEmp ? "Recruvate Pan India" : "",
      role: isEmp ? "employer" : "candidate"
    };
    setStore("current_user", user);
    localStorage.setItem("base44_access_token", "demo-token-" + user.id);
    return { access_token: "demo-token-" + user.id, user };
  },

  async register({ email, password, role = "candidate", company_name = "" }) {
    const normalizedEmail = email.trim().toLowerCase();
    const uid = "usr-" + hashIdentifier(normalizedEmail);
    const user = {
      id: uid,
      numeric_id: uid.split("-").pop(),
      email: email.trim(),
      full_name: email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      company_name: company_name || (role === "employer" ? "My Organisation" : ""),
      role: role || "candidate"
    };
    setStore("current_user", user);
    localStorage.setItem("base44_access_token", "demo-token-" + user.id);
    return { access_token: "demo-token-" + user.id, user };
  },

  async loginAsDemoEmployer() {
    const user = {
      id: "usr-emp-priya",
      email: "priya.sharma@recruvate.in",
      full_name: "Priya Sharma",
      company_name: "Recruvate Pan India",
      role: "employer"
    };
    setStore("current_user", user);
    localStorage.setItem("base44_access_token", "demo-token-" + user.id);
    return { access_token: "demo-token-" + user.id, user };
  },

  async loginAsDemoCandidate() {
    const user = {
      id: "usr-cand-rahul",
      email: "rahul.sharma@gmail.com",
      full_name: "Rahul Sharma",
      role: "candidate"
    };
    setStore("current_user", user);
    localStorage.setItem("base44_access_token", "demo-token-" + user.id);
    return { access_token: "demo-token-" + user.id, user };
  },

  async switchRole(targetRole) {
    const user = getStore("current_user", null);
    if (!user) return null;
    const updated = {
      ...user,
      role: targetRole,
      company_name: targetRole === "employer" ? (user.company_name || "Recruvate Partner") : ""
    };
    setStore("current_user", updated);
    return updated;
  },

  async resendOtp(email) {
    return { success: true };
  },

  async sendPhoneOtp(phone) {
    return { success: true, mode: "sms" };
  },

  async verifyPhoneOtp({ phone, otpCode }) {
    const user = getStore("current_user", null);
    return { access_token: user ? "demo-token-" + user.id : "", user };
  },

  async verifyOtp({ email, otpCode }) {
    const user = getStore("current_user", null) || {
      id: "usr-" + Date.now(),
      email,
      full_name: email.split("@")[0],
      role: "candidate"
    };
    setStore("current_user", user);
    localStorage.setItem("base44_access_token", "demo-token-" + user.id);
    return { access_token: "demo-token-" + user.id, user };
  },

  async loginWithProvider(provider, returnTo) {
    const user = {
      id: "usr-google-" + Date.now(),
      email: "google.candidate@recruvate.com",
      full_name: "Google Candidate",
      role: "candidate"
    };
    setStore("current_user", user);
    localStorage.setItem("base44_access_token", "demo-token-" + user.id);
    window.location.href = returnTo && returnTo !== "/" ? returnTo : getCandidateBasePath(user);
  },

  logout(redirectUrl) {
    localStorage.removeItem("recruvate_current_user");
    localStorage.removeItem("base44_access_token");
    localStorage.removeItem("token");
    if (redirectUrl) {
      window.location.href = redirectUrl;
    } else {
      window.location.href = "/landing";
    }
  },

  redirectToLogin(redirectUrl) {
    window.location.href = "/login" + (redirectUrl ? `?return_to=${encodeURIComponent(redirectUrl)}` : "");
  },

  setToken(token) {
    if (token) localStorage.setItem("base44_access_token", token);
  },

  async resetPasswordRequest(email) {
    return { success: true };
  },

  async resetPassword({ resetToken, newPassword }) {
    return { success: true };
  }
};

const TABLE_MAP = {
  Job: "jobs",
  CandidateProfile: "candidate_profiles",
  EmployerProfile: "employer_profiles",
  Application: "applications",
  SavedJob: "saved_jobs",
  Notification: "notifications",
};

function mapSupabaseUser(sbUser) {
  if (!sbUser) return null;
  const meta = sbUser.user_metadata || {};
  const email = sbUser.email || "";
  const isEmp =
    meta.role === "employer" ||
    email.toLowerCase().includes("hr") ||
    email.toLowerCase().includes("employer") ||
    email.toLowerCase().includes("recruvate.in");

  return {
    id: sbUser.id,
    numeric_id: meta.numeric_id || hashIdentifier(sbUser.id || email).split("-").pop(),
    email,
    full_name:
      meta.full_name ||
      meta.name ||
      (email ? email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "User"),
    company_name: meta.company_name || (isEmp ? "Recruvate Pan India" : ""),
    role: meta.role || (isEmp ? "employer" : "candidate"),
    is_anonymous: Boolean(sbUser.is_anonymous),
  };
}

function createSupabaseEntityStore(entityName) {
  const table = TABLE_MAP[entityName] || `${entityName.toLowerCase()}s`;

  return {
    async filter(criteria = {}, options = {}) {
      let query = supabase.from(table).select("*");
      for (const [k, v] of Object.entries(criteria)) {
        if (v !== undefined && v !== null) {
          query = query.eq(k, v);
        }
      }
      if (options.sort) {
        const desc = options.sort.startsWith("-");
        const key = desc ? options.sort.slice(1) : options.sort;
        query = query.order(key, { ascending: !desc });
      } else {
        query = query.order("created_date", { ascending: false });
      }
      if (options.limit) {
        query = query.limit(options.limit);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      const uniqueRows = [];
      const seenIds = new Set();
      for (const row of data || []) {
        if (!row?.id || !seenIds.has(row.id)) {
          if (row?.id) seenIds.add(row.id);
          uniqueRows.push(row);
        }
      }
      return entityName === "Job" ? { items: uniqueRows } : uniqueRows;
    },

    async create(data) {
      let uid = data?.created_by_id || null;
      if (!uid) {
        const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        uid = sessionData?.session?.user?.id || null;
      }
      if (!uid) {
        const { data: userData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
        uid = userData?.user?.id || null;
      }
      const payload = {
        id: data?.id || `${entityName.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        created_date: new Date().toISOString(),
        ...(uid ? { created_by_id: uid } : {}),
        ...data,
      };
      const { data: created, error } = await supabase.from(table).insert([payload]).select().single();
      if (error) throw new Error(error.message);
      return created;
    },

    async update(id, patch) {
      const { data: updated, error } = await supabase
        .from(table)
        .update({ ...patch, updated_date: new Date().toISOString() })
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!updated) {
        throw new Error(`Permission denied or record not found when updating ${entityName}`);
      }
      return updated;
    },

    async delete(id) {
      const { data: deleted, error } = await supabase
        .from(table)
        .delete()
        .eq("id", id)
        .select();
      if (error) throw new Error(error.message);
      if (!deleted || deleted.length === 0) {
        throw new Error(`Permission denied or record not found when deleting ${entityName}`);
      }
      return true;
    },

    async bulkUpdate(patches = []) {
      for (const patch of patches) {
        if (patch.id) {
          const { id, ...rest } = patch;
          await this.update(id, rest);
        }
      }
      return true;
    },
  };
}

const supabaseAuth = {
  async me() {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) {
      const err = new Error("Unauthenticated");
      err.status = 401;
      throw err;
    }
    return mapSupabaseUser(data.user);
  },

  async loginViaEmailPassword(email, password, role = "candidate") {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    const mapped = mapSupabaseUser(data.user);
    return { access_token: data.session?.access_token || "", user: mapped };
  },

  async register({ email, password, role = "candidate", company_name = "" }) {
    const cleanEmail = email.trim();
    const numericId = hashIdentifier(cleanEmail).split("-").pop();
    const defaultName = cleanEmail
      .split("@")[0]
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          role: role || "candidate",
          company_name: company_name || (role === "employer" ? "My Organisation" : ""),
          full_name: defaultName,
          numeric_id: numericId,
        },
      },
    });
    if (error) throw new Error(error.message);
    const mapped = mapSupabaseUser(data.user);
    return { access_token: data.session?.access_token || "", user: mapped };
  },

  async loginAsDemoEmployer() {
    const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (sessionData?.session?.user) {
      const { data: updated } = await supabase.auth.updateUser({
        data: {
          role: "employer",
          company_name: sessionData.session.user.user_metadata?.company_name || "Recruvate Pan India",
          full_name: sessionData.session.user.user_metadata?.full_name || "Priya Sharma",
        },
      });
      await supabase.auth.refreshSession().catch(() => {});
      const mapped = mapSupabaseUser(updated?.user || sessionData.session.user);
      return { access_token: sessionData.session.access_token || "", user: mapped };
    }

    if (typeof supabase.auth.signInAnonymously === "function") {
      const { data, error } = await supabase.auth.signInAnonymously({
        options: {
          data: {
            role: "employer",
            full_name: "Priya Sharma",
            company_name: "Recruvate Pan India",
          },
        },
      });
      if (!error && data?.user) {
        const mapped = mapSupabaseUser(data.user);
        return { access_token: data.session?.access_token || "", user: mapped };
      }
    }

    return mockAuth.loginAsDemoEmployer();
  },

  async loginAsDemoCandidate() {
    return mockAuth.loginAsDemoCandidate();
  },

  async switchRole(targetRole) {
    const { data, error } = await supabase.auth.updateUser({
      data: { role: targetRole },
    });
    if (error) throw new Error(error.message);
    return mapSupabaseUser(data.user);
  },

  async resendOtp(email, isSignup = false) {
    if (isSignup) {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (!error) return { success: true };
    }
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    if (error) throw new Error(error.message);
    return { success: true };
  },

  async verifyOtp({ email, otpCode }) {
    let res = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otpCode.trim(),
      type: "email",
    });
    if (res.error) {
      res = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: "signup",
      });
    }
    if (res.error) throw new Error(res.error.message);
    const mapped = mapSupabaseUser(res.data?.user);
    return { access_token: res.data?.session?.access_token || "", user: mapped };
  },

  async sendPhoneOtp(phone) {
    const cleanPhone = String(phone || "").trim();
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session) {
      const { error } = await supabase.auth.updateUser({ phone: cleanPhone });
      if (error) throw new Error(error.message);
      return { success: true, mode: "phone_change" };
    }
    const { error } = await supabase.auth.signInWithOtp({ phone: cleanPhone });
    if (error) throw new Error(error.message);
    return { success: true, mode: "sms" };
  },

  async verifyPhoneOtp({ phone, otpCode, mode = "phone_change" }) {
    const cleanPhone = String(phone || "").trim();
    let res = await supabase.auth.verifyOtp({
      phone: cleanPhone,
      token: otpCode.trim(),
      type: mode,
    });
    if (res.error && mode === "phone_change") {
      res = await supabase.auth.verifyOtp({
        phone: cleanPhone,
        token: otpCode.trim(),
        type: "sms",
      });
    }
    if (res.error) throw new Error(res.error.message);
    const mapped = mapSupabaseUser(res.data?.user);
    return { access_token: res.data?.session?.access_token || "", user: mapped };
  },

  async loginWithProvider(provider, returnTo) {
    const target = returnTo && returnTo !== "/" ? returnTo : "/profile";
    try {
      sessionStorage.setItem("recruvate_oauth_return", target);
    } catch {}
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}${target}`,
      },
    });
    if (error) throw new Error(error.message);
  },

  async logout(redirectUrl) {
    await supabase.auth.signOut().catch(() => {});
    localStorage.removeItem("recruvate_current_user");
    localStorage.removeItem("base44_access_token");
    localStorage.removeItem("token");
    window.location.href = redirectUrl || "/landing";
  },

  redirectToLogin(redirectUrl) {
    window.location.href = "/login" + (redirectUrl ? `?return_to=${encodeURIComponent(redirectUrl)}` : "");
  },

  setToken(token) {
    if (token) localStorage.setItem("base44_access_token", token);
  },

  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  },

  async resetPassword({ newPassword }) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    return { success: true };
  },
};

const mockIntegrations = {
  Core: {
    async UploadPrivateFile({ file }) {
      try {
        const url = URL.createObjectURL(file);
        return { file_uri: url, file_name: file.name };
      } catch {
        return { file_uri: "/resumes/sample-cv.pdf", file_name: file?.name || "document.pdf" };
      }
    }
  }
};

const supabaseIntegrations = {
  Core: {
    async UploadPrivateFile({ file, bucket: explicitBucket, durationSeconds, onProgress }) {
      if (!file) throw new Error("No file selected");
      const isVideo =
        file.type?.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(file.name || "");
      const bucket = explicitBucket || (isVideo ? "videos" : "resumes");

      let uploadFile = file;
      if (isVideo && uploadFile.size > AUTO_COMPRESS_THRESHOLD_BYTES) {
        uploadFile = await compressVideoIfNeeded(uploadFile, {
          durationSeconds,
          onProgress,
        });
      }

      const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      let uid = sessionData?.session?.user?.id || null;
      if (!uid) {
        const { data: userData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
        uid = userData?.user?.id || null;
      }
      if (!uid) {
        throw new Error("Authentication required: please sign in at /login first before uploading files.");
      }

      const safeName = (uploadFile.name || (isVideo ? "video.mp4" : "resume.pdf")).replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${uid}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, uploadFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: uploadFile.type || (isVideo ? "video/mp4" : "application/pdf"),
        });

      if (uploadError) throw new Error(uploadError.message);

      if (bucket === "videos") {
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
        return { file_uri: data.publicUrl, file_name: uploadFile.name, storage_path: filePath };
      }

      // Resumes stay in a private bucket and resolve via time-limited signed URLs (7 days)
      const { data: signedData, error: signError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, 60 * 60 * 24 * 7);

      if (signError || !signedData?.signedUrl) {
        throw new Error(signError?.message || "Failed to generate signed URL for CV");
      }

      return { file_uri: signedData.signedUrl, file_name: uploadFile.name, storage_path: filePath };
    },
  },
};

const mockApp = {
  async getPublicSettings() {
    return {
      id: appId || "recruvate-local",
      public_settings: {
        app_name: "HR's Universe",
        auth_providers: ["google", "email"]
      }
    };
  }
};

const supabaseEntitiesCache = {};

// Unified Backend Client: uses Supabase when configured, with seamless local demo fallback
export const base44 = {
  app: {
    async getPublicSettings() {
      return mockApp.getPublicSettings();
    }
  },

  auth: new Proxy(mockAuth, {
    get(target, prop) {
      if (isSupabaseConfigured && typeof supabaseAuth[prop] === "function") {
        return supabaseAuth[prop];
      }
      return target[prop];
    }
  }),

  entities: new Proxy(mockEntities, {
    get(target, entityName) {
      if (isSupabaseConfigured) {
        if (!supabaseEntitiesCache[entityName]) {
          supabaseEntitiesCache[entityName] = createSupabaseEntityStore(entityName);
        }
        return supabaseEntitiesCache[entityName];
      }
      if (!target[entityName]) {
        target[entityName] = createEntityStore(entityName, []);
      }
      return target[entityName];
    }
  }),

  integrations: isSupabaseConfigured ? supabaseIntegrations : mockIntegrations,

  resetDemoData() {
    setStore("Application", INITIAL_APPLICATIONS);
    setStore("Job", INITIAL_JOBS);
    setStore("EmployerProfile", [INITIAL_EMPLOYER_PROFILE]);
    return true;
  },
  INITIAL_APPLICATIONS,
  INITIAL_JOBS
};
