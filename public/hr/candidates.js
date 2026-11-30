/*
  Candidate data for the HR portal.
  Add one object per real candidate to the array below. Nothing is shown until you add profiles.

  Fields (all optional except name):
  {
    id: "c001",                          // unique, any text
    name: "Full name",
    photo: "media/c001.jpg",             // optional profile photo (file in hr/media/)
    designation: "Current job title",
    qualification: "e.g. MBA (HR)",
    experienceYears: 3.5,                // number
    industry: "e.g. IT Services",
    skills: ["Skill 1", "Skill 2"],
    previousOrganisations: ["Company A", "Company B"],
    currentCtcLpa: 6.5,                  // number, in lakhs per annum
    noticeDays: 30,                      // number of days; 0 = immediate
    joiningMonth: "2027-02",             // earliest joining month, YYYY-MM
    currentLocation: "City",
    preferredLocations: ["City 1", "City 2"],
    ats: 82,                             // general CV score, 0 to 100
    atsBreakdown: { Skills: 80, Experience: 75 },   // optional
    phone: "+91 ...",                    // hidden until the employer unlocks the contact
    email: "name@example.com",           // hidden until unlocked
    linkedin: "https://...", github: "https://...", instagram: "https://...",   // all optional
    video: "media/c001.mp4",             // introduction video (file in hr/media/)
    cv: "cv/c001.pdf"                    // CV as PDF (file in hr/cv/)
  }
*/
window.CANDIDATES = [
];
