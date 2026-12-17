// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-home",
    title: "home",
    section: "Navigation",
    handler: () => {
      window.location.href = "/SDL26Fall-FinalProject/";
    },
  },{id: "nav-projects",
          title: "projects",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/SDL26Fall-FinalProject/blog/";
          },
        },{id: "nav-about",
          title: "about",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/SDL26Fall-FinalProject/about/";
          },
        },{id: "nav-submitting",
          title: "submitting",
          description: "Step-by-step instructions for submitting your SDL26Fall final project blog post via GitHub Pull Request.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/SDL26Fall-FinalProject/submitting/";
          },
        },{id: "post-spectral-gates-fine-tuning-by-attenuation",
        
          title: "Spectral Gates: Fine-Tuning by Attenuation",
        
        description: "Can we improve a language model simply by weakening parts of its weight matrices? I explore two ways to learn which singular directions to attenuate through gradient descent. Across eight tasks and three model sizes, the better of these approaches recovers 96.4% of the average performance improvement achieved by rank-1 LoRA using roughly a quarter of the trainable parameters, but leads to greater forgetting.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/sdk9751-spectral-gates/";
          
        },
      },{id: "post-demo-pr-2-understanding-attention-sinks-in-streaming-transformers",
        
          title: "Demo PR #2: Understanding Attention Sinks in Streaming Transformers",
        
        description: "A second simulated student submission prepared on an unmerged branch so TAs can test the live GitHub Pull Request validation and merge-to-deploy workflow end to end.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/group02-attention-sink/";
          
        },
      },{id: "post-demo-submission-empirical-scaling-laws-under-limited-compute-budgets",
        
          title: "Demo Submission: Empirical Scaling Laws Under Limited Compute Budgets",
        
        description: "A demonstration final project blog post for SDL26Fall illustrating the ICLR 2026 Blogposts (Distill) format, including equations, static figures, interactive HTML charts, BibTeX citations, footnotes, code blocks, and Mermaid diagrams.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/group01-demo-scaling-laws/";
          
        },
      },{id: "post-sample-blog-post",
        
          title: "Sample Blog Post",
        
        description: "Your blog post&#39;s abstract. Please add your abstract or summary here and not in the main body of your text. Do not include math/latex or hyperlinks.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/distill-example/";
          
        },
      },{id: "books-the-godfather",
          title: 'The Godfather',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/books/the_godfather/";
            },},{id: "news-a-simple-inline-announcement",
          title: 'A simple inline announcement.',
          description: "",
          section: "News",},{id: "news-a-long-announcement-with-details",
          title: 'A long announcement with details',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/news/announcement_2/";
            },},{id: "news-a-simple-inline-announcement-with-markdown-emoji-sparkles-smile",
          title: 'A simple inline announcement with Markdown emoji! :sparkles: :smile:',
          description: "",
          section: "News",},{id: "projects-project-1",
          title: 'project 1',
          description: "with background image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/1_project/";
            },},{id: "projects-project-2",
          title: 'project 2',
          description: "a project with a background image and giscus comments",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/2_project/";
            },},{id: "projects-project-3-with-very-long-name",
          title: 'project 3 with very long name',
          description: "a project that redirects to another website",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/3_project/";
            },},{id: "projects-project-4",
          title: 'project 4',
          description: "another without an image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/4_project/";
            },},{id: "projects-project-5",
          title: 'project 5',
          description: "a project with a background image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/5_project/";
            },},{id: "projects-project-6",
          title: 'project 6',
          description: "a project with no image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/6_project/";
            },},{id: "projects-project-7",
          title: 'project 7',
          description: "with background image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/7_project/";
            },},{id: "projects-project-8",
          title: 'project 8',
          description: "an other project with a background image and giscus comments",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/8_project/";
            },},{id: "projects-project-9",
          title: 'project 9',
          description: "another project with an image 🎉",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/9_project/";
            },},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%79%6F%75@%65%78%61%6D%70%6C%65.%63%6F%6D", "_blank");
        },
      },{
        id: 'social-inspire',
        title: 'Inspire HEP',
        section: 'Socials',
        handler: () => {
          window.open("https://inspirehep.net/authors/1010907", "_blank");
        },
      },{
        id: 'social-rss',
        title: 'RSS Feed',
        section: 'Socials',
        handler: () => {
          window.open("/SDL26Fall-FinalProject/feed.xml", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=qc6CJjYAAAAJ", "_blank");
        },
      },{
        id: 'social-custom_social',
        title: 'Custom_social',
        section: 'Socials',
        handler: () => {
          window.open("https://www.alberteinstein.com/", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
