/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // Old multi-page routes now live as sections of the single-page profile.
    const to = (section) => `/#${section}`;
    return [
      { source: "/projects", destination: to("projects"), permanent: true },
      { source: "/work", destination: to("research"), permanent: true },
      { source: "/leadership", destination: to("service"), permanent: true },
      { source: "/resume", destination: "/resume.pdf", permanent: false },
      { source: "/:p(blog|travel)", destination: "/", permanent: false },
    ];
  },
};

module.exports = nextConfig;
