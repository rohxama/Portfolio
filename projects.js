function workflowImageUrl(project) {
  return 'assets/workflows/' + project.workflow
}

const folders = [
  {
    id: 'websites',
    title: 'Apps & Platforms',
    projects: [
      {
        id: 'zesty',
        title: 'Zesty',
        workflow: 'Apps-and-Platforms/Zesty-Workflow.avif',
        workflowAlt: 'Ten Zesty food ordering app screens from meal discovery and order tracking onboarding through sign-in, browsing, meal details, the cart, checkout and order confirmation.',
        liveUrl: 'https://zestyapp.vercel.app/',
      },
      {
        id: 'creatix',
        title: 'Creatix',
        workflow: 'Apps-and-Platforms/Creatix-Workflow.avif',
        workflowAlt: 'Ten Creatix café app screens from welcome and menu browsing through checkout, order tracking and history.',
        liveUrl: null,
      },
      {
        id: 'devtown',
        thumbnail: 'assets/Portfolio-15/Apps-and-Platforms/DevTown.png',
        title: 'DevTown',
        workflow: 'Apps-and-Platforms/DevTown-Workflow.avif',
        workflowAlt: 'Four DevTown website views showing the internship program, student outcomes, course catalog and campus ambassador program.',
        liveUrl: 'https://rohxama.github.io/Dev-Town/',
      },
      {
        id: 'richtv-news',
        thumbnail: 'assets/Portfolio-15/Apps-and-Platforms/RichTV-News.png',
        title: 'RichTV News',
        workflow: 'Apps-and-Platforms/RichTV-News-Workflow.avif',
        workflowAlt: 'Four RichTV News website views showing a market news article, related stories, newsletter signup and risk disclosure.',
        liveUrl: 'https://rohxama.github.io/RichTv-News-Page/',
      },
    ],
  },
  {
    id: 'apps',
    title: 'Creative Websites',
    projects: [
      {
        id: 'sundown-studio',
        thumbnail: 'assets/Portfolio-15/Creative-Websites/Sundown-Studio.png',
        title: 'Sundown Studio',
        workflow: 'Creative-Websites/Sundown-Studio-Workflow.avif',
        workflowAlt: 'Four Sundown Studio website views showing the studio introduction, a Converse installation film, the studio philosophy and a list of selected projects.',
        liveUrl: 'https://rohxama.github.io/Sun-Down-Studio/',
      },
      {
        id: 'propagande-studio',
        thumbnail: 'assets/Portfolio-15/Creative-Websites/Propagande-Studio.png',
        title: 'Propagande Studio',
        workflow: 'Creative-Websites/Propagande-Studio-Workflow.avif',
        workflowAlt: 'Desktop and mobile views of the Propagande Studio landing page, with bold white type on black and studio contact information.',
        liveUrl: 'https://propagande-studio-clone.vercel.app/',
      },
      {
        id: 'gallery-website',
        thumbnail: 'assets/Portfolio-15/Creative-Websites/Gallery-Website.png',
        title: 'Gallery Website',
        workflow: 'Creative-Websites/Gallery-Website-Workflow.avif',
        workflowAlt: 'Four Gallery Website views showing the photography cover, a portrait carousel, the image collection and a contact section.',
        liveUrl: 'https://galleryco.vercel.app/',
      },
      {
        id: 'two-good-co',
        thumbnail: 'assets/Portfolio-15/Creative-Websites/Two-Good-Co.png',
        title: 'Two Good Co',
        workflow: 'Creative-Websites/Two-Good-Co-Workflow.avif',
        workflowAlt: 'Four Two Good Co website views showing the Change the Course campaign, brand film, messages and social impact sections.',
        liveUrl: 'https://rohxama.github.io/Two-Good-Co/',
      },
      {
        id: 'purehub',
        thumbnail: 'assets/Portfolio-15/Creative-Websites/PureHub.png',
        title: 'PureHub',
        workflow: 'Creative-Websites/PureHub-Workflow.avif',
        workflowAlt: 'Four PureHub website views showing the skincare collection, Matcha Mask product, customer stories and editorial articles.',
        liveUrl: 'https://purehub-hazel.vercel.app/',
      },
    ],
  },
  {
    id: 'dashboards',
    title: 'Business Websites',
    projects: [
      {
        id: 'boldo',
        thumbnail: 'assets/Portfolio-15/Business-Websites/Boldo.png',
        title: 'Boldo',
        workflow: 'Business-Websites/Boldo-Workflow.avif',
        workflowAlt: 'Four Boldo website views showing the landing page, illustrated services, customer solutions and blog.',
        liveUrl: 'https://rohxama.github.io/Boldo/',
      },
      {
        id: 'remote-dev',
        thumbnail: 'assets/Portfolio-15/Business-Websites/Remote-Dev.png',
        title: 'Remote Dev',
        workflow: 'Business-Websites/Remote-Dev-Workflow.avif',
        workflowAlt: 'Four Remote Dev website views showing the team hiring page, development services, engineering specialties and a project showcase.',
        liveUrl: 'https://rohxama.github.io/Remote-Dev/',
      },
      {
        id: 'viztrust',
        thumbnail: 'assets/Portfolio-15/Business-Websites/Viztrust.png',
        title: 'Viztrust',
        workflow: 'Business-Websites/Viztrust-Workflow.avif',
        workflowAlt: 'Four Viztrust website views showing the banking overview, financial notifications, account insights and app installation prompt.',
        liveUrl: 'https://rohxama.github.io/Viztrust/',
      },
      {
        id: 'estatia',
        thumbnail: 'assets/Portfolio-15/Business-Websites/Real-Estate.png',
        title: 'Estatia',
        workflow: 'Business-Websites/Estatia-Workflow.avif',
        workflowAlt: 'Four Estatia website views showing luxury property search, the company introduction, featured homes and common questions.',
        liveUrl: null,
      },
      {
        id: 'peax-athletics',
        thumbnail: 'assets/Portfolio-15/Business-Websites/Peax-Athletics.png',
        title: 'Peax Athletics',
        workflow: 'Business-Websites/Peax-Athletics-Workflow.avif',
        workflowAlt: 'Four Peax Athletics website views showing a weighted jump rope, training gear, a video campaign and a contact form.',
        liveUrl: 'https://rohxama.github.io/Peax-Athletics/',
      },
    ],
  },
]
