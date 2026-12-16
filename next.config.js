/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // The old site had one page per section; they all live on the home page now.
    return [
      { source: "/:path(projects|Projects)", destination: "/#projects", permanent: true },
      { source: "/:path(work|Work)", destination: "/#experience", permanent: true },
      { source: "/:path(leadership|Leadership)", destination: "/#service", permanent: true },
      { source: "/:path(resume|Resume)", destination: "/resume.pdf", permanent: false },
      { source: "/:path(blog|Blog|travel|Travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;
